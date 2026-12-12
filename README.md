# Incubyte Event Ticket Booking System

A full-stack Event Ticket Booking System built using React, Vite, Node.js, Express, and SQL.js.

## Features

### User Features
- User registration and login.
- JWT-based authentication.
- Browse available events.
- Search and filter events.
- Book event tickets with quantity selection.
- View personal bookings.
- Cancel bookings before the event starts.
- Restore available seats after cancellation.

### Admin Features
- Create new events.
- Edit existing events.
- Delete events.
- Add seats to existing events.

## Technology Stack

**Frontend**
- React
- Vite
- CSS

**Backend**
- Node.js
- Express.js
- SQL.js
- JSON Web Token (JWT)

**Testing**
- Jest
- Supertest

## Project Structure

```text
IncubyteEventBooking/
├── backend/
│   ├── tests/
│   ├── authMiddleware.js
│   ├── database.js
│   ├── server.js
│   ├── package.json
│   └── package-lock.json
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── package-lock.json
│
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/nilamkumaribahula2001-spec/IncubyteEventBooking.git
cd IncubyteEventBooking
```

### 2. Start the Backend

```bash
cd backend
npm install
npm start
```

Backend runs at:

`http://localhost:5000`

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL shown by Vite in your browser.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login user |
| GET | /api/events | Get all events |
| GET | /api/events/search?q= | Search events |
| POST | /api/events | Create event (Admin) |
| PUT | /api/events/:id | Update event (Admin) |
| DELETE | /api/events/:id | Delete event (Admin) |
| POST | /api/events/:id/add-seats | Add seats (Admin) |
| POST | /api/bookings | Create booking |
| GET | /api/bookings/my | Get my bookings |
| DELETE | /api/bookings/:id | Cancel booking |

## Tests

The backend includes automated tests for authentication, registration, events, bookings, and cancellations.

Test files are available in `backend/tests/`.

Run tests from the backend directory:

```bash
npm test
```

**Local test result:** 5 test suites passed, 6 tests passed.

## Author

Nilam Kumari

GitHub: https://github.com/nilamkumaribahula2001-spec

LinkedIn: https://www.linkedin.com/in/nilam-kumari-b784aa256

