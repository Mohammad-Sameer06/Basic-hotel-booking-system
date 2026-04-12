const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mysql = require('mysql2/promise');

const DB_NAME = process.env.MYSQL_DATABASE || 'hotel_booking_system';
const DB_HOST = process.env.MYSQL_HOST || 'localhost';
const DB_USER = process.env.MYSQL_USER || 'root';
const DB_PASSWORD = process.env.MYSQL_PASSWORD || '';
const DB_PORT = Number(process.env.MYSQL_PORT || 3306);

let pool = null;

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
    const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
    if (!storedHash) {
        return false;
    }

    if (storedHash.startsWith('legacy:')) {
        return Buffer.from(password).toString('base64') === storedHash.slice(7);
    }

    const parts = storedHash.split(':');
    if (parts.length !== 2) {
        return false;
    }

    const [salt, hash] = parts;
    const computed = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(computed, 'hex'));
}

function toJson(value) {
    return JSON.stringify(Array.isArray(value) ? value : []);
}

function parseFeatures(value) {
    if (!value) {
        return [];
    }

    if (Array.isArray(value)) {
        return value;
    }

    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return value.split(',').map((item) => item.trim()).filter(Boolean);
        }
    }

    return [];
}

async function createAdminPool() {
    return mysql.createConnection({
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        port: DB_PORT,
        multipleStatements: true
    });
}

async function initDatabase() {
    const adminConnection = await createAdminPool();
    await adminConnection.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await adminConnection.end();

    pool = mysql.createPool({
        host: DB_HOST,
        user: DB_USER,
        password: DB_PASSWORD,
        port: DB_PORT,
        database: DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    });

    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(120) NOT NULL,
            email VARCHAR(160) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS rooms (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(160) NOT NULL,
            description TEXT NOT NULL,
            price DECIMAL(10,2) NOT NULL,
            image TEXT NOT NULL,
            features JSON NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            room_id BIGINT UNSIGNED NOT NULL,
            customer_name VARCHAR(160) NOT NULL,
            email VARCHAR(160) NOT NULL,
            check_in DATE NOT NULL,
            check_out DATE NOT NULL,
            nights INT NOT NULL,
            total_price DECIMAL(10,2) NOT NULL,
            status ENUM('pending', 'confirmed', 'cancelled') NOT NULL DEFAULT 'pending',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (id),
            CONSTRAINT fk_bookings_room FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    await seedUsers();
    await seedRooms();
}

async function seedUsers() {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@grandvista.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';

    const [adminRows] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [adminEmail]);
    if (adminRows.length === 0) {
        await pool.query(
            'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            ['Grand Vista Admin', adminEmail, hashPassword(adminPassword), 'admin']
        );
    }

    const legacyUsersPath = path.join(__dirname, 'users.json');
    if (!fs.existsSync(legacyUsersPath)) {
        return;
    }

    let legacyUsers = [];
    try {
        legacyUsers = JSON.parse(fs.readFileSync(legacyUsersPath, 'utf8'));
    } catch {
        legacyUsers = [];
    }

    for (const user of legacyUsers) {
        if (!user || !user.email) {
            continue;
        }

        const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [user.email]);
        if (existing.length > 0) {
            continue;
        }

        await pool.query(
            'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [user.name || 'User', user.email, `legacy:${user.passwordHash || ''}`, 'user']
        );
    }
}

async function seedRooms() {
    const [rooms] = await pool.query('SELECT id FROM rooms LIMIT 1');
    if (rooms.length > 0) {
        return;
    }

    const roomsPath = path.join(__dirname, 'rooms.json');
    if (!fs.existsSync(roomsPath)) {
        return;
    }

    let roomData = [];
    try {
        roomData = JSON.parse(fs.readFileSync(roomsPath, 'utf8'));
    } catch {
        roomData = [];
    }

    for (const room of roomData) {
        await pool.query(
            'INSERT INTO rooms (name, description, price, image, features) VALUES (?, ?, ?, ?, ?)',
            [room.name, room.description, room.price, room.image, toJson(parseFeatures(room.features))]
        );
    }
}

function getPool() {
    if (!pool) {
        throw new Error('Database is not initialized yet');
    }
    return pool;
}

async function query(sql, params = []) {
    const [rows] = await getPool().query(sql, params);
    return rows;
}

module.exports = {
    initDatabase,
    query,
    hashPassword,
    verifyPassword,
    parseFeatures
};
