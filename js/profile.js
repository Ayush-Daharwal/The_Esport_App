// GameHive Profile System
document.addEventListener('DOMContentLoaded', () => {
  // Get current user from localStorage
  const currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
  
  // DOM Elements
  const profileAvatarLarge = document.getElementById('profileAvatarLarge');
  const profileUsername = document.getElementById('profileUsername');
  const verifiedBadge = document.getElementById('verifiedBadge');
  const postsCount = document.getElementById('postsCount');
  const tournamentsCount = document.getElementById('tournamentsCount');
  const achievementsCount = document.getElementById('achievementsCount');
  const profileBio = document.getElementById('profileBio');
  const editProfileBtn = document.getElementById('editProfileBtn');
  const shareProfileBtn = document.getElementById('shareProfileBtn');
  const editProfileModal = document.getElementById('editProfileModal');
  const editProfileClose = document.querySelector('.edit-profile-close');
  const editProfileForm = document.getElementById('editProfileForm');
  const avatarPreview = document.getElementById('avatarPreview');
  const avatarUploadBtn = document.getElementById('avatarUploadBtn');
  const profileTabs = document.querySelectorAll('.profile-tab');
  const tabContents = document.querySelectorAll('.tab-content');
  const postsGrid = document.getElementById('postsGrid');
  const tournamentsGrid = document.getElementById('tournamentsGrid');
  const achievementsGrid = document.getElementById('achievementsGrid');
  
  // Initialize profile data
  function initProfile() {
    if (!currentUser) {
      window.location.href = 'index.html';
      return;
    }
    
    // Set profile data
    profileAvatarLarge.style.backgroundImage = `url(${currentUser.avatar || './assets/images/default-avatar.jpg'})`;
    profileUsername.textContent = currentUser.username;
    verifiedBadge.style.display = currentUser.verified ? 'inline-block' : 'none';
    postsCount.textContent = currentUser.posts?.length || 0;
    tournamentsCount.textContent = currentUser.tournaments?.length || 0;
    achievementsCount.textContent = currentUser.achievements?.length || 0;
    profileBio.textContent = currentUser.bio || 'No bio yet';
    
    // Set avatar preview in edit modal
    avatarPreview.style.backgroundImage = `url(${currentUser.avatar || './assets/images/default-avatar.jpg'})`;
    
    // Set form values
    document.getElementById('editUsername').value = currentUser.username;
    document.getElementById('editBio').value = currentUser.bio || '';
    
    // Load user's posts, tournaments, and achievements
    loadUserContent();
  }
  
  // Load user's content
  function loadUserContent() {
    // Load posts
    const postsGrid = document.getElementById('postsGrid');
    postsGrid.innerHTML = ''; // Clear existing posts
    
    if (currentUser.posts?.length) {
      currentUser.posts.forEach(post => {
        const postCard = createPostCard(post);
        postsGrid.appendChild(postCard);
      });
    } else {
      postsGrid.innerHTML = '<p class="no-content">No posts yet</p>';
    }
    
    // Load tournaments
    const tournamentsGrid = document.getElementById('tournamentsGrid');
    tournamentsGrid.innerHTML = ''; // Clear existing tournaments
    
    if (currentUser.tournaments?.length) {
      currentUser.tournaments.forEach(tournament => {
        const tournamentCard = createTournamentCard(tournament);
        tournamentsGrid.appendChild(tournamentCard);
      });
    } else {
      tournamentsGrid.innerHTML = '<p class="no-content">No tournaments yet</p>';
    }
    
    // Load achievements
    const achievementsGrid = document.getElementById('achievementsGrid');
    achievementsGrid.innerHTML = ''; // Clear existing achievements
    
    if (currentUser.achievements?.length) {
      currentUser.achievements.forEach(achievement => {
        const achievementCard = createAchievementCard(achievement);
        achievementsGrid.appendChild(achievementCard);
      });
    } else {
      achievementsGrid.innerHTML = '<p class="no-content">No achievements yet</p>';
    }
  }
  
  // Create post card
  function createPostCard(post) {
    const card = document.createElement('div');
    card.className = 'post-card';
    
    card.innerHTML = `
      <img src="${post.image}" alt="Post" class="post-image">
      <div class="post-overlay">
        <div class="post-stats">
          <div class="post-stat">
            <ion-icon name="heart-outline"></ion-icon>
            <span>${post.likes}</span>
          </div>
          <div class="post-stat">
            <ion-icon name="chatbubble-outline"></ion-icon>
            <span>${post.comments}</span>
          </div>
        </div>
      </div>
    `;
    
    return card;
  }
  
  // Create tournament card
  function createTournamentCard(tournament) {
    const card = document.createElement('div');
    card.className = 'tournament-card';
    
    card.innerHTML = `
      <div class="tournament-banner" style="background-image: url('${tournament.banner}')"></div>
      <div class="tournament-info">
        <h3 class="tournament-title">${tournament.title}</h3>
        <div class="tournament-meta">
          <span>${tournament.date}</span>
          <span>Prize: ${tournament.prize}</span>
        </div>
        <span class="tournament-status status-${tournament.status.toLowerCase()}">${tournament.status}</span>
      </div>
    `;
    
    return card;
  }
  
  // Create achievement card
  function createAchievementCard(achievement) {
    const card = document.createElement('div');
    card.className = 'achievement-card';
    
    card.innerHTML = `
      <div class="achievement-icon">
        <ion-icon name="${achievement.icon}"></ion-icon>
      </div>
      <h3 class="achievement-title">${achievement.title}</h3>
      <p class="achievement-description">${achievement.description}</p>
    `;
    
    return card;
  }
  
  // Handle tab switching
  profileTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      // Remove active class from all tabs and contents
      profileTabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      
      // Add active class to clicked tab and corresponding content
      tab.classList.add('active');
      const tabId = tab.getAttribute('data-tab');
      document.getElementById(`${tabId}Tab`).classList.add('active');
    });
  });
  
  // Handle edit profile button click
  editProfileBtn.addEventListener('click', () => {
    editProfileModal.classList.add('show');
  });
  
  // Handle close button click
  editProfileClose.addEventListener('click', () => {
    editProfileModal.classList.remove('show');
  });
  
  // Handle click outside modal
  window.addEventListener('click', (e) => {
    if (e.target === editProfileModal) {
      editProfileModal.classList.remove('show');
    }
  });
  
  // Handle avatar upload
  avatarUploadBtn.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          const imageUrl = e.target.result;
          avatarPreview.style.backgroundImage = `url(${imageUrl})`;
          profileAvatarLarge.style.backgroundImage = `url(${imageUrl})`;
          
          // Update user's avatar in localStorage
          currentUser.avatar = imageUrl;
          localStorage.setItem('currentUser', JSON.stringify(currentUser));
          
          showNotification('Avatar updated successfully!', 'success');
        };
        reader.readAsDataURL(file);
      }
    };
    
    input.click();
  });
  
  // Handle form submission
  editProfileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const username = document.getElementById('editUsername').value;
    const bio = document.getElementById('editBio').value;
    
    // Update user data
    currentUser.username = username;
    currentUser.bio = bio;
    
    // Update localStorage
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    // Update UI
    profileUsername.textContent = username;
    profileBio.textContent = bio || 'No bio yet';
    
    // Close modal
    editProfileModal.classList.remove('show');
    
    // Show success notification
    showNotification('Profile updated successfully!', 'success');
  });
  
  // Handle share profile button click
  shareProfileBtn.addEventListener('click', () => {
    const profileUrl = window.location.href;
    navigator.clipboard.writeText(profileUrl)
      .then(() => showNotification('Profile URL copied to clipboard!', 'success'))
      .catch(() => showNotification('Failed to copy profile URL', 'error'));
  });
  
  // Show notification
  function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => notification.classList.add('show'), 100);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }
  
  // Initialize profile
  initProfile();
}); 