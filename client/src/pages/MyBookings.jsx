
import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  CalendarDays,
  Clock,
  MapPin,
  ClipboardList,
  IndianRupee,
} from "lucide-react";
import "./MyBookings.css";

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  // Fetch the logged-in user's bookings
  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await axios.get(
          "http://localhost:5000/api/appointments/my",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setBookings(
          Array.isArray(response.data)
            ? response.data
            : response.data.bookings || []
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load your bookings."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, []);

  // Cancel a booking
  const handleCancel = async (bookingId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this ground booking?"
    );

    if (!confirmed) return;

    try {
      setCancellingId(bookingId);
      const token = localStorage.getItem("token");

      await axios.patch(
        `http://localhost:5000/api/appointments/${bookingId}/cancel`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Update the booking status on the page
      setBookings((previousBookings) =>
        previousBookings.map((booking) =>
          booking._id === bookingId
            ? { ...booking, status: "cancelled" }
            : booking
        )
      );

      alert("Ground booking cancelled successfully.");
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to cancel booking."
      );
    } finally {
      setCancellingId(null);
    }
  };

  const formatDate = (date) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString(
      "en-GB",
      {
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  };

  if (loading) {
    return (
      <div className="my-bookings-page">
        <p className="booking-message">Loading your bookings...</p>
      </div>
    );
  }

  return (
    <div className="my-bookings-page">
      <div className="my-bookings-header">
        <span>YOUR BOOKINGS</span>
        <h1>My Ground Bookings</h1>
        <p>Manage and track your sports ground reservations.</p>
      </div>

      {error && (
        <p className="booking-error">{error}</p>
      )}

      {!error && bookings.length === 0 && (
        <div className="empty-bookings">
          <ClipboardList size={45} />
          <h2>No bookings yet</h2>
          <p>Your sports ground bookings will appear here.</p>
        </div>
      )}

      <div className="my-bookings-list">
        {bookings.map((booking) => (
          <div className="my-booking-card" key={booking._id}>
            <div className="my-booking-info">
              <h2>
                {booking.ground?.name || "Sports Ground"}
              </h2>

              <p>{booking.ground?.sport || "Sports"}</p>

              <p>
                <MapPin size={17} />
                {booking.ground?.location || "Location unavailable"}
              </p>

              <p>
                <CalendarDays size={17} />
                {formatDate(booking.bookingDate)}
              </p>

              <p>
                <Clock size={17} />
                {booking.startTime} - {booking.endTime}
              </p>

              <p>
                <IndianRupee size={17} />
                Total: Rs. {Number(booking.totalPrice || 0).toLocaleString("en-IN")}
              </p>
            </div>

            <div className="booking-actions">
              <span
                className={`booking-status ${booking.status}`}
              >
                {booking.status}
              </span>

              {["pending", "confirmed"].includes(booking.status) && (
                  <button
                    type="button"
                    className="cancel-booking-btn"
                    onClick={() => handleCancel(booking._id)}
                    disabled={cancellingId === booking._id}
                  >
                    {cancellingId === booking._id
                      ? "Cancelling..."
                      : "Cancel Booking"}
                  </button>
                )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default MyBookings;
