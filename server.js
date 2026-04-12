const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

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
