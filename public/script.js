// Initialize user session
function initializeUserSession() {
    const user = JSON.parse(localStorage.getItem('user'));
    const userMenuContainer = document.getElementById('user-menu');
    const navLinks = document.getElementById('nav-links');
    const currentPath = window.location.pathname.toLowerCase();
    const isProfilePage = currentPath.endsWith('/profile.html');
    const isBookingsPage = currentPath.endsWith('/bookings.html');

    if (userMenuContainer && navLinks) {
        if (user) {
            userMenuContainer.innerHTML = `
                <span class="user-name" title="${user.name}">${user.name}</span>
                <a href="http://localhost:4000/profile.html" class="user-nav-link profile-link-icon ${isProfilePage ? 'active' : ''}" aria-label="Profile" title="Profile">
                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z"></path>
                    </svg>
                </a>
                <a href="http://localhost:4000/bookings.html" class="user-nav-link ${isBookingsPage ? 'active' : ''}">My Bookings</a>
                ${user.role === 'admin' ? '<a href="http://localhost:4000/admin.html" class="user-nav-link">Admin</a>' : ''}
                <button class="btn-logout" onclick="logout()">Logout</button>
            `;
        } else {
            userMenuContainer.innerHTML = `<a href="http://localhost:4000/login.html" class="btn-login">Login</a>`;
        }
    }
}

function logout() {
    localStorage.removeItem('user');
    window.location.href = 'http://localhost:4000/index.html';
}

document.addEventListener('DOMContentLoaded', () => {
    initializeUserSession();

    const fallbackRooms = [
        {
            id: 1,
            name: 'Deluxe Ocean Suite',
            description: 'Luxurious suite with a breathtaking view of the ocean, featuring a king-sized bed and premium amenities.',
            price: 18500,
            image: 'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80',
            features: ['Ocean View', 'King Bed', 'Mini Bar', 'Free Wi-Fi']
        },
        {
            id: 2,
            name: 'Executive City View',
            description: 'Modern room designed for business travelers, overlooking the vibrant city skyline.',
            price: 12000,
            image: 'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=800&q=80',
            features: ['City View', 'Queen Bed', 'Work Desk', 'Free Wi-Fi']
        },
        {
            id: 3,
            name: 'Royal Garden Villa',
            description: 'Private villa surrounded by lush gardens, offering peace and tranquility for your stay.',
            price: 32000,
            image: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
            features: ['Private Garden', 'King Bed', 'Private Pool', 'Free Wi-Fi']
        }
    ];

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }

    const navbar = document.querySelector('.navbar');
    const navToggle = document.getElementById('nav-toggle');
    const navLinks = document.getElementById('nav-links');
    const roomsGrid = document.getElementById('rooms-grid');
    const bookingModal = document.getElementById('booking-modal');
    const closeBtn = document.querySelector('.close-btn');
    const bookingForm = document.getElementById('booking-form');
    const bookingCheckInInput = document.getElementById('booking-check-in');
    const bookingCheckOutInput = document.getElementById('booking-check-out');
    
    let selectedRoom = null;

    function getToastContainer() {
        let container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
        return container;
    }

    function showToast(message, type = 'info') {
        const container = getToastContainer();
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.textContent = message;

        container.appendChild(toast);
        window.setTimeout(() => {
            toast.classList.add('show');
        }, 20);

        window.setTimeout(() => {
            toast.classList.remove('show');
            window.setTimeout(() => {
                toast.remove();
            }, 250);
        }, 3000);
    }

    function formatDate(date) {
        return date.toISOString().slice(0, 10);
    }

    function getBookingDates() {
        if (bookingCheckInInput && bookingCheckOutInput && bookingCheckInInput.value && bookingCheckOutInput.value) {
            return {
                checkIn: bookingCheckInInput.value,
                checkOut: bookingCheckOutInput.value
            };
        }

        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        return {
            checkIn: formatDate(today),
            checkOut: formatDate(tomorrow)
        };
    }

    function getApiBase() {
        return 'http://localhost:4000';
    }

    async function readJsonResponse(response) {
        const text = await response.text();

        if (!text) {
            return {};
        }

        try {
            return JSON.parse(text);
        } catch {
            throw new Error(text.slice(0, 200) || 'Server returned an unexpected response');
        }
    }

    function calculateNights(checkIn, checkOut) {
        const d1 = new Date(checkIn);
        const d2 = new Date(checkOut);
        return Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24));
    }

    function updateBookingPrice() {
        if (!selectedRoom || !bookingCheckInInput || !bookingCheckOutInput) {
            return;
        }

        const checkIn = bookingCheckInInput.value;
        const checkOut = bookingCheckOutInput.value;

        if (!checkIn || !checkOut) {
            document.getElementById('display-price').textContent = '-';
            return;
        }

        const nights = calculateNights(checkIn, checkOut);
        if (nights <= 0) {
            document.getElementById('display-price').textContent = 'Select valid dates';
            return;
        }

        document.getElementById('display-price').textContent = `₹${selectedRoom.price * nights}`;
    }

    // Handle navbar scroll effect
    const isHomePage = window.location.pathname.endsWith('index.html') || window.location.pathname === '/' || window.location.pathname.endsWith('/');

    // Mobile navigation toggle
    if (navToggle && navLinks) {
        navToggle.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('open');
            navToggle.classList.toggle('open', isOpen);
            navToggle.setAttribute('aria-expanded', String(isOpen));
            document.body.classList.toggle('menu-open', isOpen);
        });

        navLinks.querySelectorAll('a, button').forEach((el) => {
            el.addEventListener('click', () => {
                navLinks.classList.remove('open');
                navToggle.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
                document.body.classList.remove('menu-open');
            });
        });

        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                navLinks.classList.remove('open');
                navToggle.classList.remove('open');
                navToggle.setAttribute('aria-expanded', 'false');
                document.body.classList.remove('menu-open');
            }
        });
    }
    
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
                const response = await fetch(`${getApiBase()}/api/rooms`);
                if (!response.ok) {
                    throw new Error(`Failed to load rooms (${response.status})`);
                }
                const rooms = await readJsonResponse(response);
                if (!Array.isArray(rooms) || rooms.length === 0) {
                    roomsGrid.innerHTML = '<p class="text-center">No rooms available right now.</p>';
                    return;
                }
                displayRooms(rooms);
            } catch (error) {
                showToast('Rooms service unavailable. Showing fallback rooms.', 'error');
                displayRooms(fallbackRooms);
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
            const user = JSON.parse(localStorage.getItem('user'));
            
            if (!user) {
                showToast('Please login to book a room', 'error');
                window.location.href = 'http://localhost:4000/login.html';
                return;
            }

            const today = new Date();
            const tomorrow = new Date(today);
            tomorrow.setDate(tomorrow.getDate() + 1);

            selectedRoom = room;
            document.getElementById('selected-room-name').textContent = room.name;
            document.getElementById('room-id').value = room.id;

            if (bookingCheckInInput && bookingCheckOutInput) {
                bookingCheckInInput.value = formatDate(today);
                bookingCheckOutInput.value = formatDate(tomorrow);
                bookingCheckInInput.min = formatDate(today);
                bookingCheckOutInput.min = formatDate(tomorrow);
            }

            updateBookingPrice();
            
            bookingModal.classList.add('active');
        };

        if (bookingCheckInInput && bookingCheckOutInput) {
            bookingCheckInInput.addEventListener('change', () => {
                if (bookingCheckOutInput.value && bookingCheckOutInput.value <= bookingCheckInInput.value) {
                    const nextDay = new Date(bookingCheckInInput.value);
                    nextDay.setDate(nextDay.getDate() + 1);
                    bookingCheckOutInput.value = formatDate(nextDay);
                }

                const nextDay = new Date(bookingCheckInInput.value);
                nextDay.setDate(nextDay.getDate() + 1);
                bookingCheckOutInput.min = formatDate(nextDay);
                updateBookingPrice();
            });

            bookingCheckOutInput.addEventListener('change', updateBookingPrice);
        }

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
            const { checkIn, checkOut } = getBookingDates();

            if (!checkIn || !checkOut) {
                showToast('Please select check-in and check-out dates.', 'error');
                return;
            }

            if (calculateNights(checkIn, checkOut) <= 0) {
                showToast('Check-out date must be after check-in date.', 'error');
                return;
            }
            
            const bookingData = {
                roomId: document.getElementById('room-id').value,
                customerName: document.getElementById('customer-name').value,
                email: document.getElementById('customer-email').value,
                checkIn,
                checkOut
            };

            try {
                const response = await fetch(`${getApiBase()}/api/book`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(bookingData)
                });
                
                const result = await readJsonResponse(response);
                
                if (response.ok) {
                    showToast('Booking confirmed. Thank you for choosing Grand Vista.', 'success');
                    bookingModal.classList.remove('active');
                    bookingForm.reset();
                } else {
                    showToast(result.error || 'Booking failed. Please try again.', 'error');
                }
            } catch (error) {
                showToast(error.message || 'Something went wrong. Please try again.', 'error');
            }
        };
    }

    if (bookingCheckInInput && bookingCheckOutInput) {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        bookingCheckInInput.value = formatDate(today);
        bookingCheckOutInput.value = formatDate(tomorrow);
        bookingCheckInInput.min = formatDate(today);
        bookingCheckOutInput.min = formatDate(tomorrow);
    }
});
