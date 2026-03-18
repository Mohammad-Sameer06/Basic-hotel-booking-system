document.addEventListener('DOMContentLoaded', () => {
    // Lucide icons
    lucide.createIcons();

    const navbar = document.querySelector('.navbar');
    const roomsGrid = document.getElementById('rooms-grid');
    const bookingModal = document.getElementById('booking-modal');
    const closeBtn = document.querySelector('.close-btn');
    const bookingForm = document.getElementById('booking-form');
    
    let selectedRoom = null;

    // Handle navbar scroll effect
    const isHomePage = window.location.pathname.endsWith('index.html') || window.location.pathname === '/' || window.location.pathname.endsWith('/');
    
    window.addEventListener('scroll', () => {
        if (isHomePage) {
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        }
    });

    // Ensure navbar is scrolled on other pages
    if (!isHomePage && navbar) {
        navbar.classList.add('scrolled');
    }

    // Fetch and display rooms only if roomsGrid exists
    if (roomsGrid) {
        async function fetchRooms() {
            try {
                const response = await fetch('/api/rooms');
                const rooms = await response.json();
                displayRooms(rooms);
            } catch (error) {
                console.error('Error fetching rooms:', error);
            }
        }

        function displayRooms(rooms) {
            roomsGrid.innerHTML = rooms.map(room => `
                <div class="room-card">
                    <div class="room-image">
                        <img src="${room.image}" alt="${room.name}">
                    </div>
                    <div class="room-content">
                        <div class="room-price">₹${room.price} <span>/ night</span></div>
                        <h3>${room.name}</h3>
                        <p>${room.description}</p>
                        <div class="room-features">
                            ${room.features.map(f => `<span class="feature">${f}</span>`).join('')}
                        </div>
                        <button class="btn-primary full-width" onclick="openBookingModal(${JSON.stringify(room).replace(/"/g, '&quot;')})">Book Room</button>
                    </div>
                </div>
            `).join('');
        }

        fetchRooms();
    }

    // Modal Handling
    if (bookingModal) {
        window.openBookingModal = (room) => {
            const checkIn = document.getElementById('check-in').value;
            const checkOut = document.getElementById('check-out').value;
            
            if (!checkIn || !checkOut) {
                alert('Please select check-in and check-out dates first.');
                return;
            }

            selectedRoom = room;
            document.getElementById('selected-room-name').textContent = room.name;
            document.getElementById('room-id').value = room.id;
            document.getElementById('display-dates').textContent = `${checkIn} to ${checkOut}`;
            
            // Calculate nights and price
            const d1 = new Date(checkIn);
            const d2 = new Date(checkOut);
            const nights = Math.max(1, Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24)));
            document.getElementById('display-price').textContent = `₹${room.price * nights}`;
            
            bookingModal.classList.add('active');
        };

        if (closeBtn) {
            closeBtn.onclick = () => {
                bookingModal.classList.remove('active');
            };
        }

        window.onclick = (event) => {
            if (event.target == bookingModal) {
                bookingModal.classList.remove('active');
            }
        };
    }

    // Handle Form Submission
    if (bookingForm) {
        bookingForm.onsubmit = async (e) => {
            e.preventDefault();
            
            const bookingData = {
                roomId: document.getElementById('room-id').value,
                customerName: document.getElementById('customer-name').value,
                email: document.getElementById('customer-email').value,
                checkIn: document.getElementById('check-in').value,
                checkOut: document.getElementById('check-out').value
            };

            try {
                const response = await fetch('/api/book', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(bookingData)
                });
                
                const result = await response.json();
                
                if (response.ok) {
                    alert('Booking Confirmed! Thank you for choosing Grand Vista.');
                    bookingModal.classList.remove('active');
                    bookingForm.reset();
                } else {
                    alert('Error: ' + result.error);
                }
            } catch (error) {
                console.error('Error submitting booking:', error);
                alert('Something went wrong. Please try again.');
            }
        };
    }

    // Set default dates only if date inputs exist
    const checkInInput = document.getElementById('check-in');
    const checkOutInput = document.getElementById('check-out');
    
    if (checkInInput && checkOutInput) {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        checkInInput.valueAsDate = today;
        checkOutInput.valueAsDate = tomorrow;
    }
});
