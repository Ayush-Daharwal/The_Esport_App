const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const { APIError } = require('../middleware/error.middleware');
const { asyncHandler } = require('../middleware/error.middleware');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Register new user
const register = asyncHandler(async (req, res) => {
  const { username, email, password } = req.body;
  
  // Check if user already exists
  const existingUser = await User.findOne({
    $or: [{ email }, { username }]
  });
  
  if (existingUser) {
    throw new APIError('User already exists', 400);
  }
  
  // Create new user
  const user = await User.create({
    username,
    email,
    password
  });
  
  // Generate token
  const token = generateToken(user._id);
  
  res.status(201).json({
    success: true,
    token,
    user: {
      id: user._id,
      username: user.username,
      email: user.email
    }
  });
});

// Login user
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  
  // Find user
  const user = await User.findOne({ email });
  
  if (!user) {
    throw new APIError('Invalid credentials', 401);
  }
  
  // Check password
  const isMatch = await user.comparePassword(password);
  
  if (!isMatch) {
    throw new APIError('Invalid credentials', 401);
  }
  
  // Update last login
  user.lastLogin = new Date();
  await user.save();
  
  // Generate token
  const token = generateToken(user._id);
  
  res.json({
    success: true,
    token,
    user: {
      id: user._id,
      username: user.username,
      email: user.email
    }
  });
});

// Social login
const socialLogin = asyncHandler(async (req, res) => {
  const { provider, token, userData } = req.body;
  
  let user = await User.findOne({
    [`${provider}Id`]: userData.id
  });
  
  if (!user) {
    // Create new user if doesn't exist
    user = await User.create({
      username: userData.username || `${userData.name}_${Math.random().toString(36).substring(2, 8)}`,
      email: userData.email,
      [`${provider}Id`]: userData.id,
      profile: {
        avatar: userData.avatar
      }
    });
  }
  
  // Update last login
  user.lastLogin = new Date();
  await user.save();
  
  // Generate token
  const jwtToken = generateToken(user._id);
  
  res.json({
    success: true,
    token: jwtToken,
    user: {
      id: user._id,
      username: user.username,
      email: user.email
    }
  });
});

// Connect wallet
const connectWallet = asyncHandler(async (req, res) => {
  const { walletAddress, blockchain } = req.body;
  
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  // Update user's wallet address
  req.user.walletAddress = walletAddress;
  await req.user.save();
  
  res.json({
    success: true,
    message: 'Wallet connected successfully'
  });
});

// Get current user
const getCurrentUser = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  res.json({
    success: true,
    user: {
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      profile: req.user.profile,
      wallet: req.user.wallet,
      gaming: req.user.gaming
    }
  });
});

// Update profile
const updateProfile = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { username, bio, location, timezone } = req.body;
  
  // Check if username is taken
  if (username && username !== req.user.username) {
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      throw new APIError('Username already taken', 400);
    }
  }
  
  // Update profile
  req.user.username = username || req.user.username;
  req.user.profile.bio = bio || req.user.profile.bio;
  req.user.profile.location = location || req.user.profile.location;
  req.user.profile.timezone = timezone || req.user.profile.timezone;
  
  await req.user.save();
  
  res.json({
    success: true,
    user: {
      id: req.user._id,
      username: req.user.username,
      profile: req.user.profile
    }
  });
});

// Change password
const changePassword = asyncHandler(async (req, res) => {
  if (!req.user) {
    throw new APIError('Authentication required', 401);
  }
  
  const { currentPassword, newPassword } = req.body;
  
  // Check current password
  const isMatch = await req.user.comparePassword(currentPassword);
  
  if (!isMatch) {
    throw new APIError('Current password is incorrect', 400);
  }
  
  // Update password
  req.user.password = newPassword;
  await req.user.save();
  
  res.json({
    success: true,
    message: 'Password updated successfully'
  });
});

module.exports = {
  register,
  login,
  socialLogin,
  connectWallet,
  getCurrentUser,
  updateProfile,
  changePassword
}; 