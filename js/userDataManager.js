/**
 * User Data Manager
 * Handles saving user data to a text file
 */

// User Data Manager
class UserDataManager {
  constructor() {
    this.userData = this.loadUserData();
    this.initializeEventListeners();
  }

  // Load user data from localStorage
  loadUserData() {
    const defaultData = {
      username: 'Guest',
      email: 'guest@example.com',
      phone: '',
      location: '',
      bio: '',
      favoriteGame: '',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=1',
      notifications: 'all',
      theme: 'dark',
      tournamentCount: 0,
      achievementCount: 0
    };

    return JSON.parse(localStorage.getItem('userData')) || defaultData;
  }

  // Save user data to localStorage
  saveUserData(data) {
    this.userData = { ...this.userData, ...data };
    localStorage.setItem('userData', JSON.stringify(this.userData));
    this.updateUI();
  }

  // Initialize event listeners
  initializeEventListeners() {
    // Profile avatar click handler
    const profileAvatar = document.getElementById('profileAvatarLarge');
    if (profileAvatar) {
      profileAvatar.addEventListener('click', () => {
        const avatarModal = document.getElementById('avatarModal');
        if (avatarModal) {
          avatarModal.style.display = 'flex';
        }
      });
    }

    // Avatar upload handler
    const avatarUpload = document.getElementById('avatarUpload');
    if (avatarUpload) {
      avatarUpload.addEventListener('change', (e) => this.handleAvatarUpload(e));
    }

    // Save avatar button handler
    const saveAvatarBtn = document.getElementById('saveAvatarBtn');
    if (saveAvatarBtn) {
      saveAvatarBtn.addEventListener('click', () => this.saveAvatar());
    }

    // Profile form submit handler
    const profileForm = document.getElementById('profileForm');
    if (profileForm) {
      profileForm.addEventListener('submit', (e) => this.handleProfileSubmit(e));
    }

    // Settings form submit handler
    const settingsForm = document.getElementById('settingsForm');
    if (settingsForm) {
      settingsForm.addEventListener('submit', (e) => this.handleSettingsSubmit(e));
    }
  }

  // Handle avatar upload
  handleAvatarUpload(event) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        // Create new avatar option
        const newOption = document.createElement('div');
        newOption.className = 'avatar-option selected';
        newOption.dataset.avatar = 'custom';
        
        const img = document.createElement('img');
        img.src = e.target.result;
        img.alt = 'Custom Avatar';
        
        newOption.appendChild(img);
        
        // Remove previous custom avatar if exists
        const customAvatar = document.querySelector('.avatar-option[data-avatar="custom"]');
        if (customAvatar) {
          customAvatar.remove();
        }
        
        // Add to gallery
        const avatarGallery = document.getElementById('avatarGallery');
        if (avatarGallery) {
          avatarGallery.appendChild(newOption);
        }
      };
      reader.readAsDataURL(file);
    }
  }

  // Save selected avatar
  saveAvatar() {
    const selectedAvatar = document.querySelector('.avatar-option.selected');
    if (selectedAvatar) {
      const avatarImg = selectedAvatar.querySelector('img');
      const profileAvatarImg = document.getElementById('profileAvatarImg');
      if (profileAvatarImg) {
        profileAvatarImg.src = avatarImg.src;
      }
      
      // Save to localStorage
      this.saveUserData({ avatar: avatarImg.src });
      
      // Close modal
      const avatarModal = document.getElementById('avatarModal');
      if (avatarModal) {
        avatarModal.style.display = 'none';
      }
      
      // Show notification
      this.showNotification('Avatar updated successfully!');
    }
  }

  // Handle profile form submission
  handleProfileSubmit(event) {
    event.preventDefault();
    
    const formData = {
      username: document.getElementById('username').value,
      email: document.getElementById('email').value,
      phone: document.getElementById('phone').value,
      location: document.getElementById('location').value,
      bio: document.getElementById('bio').value,
      favoriteGame: document.getElementById('favoriteGame').value
    };
    
    this.saveUserData(formData);
    this.showNotification('Profile updated successfully!');
  }

  // Handle settings form submission
  handleSettingsSubmit(event) {
    event.preventDefault();
    
    const formData = {
      notifications: document.getElementById('notifications').value,
      theme: document.getElementById('theme').value
    };
    
    this.saveUserData(formData);
    this.showNotification('Settings saved successfully!');
  }

  // Update UI with current user data
  updateUI() {
    // Update profile elements
    const profileName = document.getElementById('profileName');
    const profileEmail = document.getElementById('profileEmail');
    const profileAvatarImg = document.getElementById('profileAvatarImg');
    
    if (profileName) profileName.textContent = this.userData.username;
    if (profileEmail) profileEmail.textContent = this.userData.email;
    if (profileAvatarImg) profileAvatarImg.src = this.userData.avatar;
    
    // Update form fields
    const usernameInput = document.getElementById('username');
    const emailInput = document.getElementById('email');
    const phoneInput = document.getElementById('phone');
    const locationInput = document.getElementById('location');
    const bioInput = document.getElementById('bio');
    const favoriteGameSelect = document.getElementById('favoriteGame');
    const notificationsSelect = document.getElementById('notifications');
    const themeSelect = document.getElementById('theme');
    
    if (usernameInput) usernameInput.value = this.userData.username;
    if (emailInput) emailInput.value = this.userData.email;
    if (phoneInput) phoneInput.value = this.userData.phone;
    if (locationInput) locationInput.value = this.userData.location;
    if (bioInput) bioInput.value = this.userData.bio;
    if (favoriteGameSelect) favoriteGameSelect.value = this.userData.favoriteGame;
    if (notificationsSelect) notificationsSelect.value = this.userData.notifications;
    if (themeSelect) themeSelect.value = this.userData.theme;
    
    // Update stats
    const tournamentCount = document.getElementById('tournamentCount');
    const achievementCount = document.getElementById('achievementCount');
    
    if (tournamentCount) tournamentCount.textContent = this.userData.tournamentCount;
    if (achievementCount) achievementCount.textContent = this.userData.achievementCount;
  }

  // Show notification
  showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.remove();
    }, 3000);
  }
}

// Initialize UserDataManager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  window.userDataManager = new UserDataManager();
  window.userDataManager.updateUI();
});

// Function to save user data to a text file
function saveUserDataToFile(userData) {
  // Format the user data as a string
  const userDataString = JSON.stringify(userData, null, 2);
  
  // Create a Blob with the user data
  const blob = new Blob([userDataString], { type: 'text/plain' });
  
  // Create a download link
  const downloadLink = document.createElement('a');
  downloadLink.href = URL.createObjectURL(blob);
  downloadLink.download = 'user_data.txt';
  
  // Append the link to the document, click it, and remove it
  document.body.appendChild(downloadLink);
  downloadLink.click();
  document.body.removeChild(downloadLink);
  
  // Clean up the URL object
  URL.revokeObjectURL(downloadLink.href);
}

// Function to save all users data to a file
function saveAllUsersToFile() {
  // Get users from localStorage
  const users = JSON.parse(localStorage.getItem('users')) || [];
  
  // Save to file
  saveUserDataToFile(users);
}

// Function to save current user data to a file
function saveCurrentUserToFile() {
  // Get current user from localStorage
  const currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
  
  if (currentUser) {
    // Save to file
    saveUserDataToFile(currentUser);
  } else {
    console.log('No user is currently logged in');
  }
}

// Function to get current user data
function getUserData() {
  // Get current user from localStorage
  const currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
  
  if (currentUser) {
    return currentUser;
  } else {
    // Return default user data if no user is logged in
    return {
      username: 'Guest',
      bio: 'No bio available',
      avatar: 'images/avatar-placeholder.png',
      tournaments: [],
      achievements: []
    };
  }
}

// Function to update user data
function updateUserData(updates) {
  // Get current user from localStorage
  const currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
  
  if (currentUser) {
    // Update user data
    const updatedUser = { ...currentUser, ...updates };
    
    // Save updated user data to localStorage
    localStorage.setItem('currentUser', JSON.stringify(updatedUser));
    
    // Update user in users array
    const users = JSON.parse(localStorage.getItem('users')) || [];
    const userIndex = users.findIndex(user => user.id === currentUser.id);
    
    if (userIndex !== -1) {
      users[userIndex] = updatedUser;
      localStorage.setItem('users', JSON.stringify(users));
    }
    
    // Dispatch event to notify that user data has been updated
    window.dispatchEvent(new Event('userDataUpdated'));
    
    return true;
  } else {
    console.log('No user is currently logged in');
    return false;
  }
}

// Function to update user avatar
function updateUserAvatar(avatarUrl) {
  return updateUserData({ avatar: avatarUrl });
}

// Function to update user bio
function updateUserBio(bio) {
  return updateUserData({ bio: bio });
}

// Function to update username
function updateUsername(username) {
  return updateUserData({ username: username });
}

// Export functions for use in other files
window.userDataManager = {
  saveAllUsersToFile,
  saveCurrentUserToFile,
  getUserData,
  updateUserData,
  updateUserAvatar,
  updateUserBio,
  updateUsername
}; 