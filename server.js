const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;

// Add CORS headers FIRST before other middleware
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Helper function to hash passwords (simple hashing)
function hashPassword(password) {
    return Buffer.from(password).toString('base64');
}

// Helper function to verify passwords
function verifyPassword(password, hash) {
    return hashPassword(password) === hash;
}

// Helper function to read users
function readUsers() {
    try {
        const data = fs.readFileSync(path.join(__dirname, 'users.json'), 'utf8');
        return JSON.parse(data);
    } catch {
        return [];
    }
}

// Helper function to write users
function writeUsers(users) {
    fs.writeFileSync(path.join(__dirname, 'users.json'), JSON.stringify(users, null, 2));
}

// API to register
app.post('/api/register', (req, res) => {
    try {
        console.log('Register request received:', { email: req.body.email, name: req.body.name });
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            console.log('Missing fields');
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ error: 'Invalid email format' });
        }

        const users = readUsers();
        
        if (users.find(u => u.email === email)) {
            return res.status(400).json({ error: 'Email already registered' });
        }

        const newUser = {
            id: Date.now(),
            name,
            email,
            passwordHash: hashPassword(password),
            createdAt: new Date()
        };

        users.push(newUser);
        writeUsers(users);

        res.status(201).json({ 
            message: 'Registration successful!',
            user: { id: newUser.id, name: newUser.name, email: newUser.email }
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Server error. Please try again.' });
    }
});

// API to login
app.post('/api/login', (req, res) => {
    try {
        console.log('Login request received:', { email: req.body.email });
        const { email, password } = req.body;

        if (!email || !password) {
            console.log('Missing email or password');
            return res.status(400).json({ error: 'Missing email or password' });
        }

        const users = readUsers();
        const user = users.find(u => u.email === email);

        if (!user || !verifyPassword(password, user.passwordHash)) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        res.json({ 
            message: 'Login successful!',
            user: { id: user.id, name: user.name, email: user.email }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error. Please try again.' });
    }
});

// API to get rooms
app.get('/api/rooms', (req, res) => {
    try {
        fs.readFile(path.join(__dirname, 'rooms.json'), 'utf8', (err, data) => {
            if (err) {
                return res.status(500).json({ error: 'Failed to read rooms data' });
            }
            res.json(JSON.parse(data));
        });
    } catch (error) {
        console.error('Rooms error:', error);
        res.status(500).json({ error: 'Failed to load rooms' });
    }
});

// API to handle bookings
app.post('/api/book', (req, res) => {
    try {
        const { roomId, customerName, email, checkIn, checkOut } = req.body;
        
        if (!roomId || !customerName || !email || !checkIn || !checkOut) {
            return res.status(400).json({ error: 'Missing booking details' });
        }

        const booking = {
            id: Date.now(),
            roomId,
            customerName,
            email,
            checkIn,
            checkOut,
            timestamp: new Date()
        };

        console.log('New Booking:', booking);
        
        res.status(201).json({ message: 'Booking successful!', booking });
    } catch (error) {
        console.error('Booking error:', error);
        res.status(500).json({ error: 'Booking failed. Please try again.' });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

const server = app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log(`API endpoints:`);
    console.log(`  - POST /api/register - Create account`);
    console.log(`  - POST /api/login - Login`);
    console.log(`  - GET /api/rooms - Get all rooms`);
    console.log(`  - POST /api/book - Create booking`);
});

server.on('error', (error) => {
    console.error('Failed to start server:', error.message);
});

// Keep the process attached in environments where the terminal can otherwise close early.
process.stdin.resume();
