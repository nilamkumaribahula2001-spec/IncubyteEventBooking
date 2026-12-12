
const initSqlJs = require("sql.js");
const fs = require("fs");
const path = require("path");

const dbPath = path.join(__dirname, "events.db");

async function initializeDatabase() {
    const SQL = await initSqlJs();

    let db;

    if (fs.existsSync(dbPath)) {
        const buffer = fs.readFileSync(dbPath);
        db = new SQL.Database(buffer);
    } else {
        db = new SQL.Database();
    }

    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT DEFAULT 'user'
        );

        CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_code TEXT UNIQUE NOT NULL,
            name TEXT NOT NULL,
            venue TEXT NOT NULL,
            category TEXT NOT NULL,
            date_time TEXT NOT NULL,
            ticket_price REAL NOT NULL,
            seats_available INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            event_id INTEGER NOT NULL,
            tickets INTEGER NOT NULL,
            total_price REAL NOT NULL,
            booking_date TEXT NOT NULL,
            status TEXT DEFAULT 'confirmed',
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (event_id) REFERENCES events(id)
        );
    `);

    db.run("PRAGMA foreign_keys = ON");

    fs.writeFileSync(dbPath, Buffer.from(db.export()));

    console.log("Database tables created successfully!");

    return db;
}

module.exports = initializeDatabase;
