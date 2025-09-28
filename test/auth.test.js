const axios = require('axios');
const mongoose = require('mongoose');
require('dotenv').config();

const API_URL = 'http://localhost:5000/api';
let authToken = '';
let testUser = {
    username: 'testuser',
    email: 'test@example.com',
    password: 'Test123!@#'
};

// Connect to MongoDB
async function connectDB() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');
    } catch (error) {
        console.error('MongoDB connection error:', error);
        process.exit(1);
    }
}

// Test registration
async function testRegistration() {
    try {
        console.log('\nTesting Registration...');
        const response = await axios.post(`${API_URL}/auth/register`, testUser);
        console.log('Registration successful:', response.data);
        authToken = response.data.token;
        return true;
    } catch (error) {
        console.error('Registration failed:', error.response?.data || error.message);
        return false;
    }
}

// Test login
async function testLogin() {
    try {
        console.log('\nTesting Login...');
        const response = await axios.post(`${API_URL}/auth/login`, {
            email: testUser.email,
            password: testUser.password
        });
        console.log('Login successful:', response.data);
        authToken = response.data.token;
        return true;
    } catch (error) {
        console.error('Login failed:', error.response?.data || error.message);
        return false;
    }
}

// Test get profile
async function testGetProfile() {
    try {
        console.log('\nTesting Get Profile...');
        const response = await axios.get(`${API_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${authToken}` }
        });
        console.log('Profile retrieved:', response.data);
        return true;
    } catch (error) {
        console.error('Get profile failed:', error.response?.data || error.message);
        return false;
    }
}

// Test update profile
async function testUpdateProfile() {
    try {
        console.log('\nTesting Update Profile...');
        const response = await axios.put(`${API_URL}/auth/profile`, 
            {
                profile: {
                    bio: 'Test bio',
                    location: 'Test location'
                }
            },
            {
                headers: { Authorization: `Bearer ${authToken}` }
            }
        );
        console.log('Profile updated:', response.data);
        return true;
    } catch (error) {
        console.error('Update profile failed:', error.response?.data || error.message);
        return false;
    }
}

// Test password reset request
async function testPasswordResetRequest() {
    try {
        console.log('\nTesting Password Reset Request...');
        const response = await axios.post(`${API_URL}/auth/forgot-password`, {
            email: testUser.email
        });
        console.log('Password reset requested:', response.data);
        return true;
    } catch (error) {
        console.error('Password reset request failed:', error.response?.data || error.message);
        return false;
    }
}

// Test logout
async function testLogout() {
    try {
        console.log('\nTesting Logout...');
        const response = await axios.post(`${API_URL}/auth/logout`, {}, {
            headers: { Authorization: `Bearer ${authToken}` }
        });
        console.log('Logout successful:', response.data);
        return true;
    } catch (error) {
        console.error('Logout failed:', error.response?.data || error.message);
        return false;
    }
}

// Run all tests
async function runTests() {
    try {
        await connectDB();
        
        console.log('Starting authentication tests...\n');
        
        const tests = [
            { name: 'Registration', fn: testRegistration },
            { name: 'Login', fn: testLogin },
            { name: 'Get Profile', fn: testGetProfile },
            { name: 'Update Profile', fn: testUpdateProfile },
            { name: 'Password Reset Request', fn: testPasswordResetRequest },
            { name: 'Logout', fn: testLogout }
        ];
        
        for (const test of tests) {
            console.log(`\n=== Running ${test.name} Test ===`);
            const success = await test.fn();
            console.log(`${test.name} Test: ${success ? '✅ Passed' : '❌ Failed'}`);
        }
        
        console.log('\nAll tests completed!');
        
    } catch (error) {
        console.error('Test suite error:', error);
    } finally {
        await mongoose.connection.close();
    }
}

// Run the tests
runTests(); 