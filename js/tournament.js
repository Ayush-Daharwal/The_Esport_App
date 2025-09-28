// Tournament creation functionality
document.addEventListener('DOMContentLoaded', () => {
    // Initialize form
    initializeTournamentForm();
    
    // Generate initial room ID
    generateRoomId();
});

// Initialize tournament form
function initializeTournamentForm() {
    const form = document.getElementById('tournamentForm');
    const generateBtn = document.getElementById('generateRoomId');
    
    // Add event listeners
    form.addEventListener('submit', handleFormSubmit);
    generateBtn.addEventListener('click', generateRoomId);
    
    // Add input validation
    const inputs = form.querySelectorAll('input, textarea');
    inputs.forEach(input => {
        input.addEventListener('input', () => validateField(input));
        input.addEventListener('blur', () => validateField(input));
    });
}

// Generate a random room ID
function generateRoomId() {
    const roomId = generateUniqueId();
    document.getElementById('roomId').value = roomId;
}

// Generate a unique ID (format: XXXX-XXXX)
function generateUniqueId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let id = '';
    for (let i = 0; i < 4; i++) {
        id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    id += '-';
    for (let i = 0; i < 4; i++) {
        id += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return id;
}

// Validate a single field
function validateField(field) {
    const errorElement = document.getElementById(`${field.id}Error`);
    let isValid = true;
    let errorMessage = '';

    // Clear previous error state
    field.classList.remove('error');
    errorElement.classList.remove('visible');

    // Validate based on field type
    switch (field.id) {
        case 'tournamentName':
            if (field.value.length < 3) {
                isValid = false;
                errorMessage = 'Tournament name must be at least 3 characters long';
            }
            break;
        case 'tournamentDate':
            const selectedDate = new Date(field.value);
            const today = new Date();
            if (selectedDate < today) {
                isValid = false;
                errorMessage = 'Tournament date cannot be in the past';
            }
            break;
        case 'tournamentTime':
            if (!field.value) {
                isValid = false;
                errorMessage = 'Please select a time';
            }
            break;
        case 'tournamentDescription':
            if (field.value.length < 10) {
                isValid = false;
                errorMessage = 'Description must be at least 10 characters long';
            }
            break;
    }

    // Show error if validation failed
    if (!isValid) {
        field.classList.add('error');
        errorElement.textContent = errorMessage;
        errorElement.classList.add('visible');
    }

    return isValid;
}

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();
    
    // Validate all fields
    const form = e.target;
    const inputs = form.querySelectorAll('input, textarea');
    let isValid = true;
    
    inputs.forEach(input => {
        if (!validateField(input)) {
            isValid = false;
        }
    });

    if (!isValid) return;

    // Show loading overlay
    document.getElementById('loadingOverlay').classList.add('visible');

    try {
        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Get form data
        const formData = {
            name: form.tournamentName.value,
            date: form.tournamentDate.value,
            time: form.tournamentTime.value,
            description: form.tournamentDescription.value,
            roomId: form.roomId.value
        };

        // Store tournament data
        storeTournament(formData);

        // Show confirmation modal
        showConfirmationModal(formData);
    } catch (error) {
        showError('Failed to create tournament. Please try again.');
    } finally {
        // Hide loading overlay
        document.getElementById('loadingOverlay').classList.remove('visible');
    }
}

// Store tournament data
function storeTournament(tournament) {
    // Get existing tournaments or initialize empty array
    const tournaments = JSON.parse(localStorage.getItem('tournaments') || '[]');
    
    // Add new tournament
    tournaments.push({
        ...tournament,
        id: Date.now(), // Use timestamp as unique ID
        createdAt: new Date().toISOString(),
        status: 'upcoming'
    });
    
    // Save to localStorage
    localStorage.setItem('tournaments', JSON.stringify(tournaments));
}

// Show confirmation modal
function showConfirmationModal(tournament) {
    // Update summary content
    document.getElementById('summaryName').textContent = tournament.name;
    document.getElementById('summaryDate').textContent = formatDate(tournament.date);
    document.getElementById('summaryTime').textContent = formatTime(tournament.time);
    document.getElementById('summaryDescription').textContent = tournament.description;
    document.getElementById('summaryRoomId').textContent = tournament.roomId;
    
    // Show modal
    document.getElementById('confirmationModal').classList.add('visible');
}

// Close confirmation modal
function closeModal() {
    document.getElementById('confirmationModal').classList.remove('visible');
}

// Confirm tournament creation
function confirmTournament() {
    // Redirect to tournaments page
    window.location.href = './tournaments.html';
}

// Copy room ID to clipboard
function copyRoomId() {
    const roomId = document.getElementById('summaryRoomId').textContent;
    navigator.clipboard.writeText(roomId).then(() => {
        const copyBtn = document.querySelector('.room-id-display button');
        const originalText = copyBtn.textContent;
        copyBtn.textContent = 'Copied!';
        setTimeout(() => {
            copyBtn.textContent = originalText;
        }, 2000);
    });
}

// Format date for display
function formatDate(dateString) {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Format time for display
function formatTime(timeString) {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit'
    });
}

// Show error message
function showError(message) {
    // Create error notification
    const notification = document.createElement('div');
    notification.className = 'error-notification';
    notification.textContent = message;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Sanitize user input
function sanitizeInput(input) {
    const div = document.createElement('div');
    div.textContent = input;
    return div.innerHTML;
} 