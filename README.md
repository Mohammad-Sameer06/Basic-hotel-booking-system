# 🏨 Hotel Booking System

A professional hotel booking web application built with **HTML, CSS, JavaScript** (frontend) and **Node.js + Express** (backend). Users can browse available rooms, view amenities, and make reservations through a sleek, modern UI.

---

## 📸 Features

- **Multi-page layout** — Home, Rooms, Amenities, User Profiles, Bookings, Login, and Admin Panel
- **User Authentication** — Secure login/registration system with role-based access
- **Live room listings** — Fetched dynamically from the MySQL database
- **Room booking system** — Complete booking flow from dates selection to confirmation
- **Admin Dashboard** — Dedicated control center to manage users, rooms, and bookings
- **Responsive design** — Premium look and feel across all screen sizes
- **REST API** — Comprehensive Express server endpoints for users, rooms, and bookings

---

## 🗂️ Project Structure

```text
Hotel Booking System/
├── public/
│   ├── admin.html        # Admin control center
│   ├── amenities.html    # Amenities page
│   ├── bookings.html     # User booking history
│   ├── index.html        # Home / Landing page
│   ├── login.html        # User login and registration
│   ├── profile.html      # User profile summary
│   ├── rooms.html        # Rooms listing page
│   ├── script.js         # Frontend JavaScript logic
│   └── style.css         # Global styles
├── .env.example          # Environment variables template
├── db.js                 # MySQL database configuration and logic
├── package.json          # Project metadata and dependencies
├── rooms.json            # Seed data for rooms table
├── schema.sql            # Database schema definition
├── server.js             # Express backend server
├── users.json            # Seed data for users table
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v16 or higher)
- npm (comes with Node.js)
- [MySQL](https://www.mysql.com/) server (running locally or remotely)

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

3. **Configure Environment Variables**
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Update the `.env` file with your MySQL credentials:
     ```env
     MYSQL_DATABASE=hotel_booking_system
     MYSQL_HOST=localhost
     MYSQL_USER=root
     MYSQL_PASSWORD=yourpassword
     MYSQL_PORT=3306
     ```

4. **Start the server**
   *Note: The server will automatically initialize the database schema and seed data from JSON files on startup if the tables are empty.*
   ```bash
   node server.js
   ```

5. **Open in browser**
   ```text
   http://localhost:3000
   ```

---

## 🔌 API Endpoints

| Method | Endpoint     | Description              |
|--------|-------------|--------------------------|
| POST   | `/api/register` | Registers a new user |
| POST   | `/api/login`  | Authenticates a user |
| GET    | `/api/rooms`  | Returns all available room listings |
| POST   | `/api/book`   | Submits a booking request (Auth required) |
| GET    | `/api/my-bookings` | Returns logged-in user's bookings |
| GET/POST/PUT/DELETE | `/api/admin/*` | Admin endpoints for users, rooms, and bookings |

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
| Database | MySQL |
| Package Manager | npm |

---

## 📦 Dependencies

- [express](https://expressjs.com/) `^5.2.1` — Web framework for Node.js
- [body-parser](https://www.npmjs.com/package/body-parser) `^2.2.2` — Request body parsing middleware
- [mysql2](https://www.npmjs.com/package/mysql2) `^3.22.0` — MySQL client for Node.js
- [dotenv](https://www.npmjs.com/package/dotenv) `^17.4.2` — Environment variable management

---

## 📄 License

This project is licensed under the **ISC License**.