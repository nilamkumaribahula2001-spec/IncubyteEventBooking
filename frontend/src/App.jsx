
import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [user, setUser] = useState(
    JSON.parse(localStorage.getItem('user') || 'null')
  )

  const [showAuth, setShowAuth] = useState(false)
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [events, setEvents] = useState([])
  const [bookings, setBookings] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [showAdmin, setShowAdmin] = useState(false)
  const [message, setMessage] = useState('')

  const [newEvent, setNewEvent] = useState({
    name: '',
    venue: '',
    category: '',
    date_time: '',
    ticket_price: '',
    seats_available: ''
  })

  const [ticketCounts, setTicketCounts] = useState({})
  const [editingEvent, setEditingEvent] = useState(null)

  // Convert date to local datetime input format
  const toDateTimeLocal = (value) => {
    const date = new Date(value)
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
    return date.toISOString().slice(0, 16)
  }

  // Load Events
  const fetchEvents = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/events')
      const data = await response.json()

      if (response.ok) {
        setEvents(data)
      }
    } catch (error) {
      console.log('Events loading error:', error)
    }
  }

  // Load My Bookings
  const fetchBookings = async () => {
    if (!user) return

    try {
      const response = await fetch(
        'http://localhost:5000/api/bookings/my',
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      )

      const data = await response.json()

      if (response.ok) {
        setBookings(data)
      }
    } catch (error) {
      console.log('Bookings loading error:', error)
    }
  }

  useEffect(() => {
    fetchEvents()
  }, [])

  useEffect(() => {
    if (user) fetchBookings()
  }, [user])

  // Login / Register
  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      const endpoint = mode === 'login' ? 'login' : 'register'

      const body =
        mode === 'login'
          ? { email, password }
          : { name, email, password }

      const response = await fetch(
        `http://localhost:5000/api/auth/${endpoint}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(body)
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'Authentication failed')
        return
      }

      if (mode === 'login') {
        localStorage.setItem('token', data.token)
        localStorage.setItem('user', JSON.stringify(data.user))
        setUser(data.user)
        setShowAuth(false)
        setEmail('')
        setPassword('')
        alert('Login successful!')
      } else {
        alert('Registration successful! Please login.')
        setMode('login')
      }
    } catch (error) {
      alert('Cannot connect to server. Please try again.')
    }
  }

  // Open Authentication
  const openAuth = (selectedMode) => {
    setMode(selectedMode)
    setShowAuth(true)
    setMessage('')
  }

  // Logout
  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    setBookings([])
    setShowAdmin(false)
    setEditingEvent(null)
    alert('Logged out successfully!')
  }

  // Book Event
  const bookEvent = async (eventId) => {
    if (!user) {
      openAuth('login')
      return
    }

    const tickets = Number(ticketCounts[eventId] || 1)

    if (!Number.isInteger(tickets) || tickets < 1) {
      alert('Please enter valid ticket quantity')
      return
    }

    try {
      const response = await fetch(
        'http://localhost:5000/api/bookings',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            event_id: eventId,
            tickets
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'Booking failed')
        return
      }

      alert('Tickets booked successfully!')
      fetchEvents()
      fetchBookings()
    } catch (error) {
      alert('Booking failed. Please try again.')
    }
  }

  // Cancel Booking
  const cancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/bookings/${bookingId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'Cancellation failed')
        return
      }

      alert('Booking cancelled successfully!')
      fetchBookings()
      fetchEvents()
    } catch (error) {
      alert('Cancellation failed')
    }
  }

  // Add Event (Admin)
  const addEvent = async (e) => {
    e.preventDefault()

    if (
      !newEvent.name.trim() ||
      !newEvent.venue.trim() ||
      !newEvent.category ||
      !newEvent.date_time ||
      newEvent.ticket_price === '' ||
      newEvent.seats_available === ''
    ) {
      alert('All event fields are required')
      return
    }

    const price = Number(newEvent.ticket_price)
    const seats = Number(newEvent.seats_available)

    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(seats) ||
      seats < 1
    ) {
      alert('Enter a valid ticket price and available seats')
      return
    }

    try {
      const response = await fetch(
        'http://localhost:5000/api/events',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            event_code: `EVT${Date.now()}`,
            name: newEvent.name.trim(),
            venue: newEvent.venue.trim(),
            category: newEvent.category,
            date_time: new Date(newEvent.date_time).toISOString(),
            ticket_price: price,
            seats_available: seats
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'Failed to add event')
        return
      }

      alert('Event added successfully!')

      setNewEvent({
        name: '',
        venue: '',
        category: '',
        date_time: '',
        ticket_price: '',
        seats_available: ''
      })

      await fetchEvents()
      setShowAdmin(false)
    } catch (error) {
      alert('Server error. Please try again.')
    }
  }

  // Edit Event (Admin)
  const editEvent = async (e) => {
    e.preventDefault()

    const price = Number(editingEvent.ticket_price)
    const seats = Number(editingEvent.seats_available)

    if (
      !editingEvent.name.trim() ||
      !editingEvent.venue.trim() ||
      !editingEvent.category ||
      !editingEvent.date_time ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(seats) ||
      seats < 0
    ) {
      alert('Please enter valid event details')
      return
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/events/${editingEvent.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`
          },
          body: JSON.stringify({
            name: editingEvent.name.trim(),
            venue: editingEvent.venue.trim(),
            category: editingEvent.category,
            date_time: new Date(editingEvent.date_time).toISOString(),
            ticket_price: price,
            seats_available: seats
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'Event update failed')
        return
      }

      alert('Event updated successfully!')
      setEditingEvent(null)
      await fetchEvents()
    } catch (error) {
      alert('Server error. Please try again.')
    }
  }

  // Delete Event (Admin)
  const deleteEvent = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) {
      return
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/events/${eventId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token')}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        alert(data.message || 'Could not delete event')
        return
      }

      alert('Event deleted successfully!')
      await fetchEvents()
    } catch (error) {
      alert('Delete failed')
    }
  }

  // Search and Filter
  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.venue?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory =
      categoryFilter === 'All' ||
      event.category === categoryFilter

    return matchesSearch && matchesCategory
  })

  return (
    <div className="app">

      {/* Navbar */}
      <nav className="navbar">
        <h2>Eventify<span>.</span></h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#events">Events</a>
          <a href="#about">About</a>
        </div>

        <div>
          {user ? (
            <>
              <span>Hi, {user.name} </span>

              {user.role === 'admin' && (
                <button
                  className="login-btn"
                  onClick={() => setShowAdmin(!showAdmin)}
                >
                  Admin Dashboard
                </button>
              )}

              <button
                className="login-btn"
                onClick={() => {
                  fetchBookings()
                  document.getElementById('my-bookings')?.scrollIntoView()
                }}
              >
                My Bookings
              </button>

              <button className="login-btn" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                className="login-btn"
                onClick={() => openAuth('login')}
              >
                Login
              </button>

              <button
                className="signup-btn"
                onClick={() => openAuth('register')}
              >
                Sign Up
              </button>
            </>
          )}
        </div>
      </nav>

      {/* Admin Dashboard */}
      {showAdmin && user?.role === 'admin' && (
        <section className="events">
          <h2>Admin Dashboard</h2>

          <div className="event-card">
            <h3>Total Events: {events.length}</h3>
            <h3>Total Bookings: {bookings.length}</h3>

            <h3>
              Available Seats: {
                events.reduce(
                  (total, event) =>
                    total + Number(event.seats_available || 0),
                  0
                )
              }
            </h3>
          </div>

          <h3>Add a New Event</h3>

          <form onSubmit={addEvent} className="admin-form">
            <input
              type="text"
              placeholder="Event Name"
              value={newEvent.name}
              onChange={(e) =>
                setNewEvent({ ...newEvent, name: e.target.value })
              }
              required
            />

            <input
              type="text"
              placeholder="Venue"
              value={newEvent.venue}
              onChange={(e) =>
                setNewEvent({ ...newEvent, venue: e.target.value })
              }
              required
            />

            <select
              value={newEvent.category}
              onChange={(e) =>
                setNewEvent({ ...newEvent, category: e.target.value })
              }
              required
            >
              <option value="">Select Category</option>
              <option value="Technology">Technology</option>
              <option value="Music">Music</option>
              <option value="Workshop">Workshop</option>
              <option value="Festival">Festival</option>
            </select>

            <label>Event Date and Time</label>

            <input
              type="datetime-local"
              value={newEvent.date_time}
              onChange={(e) =>
                setNewEvent({ ...newEvent, date_time: e.target.value })
              }
              required
            />

            <input
              type="number"
              placeholder="Ticket Price (₹)"
              value={newEvent.ticket_price}
              onChange={(e) =>
                setNewEvent({
                  ...newEvent,
                  ticket_price: e.target.value
                })
              }
              min="0"
              required
            />

            <input
              type="number"
              placeholder="Available Seats"
              value={newEvent.seats_available}
              onChange={(e) =>
                setNewEvent({
                  ...newEvent,
                  seats_available: e.target.value
                })
              }
              min="1"
              required
            />

            <button type="submit" className="auth-submit">
              Add Event
            </button>
          </form>

          {/* Edit Event Form */}
          {editingEvent && (
            <>
              <h3>Edit Event</h3>

              <form onSubmit={editEvent} className="admin-form">
                <input
                  type="text"
                  placeholder="Event Name"
                  value={editingEvent.name}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      name: e.target.value
                    })
                  }
                  required
                />

                <input
                  type="text"
                  placeholder="Venue"
                  value={editingEvent.venue}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      venue: e.target.value
                    })
                  }
                  required
                />

                <select
                  value={editingEvent.category}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      category: e.target.value
                    })
                  }
                  required
                >
                  <option value="">Select Category</option>
                  <option value="Technology">Technology</option>
                  <option value="Music">Music</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Festival">Festival</option>
                </select>

                <label>Event Date and Time</label>

                <input
                  type="datetime-local"
                  value={editingEvent.date_time}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      date_time: e.target.value
                    })
                  }
                  required
                />

                <input
                  type="number"
                  placeholder="Ticket Price (₹)"
                  value={editingEvent.ticket_price}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      ticket_price: e.target.value
                    })
                  }
                  min="0"
                  required
                />

                <input
                  type="number"
                  placeholder="Available Seats"
                  value={editingEvent.seats_available}
                  onChange={(e) =>
                    setEditingEvent({
                      ...editingEvent,
                      seats_available: e.target.value
                    })
                  }
                  min="0"
                  required
                />

                <button type="submit" className="auth-submit">
                  Update Event
                </button>

                <button
                  type="button"
                  className="login-btn"
                  onClick={() => setEditingEvent(null)}
                >
                  Cancel
                </button>
              </form>
            </>
          )}

          {/* Manage Events */}
          <h3>Manage Events</h3>

          <div className="event-grid">
            {events.map((event) => (
              <div className="event-card" key={event.id}>
                <h3>{event.name}</h3>
                <p>📍 {event.venue}</p>
                <p>🎟️ ₹{event.ticket_price}</p>
                <p>Seats: {event.seats_available}</p>

<button
  className="login-btn"
  onClick={async () => {
    const seats = Number(
      window.prompt("How many seats do you want to add?")
    );

    if (!Number.isInteger(seats) || seats < 1) {
      alert("Please enter a valid seat quantity");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/events/${event.id}/add-seats`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`
          },
          body: JSON.stringify({ seats })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Could not add seats");
        return;
      }

      alert(data.message);
      window.location.reload();

    } catch (error) {
      alert("Server connection failed");
    }
  }}
>
  Add Seats
</button>

                <button
                  className="login-btn"
                  onClick={() =>
                    setEditingEvent({
                      ...event,
                      date_time: toDateTimeLocal(event.date_time)
                    })
                  }
                >
                  Edit Event
                </button>

                <button
                  className="login-btn"
                  onClick={() => deleteEvent(event.id)}
                >
                  Delete Event
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Hero Section */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p>YOUR NEXT EXPERIENCE STARTS HERE</p>

          <h1>
            Discover Events.
            <br />
            Create Memories.
          </h1>

          <p>
            Find exciting events around you and book your tickets easily.
            Your unforgettable experience awaits!
          </p>

          <a href="#events" className="signup-btn">
            Explore Events →
          </a>

          <h3>🎟️ Experience More</h3>
          <p>Music · Technology · Workshops · Festivals</p>
        </div>
      </section>

      {/* Events Section */}
      <section className="events" id="events">
        <p>WHAT'S HAPPENING</p>
        <h2>Upcoming Events</h2>
        <p>Discover something exciting and be part of it.</p>

        <input
          type="text"
          placeholder="Search events or venue..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <div className="filters">
          {['All', 'Technology', 'Music', 'Workshop', 'Festival'].map(
            (category) => (
              <button
                key={category}
                className="login-btn"
                onClick={() => setCategoryFilter(category)}
              >
                {category}
              </button>
            )
          )}
        </div>

        <div className="event-grid">
          {filteredEvents.length > 0 ? (
            filteredEvents.map((event) => (
              <div className="event-card" key={event.id}>
                <h3>{event.name}</h3>
                <p>📍 {event.venue}</p>
                <p>📅 {new Date(event.date_time).toLocaleString()}</p>
                <p>🎟️ Ticket Price: ₹{event.ticket_price}</p>
                <p>Seats Available: {event.seats_available}</p>

                <label>Tickets:</label>

                <input
                  type="number"
                  min="1"
                  max={event.seats_available}
                  value={ticketCounts[event.id] || 1}
                  onChange={(e) =>
                    setTicketCounts({
                      ...ticketCounts,
                      [event.id]: e.target.value
                    })
                  }
                />

                <button
                  className="signup-btn"
                  onClick={() => bookEvent(event.id)}
                  disabled={Number(event.seats_available) < 1}
                >
                  Book Tickets
                </button>
              </div>
            ))
          ) : (
            <p>No events found.</p>
          )}
        </div>
      </section>

      {/* My Bookings */}
      {user && (
        <section className="events" id="my-bookings">
          <p>YOUR TICKETS</p>
          <h2>My Bookings</h2>

          {bookings.length > 0 ? (
            bookings.map((booking) => (
              <div className="event-card" key={booking.id}>
                <h3>{booking.event_name}</h3>
                <p>📍 {booking.venue}</p>
                <p>🎟️ Tickets: {booking.tickets}</p>
                <p>Total: ₹{booking.total_price}</p>
                <p>Status: {booking.status}</p>

                {booking.status === 'confirmed' && (
                  <button
                    className="login-btn"
                    onClick={() => cancelBooking(booking.id)}
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            ))
          ) : (
            <p>No bookings yet.</p>
          )}
        </section>
      )}

      {/* About */}
      <section className="events" id="about">
        <h2>About Eventify</h2>
        <p>
          Eventify makes discovering events and booking tickets
          simple and convenient.
        </p>
      </section>

      {/* Footer */}
      <footer className="footer">
        <h2>Eventify.</h2>
        <p>Discover Events. Create Memories.</p>
        <p>© 2026 Eventify. All Rights Reserved.</p>
      </footer>

      {/* Login / Signup Modal */}
      {showAuth && (
        <div className="auth-overlay">
          <div className="auth-box">
            <button
              className="close-btn"
              onClick={() => setShowAuth(false)}
            >
              ×
            </button>

            <h2>
              {mode === 'login' ? 'Welcome Back!' : 'Create Account'}
            </h2>

            <form onSubmit={handleSubmit}>
              {mode === 'register' && (
                <input
                  type="text"
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              )}

              <input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button type="submit" className="auth-submit">
                {mode === 'login' ? 'Login' : 'Sign Up'}
              </button>
            </form>

            <p>
              {mode === 'login'
                ? "Don't have an account?"
                : 'Already have an account?'}

              <button
                className="text-btn"
                onClick={() =>
                  setMode(mode === 'login' ? 'register' : 'login')
                }
              >
                {mode === 'login' ? 'Sign Up' : 'Login'}
              </button>
            </p>
          </div>
        </div>
      )}

    </div>
  )
}

export default App
