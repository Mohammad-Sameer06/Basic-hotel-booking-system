const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(bodyParser.json());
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
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Missing required fields' });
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
});

// API to login
app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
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
});

// API to get rooms
app.get('/api/rooms', (req, res ) => {
    fs.readFile(path.join(__dirname, 'rooms.json'), 'utf8', (err, data) => {
        if (err) {
            return res.status(500).json({ error: 'Failed to read rooms data' });
        }
        res.json(JSON.parse(data));
    });
});

// API to handle bookings
app.post('/api/book', (req, res) => {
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

    // For a simple backend, we'll just log the booking and return success
    console.log('New Booking:', booking);
    
    // In a real app, you'd save this to a database or a file
    res.status(201).json({ message: 'Booking successful!', booking });
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
