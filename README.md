# 🏨 Hotel Booking System

A professional hotel booking web application built with **HTML, CSS, JavaScript** (frontend) and **Node.js + Express** (backend). Users can browse available rooms, view amenities, and make reservations through a sleek, modern UI.

---

## 📸 Features

- **Multi-page layout** — Dedicated pages for Home, Rooms, and Amenities
- **Live room listings** — Fetched dynamically from the backend API
- **Room booking form** — Collects customer name, email, check-in & check-out dates
- **Responsive design** — Premium look and feel across all screen sizes
- **REST API** — Express server with endpoints for rooms and bookings

---

## 🗂️ Project Structure

```
Hotel Booking System/
├── public/
│   ├── index.html        # Home / Landing page
│   ├── rooms.html        # Rooms listing page
│   ├── amenities.html    # Amenities page
│   ├── script.js         # Frontend JavaScript logic
│   └── style.css         # Global styles
├── rooms.json            # Room data (acts as a simple data store)
├── server.js             # Express backend server
├── package.json
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16 or higher)
- npm (comes with Node.js)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Mohammad-Sameer06/Basic-hotel-booking-system.git
   cd Basic-hotel-booking-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the server**
   ```bash
   node server.js
   ```

4. **Open in browser**
   ```
   http://localhost:3000
   ```

---

## 🔌 API Endpoints

| Method | Endpoint     | Description              |
|--------|-------------|--------------------------|
| GET    | `/api/rooms` | Returns all room listings |
| POST   | `/api/book`  | Submits a booking request |

### POST `/api/book` — Request Body

```json
{
  "roomId": 1,
  "customerName": "John Doe",
  "email": "john@example.com",
  "checkIn": "2026-04-01",
  "checkOut": "2026-04-05"
}
```

---

## 🛏️ Available Rooms

| Room | Price/Night |
|------|-------------|
| Deluxe Ocean Suite | ₹18,500 |
| Executive City View | ₹12,000 |
| Royal Garden Villa | ₹32,000 |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, JavaScript (Vanilla) |
| Backend | Node.js, Express 5 |
| Data | JSON file (`rooms.json`) |
| Package Manager | npm |

---

## 📦 Dependencies

- [express](https://expressjs.com/) `^5.2.1` — Web framework for Node.js
- [body-parser](https://www.npmjs.com/package/body-parser) `^2.2.2` — Request body parsing middleware

---

## 📄 License

This project is licensed under the **ISC License**.