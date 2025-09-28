/**
 * GameHive Authentication System
 * Handles user registration, login, and profile management
 */

// User data storage (in a real app, this would be in a database)
let users = JSON.parse(localStorage.getItem('users')) || [];
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;

// DOM Elements
const authModal = document.getElementById('authModal');
const loginBtn = document.getElementById('loginBtn');
const closeBtn = document.querySelector('.close');
const authTabs = document.querySelectorAll('.auth-tab');
const authForms = document.querySelectorAll('.auth-form');
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const userProfile = document.querySelector('.user-profile');
const usernameDisplay = document.querySelector('.username');
const profileAvatar = document.querySelector('.profile-avatar');
const walletBalance = document.querySelector('.wallet-balance');

// Initialize authentication system
function initAuth() {
  // Check if user is already logged in
  if (currentUser) {
    updateUIForLoggedInUser();
  } else {
    updateUIForLoggedOutUser();
  }

  // Event Listeners
  if (loginBtn) {
    loginBtn.addEventListener('click', showAuthModal);
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', hideAuthModal);
  }

  // Close modal when clicking outside
  window.addEventListener('click', (event) => {
    if (event.target === authModal) {
      hideAuthModal();
    }
  });

  // Tab Switching
  authTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetForm = tab.dataset.tab;
      
      // Update active tab
      authTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      // Update active form
      authForms.forEach(form => {
        form.classList.remove('active');
        if (form.id === `${targetForm}Form`) {
          form.classList.add('active');
        }
      });
    });
  });

  // Form Submissions
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  if (signupForm) {
    signupForm.addEventListener('submit', handleSignup);
  }

  // Social Login Buttons
  setupSocialLoginButtons();
}

// Show authentication modal
function showAuthModal(e) {
  if (e) e.preventDefault();
  authModal.classList.add('show');
}

// Hide authentication modal
function hideAuthModal() {
  authModal.classList.remove('show');
}

// Handle login form submission
function handleLogin(e) {
  e.preventDefault();
  
  const email = loginForm.querySelector('input[name="email"]').value;
  const password = loginForm.querySelector('input[name="password"]').value;
  
  // ...existing code...
  
  // Find user with matching credentials
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    // Login successful
    currentUser = user;
    localStorage.setItem('currentUser', JSON.stringify(user));
    updateUIForLoggedInUser();
    hideAuthModal();
    showNotification('Login successful!', 'success');
    
    // Save login data to file if userDataManager is available
    if (window.userDataManager && window.userDataManager.saveCurrentUserToFile) {
      window.userDataManager.saveCurrentUserToFile();
    }
  } else {
    // Login failed
    showNotification('Invalid email or password', 'error');
  }
}

// Handle signup form submission
function handleSignup(e) {
  e.preventDefault();
  
  const username = signupForm.querySelector('input[name="username"]').value;
  const email = signupForm.querySelector('input[name="email"]').value;
  const password = signupForm.querySelector('input[name="password"]').value;
  const confirmPassword = signupForm.querySelector('input[name="confirmPassword"]').value;
  
  // ...existing code...
  
  // Validate passwords match
  if (password !== confirmPassword) {
    showNotification('Passwords do not match', 'error');
    return;
  }
  
  // Check if email already exists
  if (users.some(u => u.email === email)) {
    showNotification('Email already registered', 'error');
    return;
  }
  
  // Create new user
  const newUser = {
    id: generateUserId(),
    username,
    email,
    password,
    avatar: generateRandomAvatar(),
    walletBalance: '0.00',
    bio: 'No bio yet',
    joinDate: new Date().toISOString(),
    followers: 0,
    following: 0,
    posts: [],
    tournaments: [],
    achievements: []
  };
  
  // Add user to database
  users.push(newUser);
  localStorage.setItem('users', JSON.stringify(users));
  
  // Log in the new user
  currentUser = newUser;
  localStorage.setItem('currentUser', JSON.stringify(newUser));
  
  // Update UI
  updateUIForLoggedInUser();
  hideAuthModal();
  showNotification('Account created successfully!', 'success');
  
  // Save signup data to file if userDataManager is available
  if (window.userDataManager && window.userDataManager.saveAllUsersToFile) {
    window.userDataManager.saveAllUsersToFile();
  }
}

// Setup social login buttons
function setupSocialLoginButtons() {
  // Google Login
  const googleLoginBtn = document.getElementById('googleLogin');
  if (googleLoginBtn) {
    googleLoginBtn.addEventListener('click', () => {
      showNotification('Google login not implemented yet', 'info');
    });
  }
  
  // Discord Login
  const discordLoginBtn = document.getElementById('discordLogin');
  if (discordLoginBtn) {
    discordLoginBtn.addEventListener('click', () => {
      showNotification('Discord login not implemented yet', 'info');
    });
  }
  
  // Social login buttons are not implemented, so no event listeners are needed.
  }
// Generate a random user ID
function generateUserId() {
  return 'user_' + Math.random().toString(36).substr(2, 9);
}

// Generate a random avatar URL
function generateRandomAvatar() {
  const colors = ['#ff4655', '#0ff', '#ffd700', '#ff69b4', '#00ff00', '#ff4500'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  return `https://ui-avatars.com/api/?name=User&background=${color.substring(1)}&color=fff`;
}

// Show notification
function showNotification(message, type = 'info') {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.textContent = message;
  
  // Add to document
  document.body.appendChild(notification);
  
  // Show notification
  setTimeout(() => {
    notification.classList.add('show');
  }, 10);
  
  // Remove notification after delay
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => {
      notification.remove();
    }, 300);
  }, 3000);
}

// Export functions for use in other files
window.auth = {
  getCurrentUser: () => currentUser,
  isLoggedIn: () => !!currentUser,
  logout: handleLogout,
  updateUserProfile: (updates) => {
    if (!currentUser) return false;
    
    // Update user data
    Object.assign(currentUser, updates);
    
    // Update in localStorage
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    // Update in users array
    const userIndex = users.findIndex(u => u.id === currentUser.id);
    if (userIndex !== -1) {
      users[userIndex] = currentUser;
      localStorage.setItem('users', JSON.stringify(users));
    }
    
    // Update UI
    updateUIForLoggedInUser();
    
    return true;
  }
}; 

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', initAuth); 