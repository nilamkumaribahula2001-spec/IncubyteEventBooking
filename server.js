
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");

const initializeDatabase = require("./database");
const { authenticateToken, adminOnly } = require("./authMiddleware");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is missing in .env file");
}

let db;

const dbPath = path.join(__dirname, "events.db");

// Save database
function saveDatabase() {
    fs.writeFileSync(dbPath, Buffer.from(db.export()));
}

// Get user by email
function getUserByEmail(email) {
    const statement = db.prepare(
        "SELECT * FROM users WHERE email = ?"
    );

    statement.bind([email]);

    const user = statement.step()
        ? statement.getAsObject()
        : null;

    statement.free();

    return user;
}

// ===============================
// REGISTER API
// ===============================

app.post("/api/auth/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (typeof password !== "string" || password.length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        if (getUserByEmail(cleanEmail)) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        db.run(
            `INSERT INTO users (name, email, password, role)
             VALUES (?, ?, ?, 'user')`,
            [name.trim(), cleanEmail, hashedPassword]
        );

        saveDatabase();

        return res.status(201).json({
            message: "Registration successful"
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Registration failed"
        });
    }
});

// ===============================
// LOGIN API
// ===============================

app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = getUserByEmail(email.trim().toLowerCase());

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.json({
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Login failed"
        });
    }
});

// ===============================
// GET ALL UPCOMING EVENTS
// ===============================

app.get("/api/events", (req, res) => {
    try {
        const statement = db.prepare(`
            SELECT * FROM events
            WHERE datetime(date_time) > datetime('now')
            ORDER BY date_time ASC
        `);

        const events = [];

        while (statement.step()) {
            events.push(statement.getAsObject());
        }

        statement.free();

        res.json(events);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Could not fetch events"
        });
    }
});

// ===============================
// SEARCH EVENTS
// ===============================

app.get("/api/events/search", (req, res) => {
    try {
        const search = `%${(req.query.q || "").trim()}%`;

        const statement = db.prepare(`
            SELECT * FROM events
            WHERE (
                name LIKE ?
                OR category LIKE ?
                OR venue LIKE ?
            )
            AND datetime(date_time) > datetime('now')
            ORDER BY date_time ASC
        `);

        statement.bind([search, search, search]);

        const events = [];

        while (statement.step()) {
            events.push(statement.getAsObject());
        }

        statement.free();

        res.json(events);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Event search failed"
        });
    }
});

// ===============================
// CREATE EVENT - ADMIN ONLY
// ===============================

app.post(
    "/api/events",
    authenticateToken,
    adminOnly,
    (req, res) => {
        try {
            const {
                event_code,
                name,
                venue,
                category,
                date_time,
                ticket_price,
                seats_available
            } = req.body;

            if (
                !event_code ||
                !name ||
                !venue ||
                !category ||
                !date_time ||
                ticket_price === undefined ||
                seats_available === undefined
            ) {
                return res.status(400).json({
                    message: "All event fields are required"
                });
            }

            const eventDate = new Date(date_time);

            if (
                Number.isNaN(eventDate.getTime()) ||
                eventDate <= new Date()
            ) {
                return res.status(400).json({
                    message: "Event date must be in the future"
                });
            }

            if (
                !Number.isFinite(Number(ticket_price)) ||
                Number(ticket_price) < 0 ||
                !Number.isInteger(Number(seats_available)) ||
                Number(seats_available) < 0
            ) {
                return res.status(400).json({
                    message: "Invalid ticket price or seat count"
                });
            }

            db.run(
                `INSERT INTO events (
                    event_code,
                    name,
                    venue,
                    category,
                    date_time,
                    ticket_price,
                    seats_available
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    event_code.trim(),
                    name.trim(),
                    venue.trim(),
                    category.trim(),
                    eventDate.toISOString(),
                    Number(ticket_price),
                    Number(seats_available)
                ]
            );

            saveDatabase();

            return res.status(201).json({
                message: "Event created successfully"
            });

        } catch (error) {
            console.error(error);

            if (error.message && error.message.includes("UNIQUE")) {
                return res.status(409).json({
                    message: "Event code already exists"
                });
            }

            return res.status(500).json({
                message: "Event creation failed"
            });
        }
    }
);

// ===============================
// START SERVER
// ===============================


async function startServer() {
    db = await initializeDatabase();

    const adminEmail = process.env.ADMIN_EMAIL.toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
        throw new Error("Admin credentials missing in .env file");
    }

    let admin = getUserByEmail(adminEmail);

    if (!admin) {
        const hashedPassword = await bcrypt.hash(adminPassword, 10);

        db.run(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
            ["Admin", adminEmail, hashedPassword, "admin"]
        );

        saveDatabase();
        console.log("Admin account created successfully!");
    } else {
        db.run(
            "UPDATE users SET role = ? WHERE email = ?",
            ["admin", adminEmail]
        );

        saveDatabase();
        console.log("Admin account verified!");
    }

    app.listen(PORT, () => {
        console.log(`Server running at http://localhost:${PORT}`);
    });
}



// ===============================
// BOOK TICKETS API
// ===============================

app.post("/api/bookings", authenticateToken, (req, res) => {
    try {
        const { event_id, tickets } = req.body;
        const user_id = req.user.id;

        if (
            !Number.isInteger(event_id) ||
            !Number.isInteger(tickets) ||
            tickets < 1
        ) {
            return res.status(400).json({
                message: "Valid event ID and ticket quantity required"
            });
        }

        const eventStatement = db.prepare(
            "SELECT * FROM events WHERE id = ?"
        );

        eventStatement.bind([event_id]);

        const event = eventStatement.step()
            ? eventStatement.getAsObject()
            : null;

        eventStatement.free();

        if (!event) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        if (new Date(event.date_time) <= new Date()) {
            return res.status(400).json({
                message: "Cannot book a past event"
            });
        }

        if (tickets > event.seats_available) {
            return res.status(400).json({
                message: "Not enough seats available"
            });
        }

        const total_price = event.ticket_price * tickets;

        db.run(
            `INSERT INTO bookings
            (user_id, event_id, tickets, total_price, booking_date, status)
            VALUES (?, ?, ?, ?, ?, 'confirmed')`,
            [user_id, event_id, tickets, total_price, new Date().toISOString()]
        );

        db.run(
            "UPDATE events SET seats_available = seats_available - ? WHERE id = ?",
            [tickets, event_id]
        );

        saveDatabase();

        return res.status(201).json({
            message: "Booking successful",
            total_price
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Booking failed"
        });
    }
});
// BOOK TICKETS API
// ...booking code...
// ===============================
// MY BOOKINGS API
// ===============================

app.get("/api/bookings/my", authenticateToken, (req, res) => {
    try {
        const statement = db.prepare(`
            SELECT
                bookings.id,
                bookings.event_id,
                events.name AS event_name,
                events.venue,
                events.date_time,
                bookings.tickets,
                bookings.total_price,
                bookings.booking_date,
                bookings.status
            FROM bookings
            JOIN events ON bookings.event_id = events.id
            WHERE bookings.user_id = ?
            ORDER BY bookings.booking_date DESC
        `);

        statement.bind([req.user.id]);

        const bookings = [];

        while (statement.step()) {
            bookings.push(statement.getAsObject());
        }

        statement.free();

        return res.json(bookings);

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Could not fetch bookings"
        });
    }
});
// ===============================
// CANCEL BOOKING API
// ===============================

app.delete("/api/bookings/:id", authenticateToken, (req, res) => {
    try {
        const bookingId = Number(req.params.id);

        if (!Number.isInteger(bookingId) || bookingId < 1) {
            return res.status(400).json({
                message: "Invalid booking ID"
            });
        }

        const statement = db.prepare(`
            SELECT bookings.*, events.date_time
            FROM bookings
            JOIN events ON bookings.event_id = events.id
            WHERE bookings.id = ? AND bookings.user_id = ?
        `);

        statement.bind([bookingId, req.user.id]);

        const booking = statement.step()
            ? statement.getAsObject()
            : null;

        statement.free();

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }
    

        if (booking.status === "cancelled") {
            return res.status(400).json({
                message: "Booking already cancelled"
            });
        }

        if (new Date(booking.date_time) <= new Date()) {
            return res.status(400).json({
                message: "Cannot cancel after event has started"
            });
        }

        db.run(
            "UPDATE bookings SET status = 'cancelled' WHERE id = ?",
            [bookingId]
        );

        db.run(
            "UPDATE events SET seats_available = seats_available + ? WHERE id = ?",
            [booking.tickets, booking.event_id]
        );

        saveDatabase();

        return res.json({
            message: "Booking cancelled successfully"
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Booking cancellation failed"
        });
    }
});
if (require.main === module) {
    startServer().catch(console.error);
}

// Admin: Update Event
app.put("/api/events/:id", authenticateToken, adminOnly, (req, res) => {
    const { id } = req.params;
    const {
        name,
        venue,
        category,
        date_time,
        ticket_price,
        seats_available
    } = req.body;

    try {
        const event = db.exec(
            "SELECT * FROM events WHERE id = ?",
            [Number(id)]
        );

        if (!event.length || !event[0].values.length) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        if (
            !name || !venue || !category || !date_time ||
            ticket_price < 0 ||
            !Number.isInteger(Number(seats_available)) ||
            Number(seats_available) < 0
        ) {
            return res.status(400).json({
                message: "Invalid event details"
            });
        }

        db.run(
            `UPDATE events
             SET name = ?, venue = ?, category = ?,
                 date_time = ?, ticket_price = ?, seats_available = ?
             WHERE id = ?`,
            [
                name,
                venue,
                category,
                date_time,
                Number(ticket_price),
                Number(seats_available),
                Number(id)
            ]
        );

        saveDatabase();

        res.json({
            message: "Event updated successfully"
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to update event"
        });
    }
});

// Admin: Delete Event
app.delete("/api/events/:id", authenticateToken, adminOnly, (req, res) => {
    const { id } = req.params;

    try {
        const result = db.exec(
            "SELECT id FROM events WHERE id = ?",
            [Number(id)]
        );

        if (!result.length || !result[0].values.length) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        const bookingResult = db.exec(
            "SELECT id FROM bookings WHERE event_id = ? AND status = 'confirmed'",
            [Number(id)]
        );

        if (bookingResult.length && bookingResult[0].values.length) {
            return res.status(400).json({
                message: "Cannot delete an event with confirmed bookings"
            });
        }

        db.run("DELETE FROM events WHERE id = ?", [Number(id)]);

        saveDatabase();

        res.json({
            message: "Event deleted successfully"
        });
    } catch (error) {
        res.status(500).json({
            message: "Failed to delete event"
        });
    }
});
// ===============================
// ADD SEATS API - ADMIN ONLY
// ===============================

app.post("/api/events/:id/add-seats", authenticateToken, adminOnly, (req, res) => {
    try {
        const eventId = Number(req.params.id);
        const { seats } = req.body;

        if (
            !Number.isInteger(eventId) ||
            eventId < 1 ||
            !Number.isInteger(seats) ||
            seats < 1
        ) {
            return res.status(400).json({
                message: "Valid event ID and seat quantity required"
            });
        }

        const statement = db.prepare(
            "SELECT id FROM events WHERE id = ?"
        );

        statement.bind([eventId]);

        const eventExists = statement.step();
        statement.free();

        if (!eventExists) {
            return res.status(404).json({
                message: "Event not found"
            });
        }

        db.run(
            "UPDATE events SET seats_available = seats_available + ? WHERE id = ?",
            [seats, eventId]
        );

        saveDatabase();

        return res.json({
            message: `${seats} seats added successfully`
        });

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Failed to add seats"
        });
    }
});
module.exports = { app, startServer };
