require('dotenv').config();

const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const { initDatabase, query, hashPassword, verifyPassword, parseFeatures } = require('./db');

const app = express();
const PORT = process.env.PORT || 4000;

app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Accept, Authorization, X-Admin-Email, X-User-Email');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

function formatRoom(room) {
    return {
        id: room.id,
        name: room.name,
        description: room.description,
        price: Number(room.price),
        image: room.image,
        features: parseFeatures(room.features)
    };
}

function formatBooking(booking) {
    return {
        id: booking.id,
        roomId: booking.room_id,
        roomName: booking.room_name,
        customerName: booking.customer_name,
        email: booking.email,
        checkIn: booking.check_in,
        checkOut: booking.check_out,
        nights: Number(booking.nights),
        totalPrice: Number(booking.total_price),
        status: booking.status,
        createdAt: booking.created_at
    };
}

function calculateNights(checkIn, checkOut) {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    return Math.ceil((end - start) / (1000 * 60 * 60 * 24));
}

function isValidBookingStatus(status) {
    return ['pending', 'confirmed', 'cancelled'].includes(status);
}

async function createBookingRecord({ roomId, customerName, email, checkIn, checkOut, status = 'pending' }) {
    if (!roomId || !customerName || !email || !checkIn || !checkOut) {
        const error = new Error('Missing booking details');
        error.statusCode = 400;
        throw error;
    }

    if (!isValidBookingStatus(status)) {
        const error = new Error('Invalid booking status');
        error.statusCode = 400;
        throw error;
    }

    const rooms = await query('SELECT id, name, price FROM rooms WHERE id = ? LIMIT 1', [roomId]);
    const room = rooms[0];

    if (!room) {
        const error = new Error('Room not found');
        error.statusCode = 404;
        throw error;
    }

    const nights = calculateNights(checkIn, checkOut);
    if (nights <= 0) {
        const error = new Error('Check-out must be after check-in');
        error.statusCode = 400;
        throw error;
    }

    const totalPrice = Number(room.price) * nights;
    const result = await query(
        'INSERT INTO bookings (room_id, customer_name, email, check_in, check_out, nights, total_price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [room.id, customerName, email, checkIn, checkOut, nights, totalPrice, status]
    );

    return {
        id: result.insertId,
        roomId: room.id,
        roomName: room.name,
        customerName,
        email,
        checkIn,
        checkOut,
        nights,
        totalPrice,
        status
    };
}

async function requireAdmin(req, res, next) {
    try {
        const adminEmail = req.headers['x-admin-email'];

        if (!adminEmail) {
            return res.status(401).json({ error: 'Admin login required' });
        }

        const admins = await query('SELECT id, name, email, role FROM users WHERE email = ? LIMIT 1', [adminEmail]);
        if (!admins.length || admins[0].role !== 'admin') {
            return res.status(403).json({ error: 'Admin access required' });
        }

        req.admin = admins[0];
        next();
    } catch (error) {
        next(error);
    }
}

async function requireUser(req, res, next) {
    try {
        const userEmail = req.headers['x-user-email'];

        if (!userEmail) {
            return res.status(401).json({ error: 'User login required' });
        }

        const users = await query('SELECT id, name, email, role, created_at FROM users WHERE email = ? LIMIT 1', [userEmail]);
        if (!users.length) {
            return res.status(401).json({ error: 'Invalid user session' });
        }

        req.user = users[0];
        next();
    } catch (error) {
        next(error);
    }
}

app.get('/api/health', (req, res) => {
    res.json({ ok: true });
});

app.post('/api/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'Invalid email format' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }

        const existingUsers = await query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
        if (existingUsers.length > 0) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        const passwordHash = hashPassword(password);
        const result = await query(
            'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [name, email, passwordHash, 'user']
        );

        res.status(201).json({
            message: 'Registration successful!',
            user: { id: result.insertId, name, email, role: 'user' }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Server error. Please try again.' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Missing email or password' });
        }

        const users = await query('SELECT id, name, email, password_hash, role FROM users WHERE email = ? LIMIT 1', [email]);
        const user = users[0];

        if (!user || !verifyPassword(password, user.password_hash)) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        res.json({
            message: 'Login successful!',
            user: { id: user.id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error. Please try again.' });
    }
});

app.get('/api/rooms', async (req, res) => {
    try {
        const rooms = await query('SELECT id, name, description, price, image, features FROM rooms ORDER BY id DESC');
        res.json(rooms.map(formatRoom));
    } catch (error) {
        console.error('Rooms error:', error);
        res.status(500).json({ error: 'Failed to load rooms' });
    }
});

app.post('/api/book', async (req, res) => {
    try {
        const booking = await createBookingRecord({
            roomId: req.body.roomId,
            customerName: req.body.customerName,
            email: req.body.email,
            checkIn: req.body.checkIn,
            checkOut: req.body.checkOut
        });

        res.status(201).json({
            message: 'Booking successful!',
            booking
        });
    } catch (error) {
        console.error('Booking error:', error);
        res.status(error.statusCode || 500).json({ error: error.message || 'Booking failed. Please try again.' });
    }
});

app.get('/api/me', requireUser, async (req, res) => {
    try {
        const bookingStats = await query(
            `SELECT COUNT(*) AS total_bookings, COALESCE(SUM(total_price), 0) AS total_spent
             FROM bookings
             WHERE email = ?`,
            [req.user.email]
        );

        res.json({
            id: req.user.id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
            joinedAt: req.user.created_at,
            totalBookings: Number(bookingStats[0].total_bookings),
            totalSpent: Number(bookingStats[0].total_spent)
        });
    } catch (error) {
        console.error('Profile error:', error);
        res.status(500).json({ error: 'Failed to load profile' });
    }
});

app.get('/api/my-bookings', requireUser, async (req, res) => {
    try {
        const bookings = await query(
            `SELECT b.id, b.room_id, r.name AS room_name, b.customer_name, b.email, b.check_in, b.check_out,
                    b.nights, b.total_price, b.status, b.created_at
             FROM bookings b
             JOIN rooms r ON r.id = b.room_id
             WHERE b.email = ?
             ORDER BY b.created_at DESC`,
            [req.user.email]
        );

        res.json(bookings.map(formatBooking));
    } catch (error) {
        console.error('My bookings error:', error);
        res.status(500).json({ error: 'Failed to load booking history' });
    }
});

app.get('/api/admin/summary', requireAdmin, async (req, res) => {
    try {
        const userCount = await query('SELECT COUNT(*) AS total FROM users');
        const roomCount = await query('SELECT COUNT(*) AS total FROM rooms');
        const bookingCount = await query('SELECT COUNT(*) AS total FROM bookings');
        const revenueRows = await query('SELECT COALESCE(SUM(total_price), 0) AS total FROM bookings');

        res.json({
            users: Number(userCount[0].total),
            rooms: Number(roomCount[0].total),
            bookings: Number(bookingCount[0].total),
            revenue: Number(revenueRows[0].total)
        });
    } catch (error) {
        console.error('Admin summary error:', error);
        res.status(500).json({ error: 'Failed to load summary' });
    }
});

app.get('/api/admin/users', requireAdmin, async (req, res) => {
    try {
        const users = await query('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC');
        res.json(users);
    } catch (error) {
        console.error('Admin users error:', error);
        res.status(500).json({ error: 'Failed to load users' });
    }
});

app.put('/api/admin/users/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, role } = req.body;

        if (!name || !email || !role) {
            return res.status(400).json({ error: 'Missing user fields' });
        }

        if (!['user', 'admin'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        await query('UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?', [name, email, role, id]);
        res.json({ message: 'User updated successfully' });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ error: 'Failed to update user' });
    }
});

app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        await query('DELETE FROM users WHERE id = ?', [id]);
        res.json({ message: 'User deleted successfully' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Failed to delete user' });
    }
});

app.get('/api/admin/rooms', requireAdmin, async (req, res) => {
    try {
        const rooms = await query('SELECT id, name, description, price, image, features, created_at FROM rooms ORDER BY created_at DESC');
        res.json(rooms.map(formatRoom));
    } catch (error) {
        console.error('Admin rooms error:', error);
        res.status(500).json({ error: 'Failed to load rooms' });
    }
});

app.post('/api/admin/rooms', requireAdmin, async (req, res) => {
    try {
        const { name, description, price, image, features } = req.body;

        if (!name || !description || !price || !image) {
            return res.status(400).json({ error: 'Missing room fields' });
        }

        const result = await query(
            'INSERT INTO rooms (name, description, price, image, features) VALUES (?, ?, ?, ?, ?)',
            [name, description, price, image, JSON.stringify(parseFeatures(features))]
        );

        res.status(201).json({ message: 'Room created successfully', roomId: result.insertId });
    } catch (error) {
        console.error('Create room error:', error);
        res.status(500).json({ error: 'Failed to create room' });
    }
});

app.put('/api/admin/rooms/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, price, image, features } = req.body;

        if (!name || !description || !price || !image) {
            return res.status(400).json({ error: 'Missing room fields' });
        }

        await query(
            'UPDATE rooms SET name = ?, description = ?, price = ?, image = ?, features = ? WHERE id = ?',
            [name, description, price, image, JSON.stringify(parseFeatures(features)), id]
        );

        res.json({ message: 'Room updated successfully' });
    } catch (error) {
        console.error('Update room error:', error);
        res.status(500).json({ error: 'Failed to update room' });
    }
});

app.delete('/api/admin/rooms/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        await query('DELETE FROM rooms WHERE id = ?', [id]);
        res.json({ message: 'Room deleted successfully' });
    } catch (error) {
        console.error('Delete room error:', error);
        res.status(500).json({ error: 'Failed to delete room' });
    }
});

app.get('/api/admin/bookings', requireAdmin, async (req, res) => {
    try {
        const bookings = await query(`
            SELECT b.id, b.room_id, r.name AS room_name, b.customer_name, b.email, b.check_in, b.check_out,
                   b.nights, b.total_price, b.status, b.created_at
            FROM bookings b
            JOIN rooms r ON r.id = b.room_id
            ORDER BY b.created_at DESC
        `);

        res.json(bookings.map(formatBooking));
    } catch (error) {
        console.error('Admin bookings error:', error);
        res.status(500).json({ error: 'Failed to load bookings' });
    }
});

app.post('/api/admin/bookings', requireAdmin, async (req, res) => {
    try {
        const booking = await createBookingRecord({
            roomId: req.body.roomId,
            customerName: req.body.customerName,
            email: req.body.email,
            checkIn: req.body.checkIn,
            checkOut: req.body.checkOut,
            status: req.body.status || 'pending'
        });

        res.status(201).json({
            message: 'Booking created successfully',
            booking
        });
    } catch (error) {
        console.error('Create booking error:', error);
        res.status(error.statusCode || 500).json({ error: error.message || 'Failed to create booking' });
    }
});

app.put('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!isValidBookingStatus(status)) {
            return res.status(400).json({ error: 'Invalid booking status' });
        }

        await query('UPDATE bookings SET status = ? WHERE id = ?', [status, id]);
        res.json({ message: 'Booking updated successfully' });
    } catch (error) {
        console.error('Update booking error:', error);
        res.status(500).json({ error: 'Failed to update booking' });
    }
});

app.delete('/api/admin/bookings/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        await query('DELETE FROM bookings WHERE id = ?', [id]);
        res.json({ message: 'Booking deleted successfully' });
    } catch (error) {
        console.error('Delete booking error:', error);
        res.status(500).json({ error: 'Failed to delete booking' });
    }
});

app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

async function startServer() {
    await initDatabase();

    const server = app.listen(PORT, () => {
        console.log(`Server is running on http://localhost:${PORT}`);
        console.log('API endpoints:');
        console.log('  - POST /api/register - Create account');
        console.log('  - POST /api/login - Login');
        console.log('  - GET /api/rooms - Get all rooms');
        console.log('  - POST /api/book - Create booking');
        console.log('  - GET /api/admin/summary - Admin dashboard summary');
    });

    server.on('error', (error) => {
        console.error('Failed to start server:', error.message);
    });
}

startServer().catch((error) => {
    console.error('Startup error:', error.message);
    process.exit(1);
});
