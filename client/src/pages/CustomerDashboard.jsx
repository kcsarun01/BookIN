
import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Search,
  MapPin,
  ArrowRight,
  Store,
  PlusCircle,
} from "lucide-react";

import "./CustomerDashboard.css";

function CustomerDashboard() {
  const [bookings, setBookings] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [venueLoading, setVenueLoading] = useState(true);
  const [error, setError] = useState("");

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        "http://localhost:5000/api/appointments/my",
        { headers: getHeaders() }
      );

      setBookings(response.data.bookings || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your bookings."
      );
    } finally {
      setLoading(false);
    }
  };
  
  const fetchMyVenues = async () => {
    try {
      setVenueLoading(true);

      const response = await axios.get(
        "http://localhost:5000/api/venues"
      );

      setVenues(response.data.venues || []);
    } catch (err) {
      console.error("Unable to load available venues:", err);
    } finally {
      setVenueLoading(false);
    }
  };


  const refreshDashboard = () => {
    fetchBookings();
    fetchMyVenues();
  };

  useEffect(() => {
    refreshDashboard();
  }, []);

  const upcomingBookings = bookings.filter((booking) =>
    ["pending", "confirmed"].includes(booking.status)
  );

  const completedBookings = bookings.filter(
    (booking) => booking.status === "completed"
  );

  const cancelledBookings = bookings.filter((booking) =>
    ["cancelled", "rejected"].includes(booking.status)
  );

  const getStatusIcon = (status) => {
    if (status === "confirmed" || status === "completed") {
      return <CheckCircle size={16} />;
    }

    if (status === "cancelled" || status === "rejected") {
      return <XCircle size={16} />;
    }

    return <Clock size={16} />;
  };

  return (
    <div className="customer-dashboard">

      {/* Dashboard Header */}
      <header className="customer-header">
        <div>
          <Link to="/" className="customer-logo">
            Book<span>IN</span>
          </Link>
          <p>Customer Dashboard</p>
        </div>

        <Link to="/" className="customer-home-btn">
          Back to Home
        </Link>
      </header>

      <main className="customer-content">

        {/* Welcome Section */}
        <section className="customer-welcome">
          <div>
            <p className="customer-eyebrow">
              CUSTOMER PANEL
            </p>

            <h1>
              Welcome, {user.name || "Customer"}!
            </h1>

            <p>
              Manage your sports bookings, explore venues,
              and keep track of your upcoming games.
            </p>
          </div>

          <div className="customer-header-actions">
            <button
              className="customer-refresh-btn"
              onClick={refreshDashboard}
              disabled={loading || venueLoading}
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <Link
              to="/"
              className="customer-explore-btn"
            >
              <Search size={17} />
              Explore Grounds
            </Link>
          </div>
        </section>

        {error && (
          <div className="customer-error">
            {error}
          </div>
        )}

        {/* Booking Summary */}
        <section className="customer-summary">

          <div className="customer-summary-card">
            <div className="customer-card-icon">
              <CalendarDays size={23} />
            </div>
            <div>
              <span>Total Bookings</span>
              <h2>{bookings.length}</h2>
            </div>
          </div>

          <div className="customer-summary-card">
            <div className="customer-card-icon">
              <Clock size={23} />
            </div>
            <div>
              <span>Upcoming Bookings</span>
              <h2>{upcomingBookings.length}</h2>
            </div>
          </div>

          <div className="customer-summary-card">
            <div className="customer-card-icon">
              <CheckCircle size={23} />
            </div>
            <div>
              <span>Completed</span>
              <h2>{completedBookings.length}</h2>
            </div>
          </div>

          <div className="customer-summary-card">
            <div className="customer-card-icon">
              <XCircle size={23} />
            </div>
            <div>
              <span>Cancelled / Rejected</span>
              <h2>{cancelledBookings.length}</h2>
            </div>
          </div>

        </section>

        {/* Register Your Venue */}
        <section className="customer-venue-section">
          <div className="customer-venue-heading">
            <div className="customer-venue-icon">
              <Store size={25} />
            </div>

            <div>
              <h2>Become a Venue Partner</h2>
              <p>
                Own a sports venue? Register your business
                on BookIN and start receiving bookings.
              </p>
            </div>
          </div>

          <Link
            to="/register-venue"
            className="customer-register-venue-btn"
          >
            <PlusCircle size={18} />
            Register Your Venue
          </Link>
        </section>

        {/* My Registered Venues */}
        <section className="customer-bookings-section">
          <div className="customer-section-heading">
            <div>
              <h2>My Registered Venues</h2>
              <p>
                Check the approval status of your venue applications.
              </p>
            </div>
          </div>

          {venueLoading ? (
            <div className="customer-message">
              Loading your venues...
            </div>
          ) : venues.length === 0 ? (
            <div className="customer-empty">
              <Store size={38} />
              <h3>No registered venues</h3>
              <p>
                You haven't registered a sports venue yet.
              </p>
              <Link to="/register-venue">
                Register Your Venue
              </Link>
            </div>
          ) : (
            <div className="customer-bookings-list">
              {venues.map((venue) => (
                <article
                  className="customer-booking-card"
                  key={venue._id}
                >
                  <div className="customer-booking-main">
                    <div className="customer-booking-icon">
                      <Store size={22} />
                    </div>

                    <div className="customer-booking-details">
                      <h3>{venue.name}</h3>
                      <p>
                        <MapPin size={14} />
                        {venue.location}
                      </p>
                      <p>{venue.address}</p>
                    </div>
                  </div>

                  <div
                    className={`customer-status ${
                      venue.approvalStatus || "pending"
                    }`}
                  >
                    {venue.approvalStatus === "approved" ? (
                      <CheckCircle size={16} />
                    ) : venue.approvalStatus === "rejected" ? (
                      <XCircle size={16} />
                    ) : (
                      <Clock size={16} />
                    )}

                    {venue.approvalStatus || "pending"}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Recent Bookings */}
        <section className="customer-bookings-section">

          <div className="customer-section-heading">
            <div>
              <h2>My Recent Bookings</h2>
              <p>
                Keep track of your sports ground reservations.
              </p>
            </div>

            <Link
              to="/my-bookings"
              className="customer-view-all"
            >
              View All
              <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <div className="customer-message">
              Loading your bookings...
            </div>
          ) : bookings.length === 0 ? (
            <div className="customer-empty">
              <CalendarDays size={42} />
              <h3>No bookings yet</h3>
              <p>
                You haven't booked any sports grounds.
                Explore available venues and book your first game!
              </p>
              <Link to="/">
                Explore Grounds
              </Link>
            </div>
          ) : (
            <div className="customer-bookings-list">
              {bookings.slice(0, 5).map((booking) => (
                <article
                  className="customer-booking-card"
                  key={booking._id}
                >
                  <div className="customer-booking-main">
                    <div className="customer-booking-icon">
                      <CalendarDays size={22} />
                    </div>

                    <div className="customer-booking-details">
                      <h3>
                        {booking.ground?.name || "Sports Ground"}
                      </h3>

                      <p>
                        <MapPin size={14} />
                        {booking.ground?.location ||
                          "Location unavailable"}
                      </p>

                      <p>
                        {booking.bookingDate} |{" "}
                        {booking.startTime} - {booking.endTime}
                      </p>

                      <strong>
                        Rs. {booking.totalPrice}
                      </strong>
                    </div>
                  </div>

                  <div
                    className={`customer-status ${
                      booking.status || "pending"
                    }`}
                  >
                    {getStatusIcon(booking.status)}
                    {booking.status || "pending"}
                  </div>
                </article>
              ))}
            </div>
          )}

        </section>

        {/* Explore Section */}
        <section className="customer-explore-section">
          <div>
            <h2>Ready for Your Next Game?</h2>
            <p>
              Discover sports grounds and find the perfect
              place to play.
            </p>
          </div>

          <Link to="/">
            Browse Available Grounds
            <ArrowRight size={17} />
          </Link>
        </section>

      </main>
    </div>
  );
}

export default CustomerDashboard;

