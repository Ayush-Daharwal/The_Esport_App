// User data storage and session management
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        // Check for existing session
        this.checkSession();
        
        // Add event listeners
        this.setupEventListeners();
    }

    checkSession() {
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            this.updateUI(true);
        }
    }

    setupEventListeners() {
        // Login form submission
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin(e.target);
        });

        // Signup form submission
        document.getElementById('signupForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSignup(e.target);
        });

        // Logout button
        const logoutBtn = document.createElement('button');
        logoutBtn.className = 'btn logout-btn';
        logoutBtn.textContent = 'Logout';
        logoutBtn.style.display = 'none';
        document.querySelector('.user-profile').appendChild(logoutBtn);

        logoutBtn.addEventListener('click', () => this.handleLogout());
    }

    async handleLogin(form) {
        const email = form.querySelector('input[type="email"]').value;
        const password = form.querySelector('input[type="password"]').value;

        try {
            // Here you would typically make an API call to verify credentials
            // For demo purposes, we'll simulate a successful login
            const userData = {
                email,
                username: email.split('@')[0],
                isLoggedIn: true
            };

            this.setUserSession(userData);
            this.closeModal();
        } catch (error) {
            console.error('Login failed:', error);
            alert('Login failed. Please try again.');
        }
    }

    async handleSignup(form) {
        const username = form.querySelector('input[type="text"]').value;
        const email = form.querySelector('input[type="email"]').value;
        const password = form.querySelector('input[type="password"]').value;

        try {
            // Here you would typically make an API call to create user
            // For demo purposes, we'll simulate a successful signup
            const userData = {
                email,
                username,
                isLoggedIn: true
            };

            this.setUserSession(userData);
            this.closeModal();
        } catch (error) {
            console.error('Signup failed:', error);
            alert('Signup failed. Please try again.');
        }
    }

    setUserSession(userData) {
        this.currentUser = userData;
        localStorage.setItem('currentUser', JSON.stringify(userData));
        this.updateUI(true);
    }

    handleLogout() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
        this.updateUI(false);
    }

    updateUI(isLoggedIn) {
        const userProfile = document.querySelector('.user-profile');
        const loginBtn = document.getElementById('loginBtn');
        const logoutBtn = document.querySelector('.logout-btn');
        const username = document.querySelector('.username');
        const walletBalance = document.querySelector('.wallet-balance');

        if (isLoggedIn && this.currentUser) {
            userProfile.classList.add('active');
            loginBtn.style.display = 'none';
            logoutBtn.style.display = 'block';
            username.textContent = this.currentUser.username;
            walletBalance.textContent = '0 ETH';
        } else {
            userProfile.classList.remove('active');
            loginBtn.style.display = 'block';
            logoutBtn.style.display = 'none';
            username.textContent = 'Guest';
            walletBalance.textContent = '0 ETH';
        }
    }

    closeModal() {
        const modal = document.getElementById('authModal');
        modal.style.display = 'none';
    }
}

// Initialize auth manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthManager();
}); 