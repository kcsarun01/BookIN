
import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  CalendarDays,
  Clock,
  ArrowLeft,
  MapPin,
  CheckCircle,
  XCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import "./Booking.css";

const API_URL = "http://localhost:5000/api";

function Booking() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [venue, setVenue] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [slotAvailability, setSlotAvailability] = useState({});
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  const getToday = () => {
    const today = new Date();
    return [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");
  };

  const parseDate = (dateString) => {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
  };

  const formatDate = (dateObject) => {
    return [
      dateObject.getFullYear(),
      String(dateObject.getMonth() + 1).padStart(2, "0"),
      String(dateObject.getDate()).padStart(2, "0"),
    ].join("-");
  };

  const getMonday = () => {
    const today = new Date();
    const day = today.getDay();
    today.setDate(today.getDate() - (day === 0 ? 6 : day - 1));
    today.setHours(0, 0, 0, 0);
    return today;
  };

  const [weekStart, setWeekStart] = useState(getMonday);

  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + index);
    return day;
  });

  const changeWeek = (direction) => {
    const newWeek = new Date(weekStart);
    newWeek.setDate(newWeek.getDate() + direction * 7);
    setWeekStart(newWeek);
  };

  const timeSlots = Array.from({ length: 15 }, (_, index) => {
    const minutes = 360 + index * 60;
    const endMinutes = minutes + 60;

    const toTime = (value) => {
      const hour = Math.floor(value / 60);
      const minute = value % 60;
      return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    };

    return {
      start: toTime(minutes),
      end: toTime(endMinutes),
    };
  });

  const formatTime = (time) => {
    const [hour, minute] = time.split(":").map(Number);
    const suffix = hour >= 12 ? "PM" : "AM";
    return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
  };

  // LOAD VENUE
  useEffect(() => {
    let cancelled = false;

    const fetchVenue = async () => {
      setFetching(true);
      setVenue(null);
      setMessage("");

      try {
        const response = await axios.get(`${API_URL}/venues/${id}`);

        console.log("VENUE API RESPONSE:", response.data);

        const venueData = response.data.venue || response.data;

        if (!venueData || !venueData._id) {
          throw new Error("Invalid venue response");
        }

        if (!cancelled) {
          setVenue(venueData);
          setActiveImage(0);
        }
      } catch (error) {
        console.error("VENUE FETCH ERROR:", error.response?.data || error);

        if (!cancelled) {
          setMessage(
            error.response?.data?.message ||
            error.message ||
            "Unable to load this venue."
          );
        }
      } finally {
        if (!cancelled) setFetching(false);
      }
    };

    fetchVenue();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // VENUE GALLERY
  const galleryImages = venue
    ? [...new Set([venue.image, ...(venue.images || [])].filter(Boolean))]
    : [];

  const getImageUrl = (image) => {
    if (!image) return "";
    return image.startsWith("http")
      ? image
      : `http://localhost:5000${image.startsWith("/") ? "" : "/"}${image}`;
  };

  const showPreviousImage = () => {
    setActiveImage((current) =>
      current === 0 ? galleryImages.length - 1 : current - 1
    );
  };

  const showNextImage = () => {
    setActiveImage((current) =>
      current === galleryImages.length - 1 ? 0 : current + 1
    );
  };

  // CHECK AVAILABILITY
  useEffect(() => {
    if (!date || !venue) {
      setSlotAvailability({});
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setMessage("Please log in to check availability.");
      return;
    }

    let cancelled = false;

    const checkAllSlots = async () => {
      setCheckingAvailability(true);
      setSlotAvailability({});

      try {
        const results = await Promise.all(
          timeSlots.map(async (slot) => {
            try {
              const response = await axios.get(
                `${API_URL}/appointments/availability`,
                {
                  params: {
                    venueId: id,
                    bookingDate: date,
                    startTime: slot.start,
                    endTime: slot.end,
                  },
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                }
              );

              return [slot.start, response.data.available];
            } catch (error) {
              return [slot.start, false];
            }
          })
        );

        if (!cancelled) {
          setSlotAvailability(Object.fromEntries(results));
        }
      } finally {
        if (!cancelled) setCheckingAvailability(false);
      }
    };

    checkAllSlots();

    return () => {
      cancelled = true;
    };
  }, [id, date, venue]);

  const handleDateSelect = (selectedDate) => {
    setDate(selectedDate);
    setStartTime("");
    setMessage("");
  };

  const handleTimeSelect = (selectedTime) => {
    setStartTime(selectedTime);
    setMessage("");
  };

  const selectedSlot = timeSlots.find(
    (slot) => slot.start === startTime
  );

  const endTime = selectedSlot?.end || "";
  const totalPrice = venue?.pricePerHour || 0;

  const selectedAvailability = startTime
    ? slotAvailability[startTime]
    : null;

  // SUBMIT BOOKING
  const handleBooking = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      alert("Please log in before booking.");
      navigate("/login");
      return;
    }

    if (!date || !startTime || !endTime) {
      setMessage("Please select a date and available time slot.");
      return;
    }

    if (selectedAvailability !== true) {
      setMessage("Please select an available time slot.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await axios.post(
        `${API_URL}/appointments`,
        {
          venueId: id,
          bookingDate: date,
          startTime,
          endTime,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(response.data.message);
      navigate("/my-bookings");
    } catch (error) {
      setMessage(
        error.response?.data?.message ||
        "Booking failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return <div className="booking-page">Loading venue details...</div>;
  }

  if (!venue) {
    return (
      <div className="booking-page">
        <p>{message || "Venue not found."}</p>
        <button onClick={() => navigate("/")}>
          Back to Venues
        </button>
      </div>
    );
  }

  return (
    <div className="booking-page">
      <button className="back-btn" onClick={() => navigate("/")}>
        <ArrowLeft size={18} />
        Back to Venues
      </button>

      <div className="booking-container">
        <div className="booking-header">
          <span>BOOK YOUR SPORTS VENUE</span>
          <h1>Reserve Your Playing Time</h1>
          <p>Select a date and an available one-hour slot.</p>
        </div>

        <div className="selected-service">
          <div className="booking-ground-image">
            {galleryImages.length > 0 ? (
              <>
                <img
                  src={getImageUrl(galleryImages[activeImage])}
                  alt={`${venue.name} photo ${activeImage + 1}`}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />

                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="booking-gallery-arrow previous"
                      onClick={showPreviousImage}
                      aria-label="Previous image"
                    >
                      <ChevronLeft />
                    </button>

                    <button
                      type="button"
                      className="booking-gallery-arrow next"
                      onClick={showNextImage}
                      aria-label="Next image"
                    >
                      <ChevronRight />
                    </button>

                    <span className="booking-gallery-counter">
                      {activeImage + 1} / {galleryImages.length}
                    </span>
                  </>
                )}
              </>
            ) : (
              <div className="booking-no-image">No venue photos available</div>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="booking-gallery-thumbnails">
              {galleryImages.map((image, index) => (
                <button
                  type="button"
                  key={image}
                  className={activeImage === index ? "active" : ""}
                  onClick={() => setActiveImage(index)}
                  aria-label={`View photo ${index + 1}`}
                >
                  <img src={getImageUrl(image)} alt={`${venue.name} ${index + 1}`} />
                </button>
              ))}
            </div>
          )}

          <div className="booking-ground-info">
            <h3>{venue.name}</h3>
            <p>{venue.sport}</p>
            <p>
              <MapPin size={16} />
              {venue.location}
            </p>
            <strong>
              Rs. {totalPrice.toLocaleString("en-IN")} / hour
            </strong>
          </div>
        </div>

        <form onSubmit={handleBooking}>
          <div className="calendar-section">
            <div className="calendar-heading">
              <div>
                <CalendarDays size={19} />
                <h3>Select Date</h3>
              </div>

              <div className="calendar-navigation">
                <button type="button" onClick={() => changeWeek(-1)} aria-label="Previous week">
                  <ChevronLeft size={20} />
                </button>
                <button type="button" onClick={() => changeWeek(1)} aria-label="Next week">
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            <p className="calendar-month">
              {weekStart.toLocaleDateString("en-GB", {
                month: "long",
                year: "numeric",
              })}
            </p>

            <div className="weekly-calendar">
              {weekDays.map((day) => {
                const dayString = formatDate(day);
                const isPast = dayString < getToday();
                const isSelected = date === dayString;

                return (
                  <button
                    key={dayString}
                    type="button"
                    className={`calendar-day ${isSelected ? "selected" : ""} ${isPast ? "disabled" : ""}`}
                    disabled={isPast}
                    onClick={() => handleDateSelect(dayString)}
                  >
                    <span>{day.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                    <strong>{day.getDate()}</strong>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="time-section">
            <div className="time-heading">
              <Clock size={19} />
              <h3>Available Time Slots</h3>
            </div>

            {!date ? (
              <p className="calendar-hint">Please select a date first.</p>
            ) : checkingAvailability ? (
              <p className="calendar-hint">Checking available time slots...</p>
            ) : (
              <div className="time-slots-grid">
                {timeSlots.map((slot) => {
                  const available = slotAvailability[slot.start];
                  const isSelected = startTime === slot.start;
                  const isUnavailable = available === false;

                  return (
                    <button
                      key={slot.start}
                      type="button"
                      className={`time-slot ${isSelected ? "selected" : ""} ${isUnavailable ? "unavailable" : ""}`}
                      disabled={available !== true}
                      onClick={() => handleTimeSelect(slot.start)}
                    >
                      {formatTime(slot.start)}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="slot-legend">
              <span><i className="legend-available"></i>Available</span>
              <span><i className="legend-unavailable"></i>Booked</span>
              <span><i className="legend-selected"></i>Selected</span>
            </div>
          </div>

          {startTime && (
            <div className="booking-summary">
              <h3>Booking Summary</h3>

              <div>
                <span>Date</span>
                <strong>
                  {parseDate(date).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </strong>
              </div>

              <div>
                <span>Time</span>
                <strong>{formatTime(startTime)} - {formatTime(endTime)}</strong>
              </div>

              <div>
                <span>Duration</span>
                <strong>1 hour</strong>
              </div>

              <div className="summary-total">
                <span>Total Price</span>
                <strong>Rs. {totalPrice.toLocaleString("en-IN")}</strong>
              </div>

              {selectedAvailability === true && (
                <p className="availability-message available">
                  <CheckCircle size={17} />
                  This time slot is available.
                </p>
              )}

              {selectedAvailability === false && (
                <p className="availability-message unavailable">
                  <XCircle size={17} />
                  This time slot is unavailable.
                </p>
              )}
            </div>
          )}

          {message && <p className="booking-error">{message}</p>}

          <button
            type="submit"
            className="confirm-booking-btn"
            disabled={
              loading ||
              checkingAvailability ||
              !date ||
              !startTime ||
              selectedAvailability !== true
            }
          >
            {loading ? "Booking..." : "Confirm Booking"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Booking;

