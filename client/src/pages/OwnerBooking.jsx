
import { useEffect, useState, useCallback, useMemo } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  MapPin,
  Phone,
  Mail,
  RefreshCw,
  CheckCircle,
  XCircle,
  ClipboardCheck,
  ChevronLeft,
  ChevronRight,
  Users,
  Search,
  UserRound,
} from "lucide-react";
import "./OwnerBooking.css";

const API_URL = "http://localhost:5000/api";
const OPENING_HOUR = 6;
const CLOSING_HOUR = 21;
const TIME_ZONE = "Asia/Kathmandu";

const filters = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
];

const getNepalDateTime = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());

  const getPart = (type) =>
    parts.find((part) => part.type === type)?.value || "00";

  return {
    date: `${getPart("year")}-${getPart("month")}-${getPart("day")}`,
    time: `${getPart("hour")}:${getPart("minute")}`,
  };
};

const getLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const addDays = (dateString, days) => {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() + days);
  return getLocalDate(date);
};

const getMonday = (dateString) => {
  const date = new Date(`${dateString}T12:00:00`);
  const day = date.getDay();

  date.setDate(date.getDate() - (day === 0 ? 6 : day - 1));

  return getLocalDate(date);
};

const formatDate = (dateString) =>
  new Date(`${dateString}T12:00:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
  });

const formatBookingDate = (dateString) =>
  new Date(`${dateString}T12:00:00`).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const formatTime = (time) => {
  if (!time) return "";

  const [hour, minute] = time.split(":").map(Number);

  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${
    hour >= 12 ? "PM" : "AM"
  }`;
};

const getNextHour = (time) => {
  const [hour] = time.split(":").map(Number);
  return `${String(hour + 1).padStart(2, "0")}:00`;
};

const toMinutes = (time) => {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
};

const overlaps = (startA, endA, startB, endB) =>
  toMinutes(startA) < toMinutes(endB) &&
  toMinutes(endA) > toMinutes(startB);

function OwnerBookings() {
  const token = localStorage.getItem("token");

  const authConfig = useMemo(
    () => ({
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),
    [token]
  );

  const [bookings, setBookings] = useState([]);
  const [venues, setVenues] = useState([]);
  const [selectedVenueId, setSelectedVenueId] = useState("");
  const [closures, setClosures] = useState([]);

  const [loading, setLoading] = useState(true);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [activeFilter, setActiveFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const [manualBookingSlot, setManualBookingSlot] = useState(null);
  const [manualCustomerName, setManualCustomerName] = useState("");
  const [manualCustomerPhone, setManualCustomerPhone] = useState("");
  const [manualBookingLoading, setManualBookingLoading] = useState(false);

  const [selectedBooking, setSelectedBooking] = useState(null);

  const today = getNepalDateTime().date;

  const [weekStart, setWeekStart] = useState(() =>
    getMonday(getNepalDateTime().date)
  );

  const weekDates = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index)
  );

  const selectedVenue = venues.find(
    (venue) => String(venue._id) === String(selectedVenueId)
  );

  const counts = {
    all: bookings.length,
    pending: bookings.filter((b) => b.status === "pending").length,
    confirmed: bookings.filter((b) => b.status === "confirmed").length,
    completed: bookings.filter((b) => b.status === "completed").length,
    rejected: bookings.filter((b) => b.status === "rejected").length,
    cancelled: bookings.filter((b) => b.status === "cancelled").length,
  };

  // FETCH BOOKINGS
  const fetchBookings = useCallback(async () => {
    const response = await axios.get(
      `${API_URL}/appointments/owner`,
      authConfig
    );

    setBookings(response.data.bookings || []);
  }, [authConfig]);

  // FETCH OWNER VENUES DIRECTLY
  const fetchVenueData = useCallback(async () => {
    const response = await axios.get(
      `${API_URL}/venues/my`,
      authConfig
    );

    const approvedVenues = (response.data.venues || []).filter(
      (venue) =>
        venue.approvalStatus === "approved" &&
        !venue.isSuspended
    );

    setVenues(approvedVenues);

    setSelectedVenueId((previous) =>
      approvedVenues.some(
        (venue) => String(venue._id) === String(previous)
      )
        ? previous
        : approvedVenues[0]?._id || ""
    );
  }, [authConfig]);

  // REFRESH PAGE
  const refreshPage = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      await Promise.all([fetchBookings(), fetchVenueData()]);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load booking data."
      );
    } finally {
      setLoading(false);
    }
  }, [fetchBookings, fetchVenueData]);

  useEffect(() => {
    refreshPage();
  }, [refreshPage]);

  // FETCH VENUE CLOSURES
  const fetchClosures = useCallback(async () => {
    if (!selectedVenueId) {
      setClosures([]);
      return;
    }

    try {
      setCalendarLoading(true);

      const response = await axios.get(
        `${API_URL}/appointments/owner/closures/${selectedVenueId}`,
        authConfig
      );

      setClosures(response.data.closures || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load availability."
      );
    } finally {
      setCalendarLoading(false);
    }
  }, [selectedVenueId, authConfig]);

  useEffect(() => {
    fetchClosures();
  }, [fetchClosures]);

  // GET BOOKING VENUE ID
  const getBookingVenueId = (booking) =>
    typeof booking.venue === "object"
      ? booking.venue?._id
      : booking.venue;

  // GET CUSTOMER NAME
  const getCustomerName = (booking) => {
    const customer = booking?.customer;

    if (typeof customer === "object" && customer !== null) {
      return customer.name || booking?.customerName || "Customer";
    }

    return booking?.customerName || "Customer";
  };

  // GET CUSTOMER PHONE
  const getCustomerPhone = (booking) => {
    const customer = booking?.customer;

    if (typeof customer === "object" && customer !== null) {
      return (
        customer.phone ||
        customer.phoneNumber ||
        booking?.customerPhone ||
        ""
      );
    }

    return booking?.customerPhone || "";
  };

  // FIND BOOKING FOR AN EXACT CALENDAR SLOT
  const getSlotBooking = (date, startTime, status) => {
    const endTime = getNextHour(startTime);

    return bookings.find((booking) => {
      return (
        String(getBookingVenueId(booking)) === String(selectedVenueId) &&
        booking.bookingDate === date &&
        booking.status === status &&
        booking.startTime &&
        booking.endTime &&
        overlaps(
          startTime,
          endTime,
          booking.startTime,
          booking.endTime
        )
      );
    });
  };

  // BOOKING ACTIONS
  const performAction = async (bookingId, action, value = "") => {
    try {
      setActionLoading(bookingId);
      setError("");
      setMessage("");

      if (action === "status") {
        await axios.patch(
          `${API_URL}/appointments/owner/${bookingId}/status`,
          { status: value },
          authConfig
        );
      } else {
        await axios.patch(
          `${API_URL}/appointments/owner/${bookingId}/complete`,
          {},
          authConfig
        );
      }

      if (value === "confirmed") {
        setMessage("Booking confirmed successfully.");
      } else if (value === "rejected") {
        setMessage("Booking rejected successfully.");
      } else {
        setMessage("Booking marked as completed.");
      }

      await Promise.all([fetchBookings(), fetchClosures()]);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update booking."
      );
    } finally {
      setActionLoading("");
    }
  };

  // CANCEL A CONFIRMED BOOKING
  const cancelOwnerBooking = async (bookingId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    try {
      setActionLoading(bookingId);
      setError("");
      setMessage("");

      await axios.patch(
        `${API_URL}/appointments/owner/${bookingId}/cancel`,
        {},
        authConfig
      );

      setSelectedBooking(null);
      setMessage("Booking cancelled successfully.");

      await Promise.all([fetchBookings(), fetchClosures()]);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to cancel this booking."
      );
    } finally {
      setActionLoading("");
    }
  };

  // CHECK CALENDAR SLOT STATUS
  const getSlotStatus = (date, startTime) => {
    const endTime = getNextHour(startTime);

    const matchingBookings = bookings.filter((booking) => {
      const bookingVenueId = getBookingVenueId(booking);

      return (
        String(bookingVenueId) === String(selectedVenueId) &&
        booking.bookingDate === date &&
        ["pending", "confirmed", "completed"].includes(booking.status) &&
        booking.startTime &&
        booking.endTime &&
        overlaps(
          startTime,
          endTime,
          booking.startTime,
          booking.endTime
        )
      );
    });

    if (matchingBookings.some((b) => b.status === "confirmed")) {
      return "confirmed";
    }

    if (matchingBookings.some((b) => b.status === "pending")) {
      return "pending";
    }

    if (matchingBookings.some((b) => b.status === "completed")) {
      return "completed";
    }

    const closure = closures.find((item) => {
      if (item.closureDate !== date) return false;

      if (!item.startTime || !item.endTime) return true;

      return overlaps(
        startTime,
        endTime,
        item.startTime,
        item.endTime
      );
    });

    if (closure) return "unavailable";

    return "available";
  };

  // CHECK PAST SLOTS
  const isPastSlot = (date, startTime) => {
    const nepalNow = getNepalDateTime();

    return `${date}T${startTime}` <= `${nepalNow.date}T${nepalNow.time}`;
  };

  // BLOCK OR REOPEN SLOT
  const toggleSlot = async (date, startTime) => {
    const status = getSlotStatus(date, startTime);
    const endTime = getNextHour(startTime);

    const protectedStatuses = [
      "pending",
      "confirmed",
      "completed",
    ];

    if (
      protectedStatuses.includes(status) ||
      isPastSlot(date, startTime) ||
      !selectedVenueId
    ) {
      return;
    }

    const slotKey = `${date}-${startTime}`;

    try {
      setActionLoading(slotKey);
      setError("");
      setMessage("");

      if (status === "available") {
        await axios.post(
          `${API_URL}/appointments/owner/closures`,
          {
            venueId: selectedVenueId,
            closureDate: date,
            startTime,
            endTime,
            reason: "Unavailable by venue owner",
          },
          authConfig
        );

        setMessage("Time slot marked unavailable.");
      } else if (status === "unavailable") {
        const closure = closures.find((item) => {
          if (item.closureDate !== date) return false;

          if (!item.startTime || !item.endTime) return true;

          return (
            toMinutes(item.startTime) <= toMinutes(startTime) &&
            toMinutes(item.endTime) >= toMinutes(endTime)
          );
        });

        if (!closure) {
          throw new Error("Availability record not found.");
        }

        await axios.patch(
          `${API_URL}/appointments/owner/closures/${closure._id}/slot`,
          { startTime, endTime },
          authConfig
        );

        setMessage("Time slot is available again.");
      }

      await fetchClosures();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to update this slot."
      );
    } finally {
      setActionLoading("");
    }
  };

  // CREATE MANUAL OFFLINE BOOKING
  const createManualBooking = async (e) => {
    e.preventDefault();

    if (!manualCustomerName.trim() || !manualCustomerPhone.trim()) {
      setError("Please enter the customer's name and phone number.");
      return;
    }

    if (!manualBookingSlot || !selectedVenueId) return;

    try {
      setManualBookingLoading(true);
      setError("");
      setMessage("");

      await axios.post(
        `${API_URL}/appointments/owner/manual`,
        {
          venueId: selectedVenueId,
          bookingDate: manualBookingSlot.date,
          startTime: manualBookingSlot.startTime,
          endTime: getNextHour(manualBookingSlot.startTime),
          customerName: manualCustomerName.trim(),
          customerPhone: manualCustomerPhone.trim(),
        },
        authConfig
      );

      setManualBookingSlot(null);
      setManualCustomerName("");
      setManualCustomerPhone("");

      setMessage("Offline booking confirmed successfully.");

      await Promise.all([fetchBookings(), fetchClosures()]);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create manual booking."
      );
    } finally {
      setManualBookingLoading(false);
    }
  };

  // FILTER BOOKINGS
  const filteredBookings = bookings.filter((booking) => {
    const matchesFilter =
      activeFilter === "all" || booking.status === activeFilter;

    const search = searchTerm.toLowerCase();

    const bookingVenue =
      typeof booking.venue === "object" ? booking.venue : null;

    const matchesSearch =
      getCustomerName(booking).toLowerCase().includes(search) ||
      getCustomerPhone(booking).toLowerCase().includes(search) ||
      (bookingVenue?.name || "").toLowerCase().includes(search) ||
      (bookingVenue?.location || "").toLowerCase().includes(search);

    return matchesFilter && matchesSearch;
  });

  if (loading) {
    return (
      <main className="owner-bookings-page">
        <div className="owner-loading">
          <RefreshCw size={18} />
          Loading booking requests...
        </div>
      </main>
    );
  }

  return (
    <main className="owner-bookings-page">
      <div className="owner-bookings-content">
        <Link to="/my-venue" className="owner-back-link">
          <ArrowLeft size={16} />
          Back to My Venue
        </Link>

        <header className="owner-bookings-header">
          <div>
            <h1>Booking Requests</h1>
            <p>Manage customer requests and venue availability.</p>
          </div>

          <button
            className="owner-refresh-btn"
            onClick={refreshPage}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </header>

        {error && (
          <div className="owner-alert owner-alert-error">{error}</div>
        )}

        {message && (
          <div className="owner-alert owner-alert-success">{message}</div>
        )}

        <div className="owner-bookings-layout">
          <aside className="owner-requests-panel">
            <div className="owner-panel-heading">
              <h2>
                <Users size={18} />
                Requests
              </h2>
              <span>{counts.pending} pending</span>
            </div>

            <div className="owner-filter-dropdown">
              <label htmlFor="booking-status-filter">
                Filter bookings
              </label>

              <select
                id="booking-status-filter"
                value={activeFilter}
                onChange={(e) => setActiveFilter(e.target.value)}
              >
                {filters.map((filter) => (
                  <option key={filter.value} value={filter.value}>
                    {filter.label} ({counts[filter.value]})
                  </option>
                ))}
              </select>
            </div>

            <div className="owner-search-box">
              <Search size={15} />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search requests..."
              />
            </div>

            <div className="owner-request-list">
              {filteredBookings.length === 0 ? (
                <p className="owner-no-requests">
                  No booking requests found.
                </p>
              ) : (
                filteredBookings.map((booking) => {
                  const bookingVenue =
                    typeof booking.venue === "object"
                      ? booking.venue
                      : null;

                  return (
                    <article
                      className="owner-request-card"
                      key={booking._id}
                    >
                      <div className="owner-request-card-top">
                        <div className="owner-customer">
                          <div className="owner-customer-avatar">
                            <UserRound size={20} />
                          </div>

                          <strong>{getCustomerName(booking)}</strong>
                        </div>

                        <span className={`booking-status ${booking.status}`}>
                          {booking.status}
                        </span>
                      </div>

                      <div className="owner-request-details">
                        <p className="owner-request-ground">
                          {bookingVenue?.name || "Venue"}
                        </p>

                        <div className="owner-request-info">
                          <span>
                            <CalendarDays size={12} />
                            {formatBookingDate(booking.bookingDate)}
                          </span>

                          <span>
                            <Clock size={12} />
                            {formatTime(booking.startTime)} –{" "}
                            {formatTime(booking.endTime)}
                          </span>

                          {bookingVenue?.location && (
                            <span>
                              <MapPin size={12} />
                              {bookingVenue.location}
                            </span>
                          )}

                          {getCustomerPhone(booking) && (
                            <span>
                              <Phone size={12} />
                              {getCustomerPhone(booking)}
                            </span>
                          )}

                          {booking.customer?.email && (
                            <span>
                              <Mail size={12} />
                              {booking.customer.email}
                            </span>
                          )}
                        </div>

                        <div className="owner-request-bottom">
                          <strong>
                            Rs.{" "}
                            {Number(booking.totalPrice || 0).toLocaleString(
                              "en-IN"
                            )}
                          </strong>

                          {booking.status === "confirmed" && (
                            <button
                              className="owner-complete-btn"
                              disabled={!!actionLoading}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "Mark this booking as completed?"
                                  )
                                ) {
                                  performAction(booking._id, "complete");
                                }
                              }}
                            >
                              <ClipboardCheck size={12} />
                              Mark Completed
                            </button>
                          )}
                        </div>

                        {booking.status === "pending" && (
                          <div className="owner-request-actions">
                            <button
                              className="owner-confirm-btn"
                              disabled={!!actionLoading}
                              onClick={() =>
                                performAction(
                                  booking._id,
                                  "status",
                                  "confirmed"
                                )
                              }
                            >
                              <CheckCircle size={12} />
                              Confirm
                            </button>

                            <button
                              className="owner-reject-btn"
                              disabled={!!actionLoading}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    "Reject this booking request?"
                                  )
                                ) {
                                  performAction(
                                    booking._id,
                                    "status",
                                    "rejected"
                                  );
                                }
                              }}
                            >
                              <XCircle size={12} />
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </aside>

          <section className="owner-calendar-panel">
            <div className="owner-calendar-heading">
              <div className="owner-calendar-title">
                <div className="owner-calendar-icon">
                  <CalendarDays size={22} />
                </div>

                <div>
                  <h2>Weekly Availability</h2>
                  <p>
                    Review pending requests and manage venue availability.
                  </p>
                </div>
              </div>

              <select
                value={selectedVenueId}
                onChange={(e) => setSelectedVenueId(e.target.value)}
                disabled={!venues.length}
              >
                {venues.length === 0 && (
                  <option value="">No approved venues</option>
                )}

                {venues.map((venue) => (
                  <option key={venue._id} value={venue._id}>
                    {venue.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="owner-calendar-controls">
              <div className="owner-calendar-toolbar">
                <button
                  onClick={() => setWeekStart(addDays(weekStart, -7))}
                  aria-label="Previous week"
                >
                  <ChevronLeft size={18} />
                </button>

                <strong>
                  {formatDate(weekDates[0])} – {formatDate(weekDates[6])}
                </strong>

                <button
                  onClick={() => setWeekStart(addDays(weekStart, 7))}
                  aria-label="Next week"
                >
                  <ChevronRight size={18} />
                </button>

                <button
                  className="owner-today-btn"
                  onClick={() => setWeekStart(getMonday(today))}
                >
                  <CalendarDays size={13} />
                  Today
                </button>
              </div>

              <div className="owner-calendar-legend">
                <span>
                  <i className="available-dot" />
                  Available
                </span>

                <span>
                  <i className="pending-dot" />
                  Pending
                </span>

                <span>
                  <i className="booked-dot" />
                  Confirmed
                </span>

                <span>
                  <i className="completed-dot" />
                  Completed
                </span>

                <span>
                  <i className="unavailable-dot" />
                  Unavailable
                </span>

                <span>
                  <i className="past-dot" />
                  Past
                </span>
              </div>
            </div>

            {calendarLoading ? (
              <div className="owner-calendar-loading">
                Loading calendar...
              </div>
            ) : !selectedVenue ? (
              <div className="owner-calendar-empty">
                No approved venue available.
              </div>
            ) : (
              <div className="owner-calendar-scroll">
                <div className="owner-week-calendar">
                  <div className="calendar-time-heading">Time</div>

                  {weekDates.map((date) => (
                    <div
                      className={`calendar-day-heading ${
                        date === today ? "today" : ""
                      }`}
                      key={date}
                    >
                      {formatDate(date)}
                    </div>
                  ))}

                  {Array.from(
                    { length: CLOSING_HOUR - OPENING_HOUR },
                    (_, index) => {
                      const hour = OPENING_HOUR + index;

                      const startTime =
                        `${String(hour).padStart(2, "0")}:00`;

                      return (
                        <div className="calendar-row" key={startTime}>
                          <div className="calendar-time">
                            {formatTime(startTime)}
                          </div>

                          {weekDates.map((date) => {
                            const status = getSlotStatus(date, startTime);
                            const past = isPastSlot(date, startTime);

                            const slotKey = `${date}-${startTime}`;
                            const busy = actionLoading === slotKey;

                            const slotClass = [
                              "pending",
                              "confirmed",
                              "completed",
                            ].includes(status)
                              ? status
                              : past
                              ? "past"
                              : status;

                            const disabled =
                              status === "pending" ||
                              (past &&
                                !["confirmed", "completed"].includes(status)) ||
                              busy ||
                              !selectedVenueId;

                            let slotLabel = "Available";

                            if (status === "pending") {
                              slotLabel = "Pending";
                            } else if (status === "confirmed") {
                              slotLabel = "Confirmed";
                            } else if (status === "completed") {
                              slotLabel = "Completed";
                            } else if (past) {
                              slotLabel = "Past";
                            } else if (status === "unavailable") {
                              slotLabel = "Unavailable";
                            }

                            const calendarBooking =
                              status === "confirmed" ||
                              status === "completed"
                                ? getSlotBooking(date, startTime, status)
                                : null;

                            const customerName =
                              calendarBooking
                                ? getCustomerName(calendarBooking)
                                : "";

                            const customerPhone =
                              calendarBooking
                                ? getCustomerPhone(calendarBooking)
                                : "";

                            return (
                              <button
                                key={`${date}-${startTime}`}
                                className={`calendar-slot ${slotClass}`}
                                disabled={disabled}
                                title={
                                  calendarBooking
                                    ? `${customerName} | ${
                                        customerPhone || "Phone unavailable"
                                      } | ${formatTime(
                                        calendarBooking.startTime
                                      )} - ${formatTime(
                                        calendarBooking.endTime
                                      )}`
                                    : status === "pending"
                                    ? "Waiting for owner approval"
                                    : past
                                    ? "Past time slot"
                                    : status === "unavailable"
                                    ? "Click to reopen this slot"
                                    : status === "available"
                                    ? "Click to create a manual booking"
                                    : ""
                                }
                                onClick={() => {
                                  if (
                                    status === "confirmed" ||
                                    status === "completed"
                                  ) {
                                    if (calendarBooking) {
                                      setSelectedBooking(calendarBooking);
                                    }
                                    return;
                                  }

                                  if (status === "available") {
                                    setError("");
                                    setMessage("");
                                    setManualCustomerName("");
                                    setManualCustomerPhone("");

                                    setManualBookingSlot({
                                      date,
                                      startTime,
                                    });
                                    return;
                                  }

                                  if (status === "unavailable") {
                                    toggleSlot(date, startTime);
                                  }
                                }}
                              >
                                {busy ? (
                                  "..."
                                ) : calendarBooking ? (
                                  <div className="calendar-booking-info">
                                    <strong>{customerName}</strong>

                                    {customerPhone && (
                                      <span>
                                        <Phone size={10} />
                                        {customerPhone}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  slotLabel
                                )}
                              </button>
                            );
                          })}
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            )}

            <div className="owner-calendar-note">
              <span>i</span>
              Pending requests need your decision. Confirmed and completed
              bookings remain protected. Rejected and cancelled requests
              release their slots. Past slots cannot be changed.
            </div>
          </section>
        </div>
      </div>

      {/* MANUAL BOOKING POPUP */}
      {manualBookingSlot && (
        <div
          className="manual-booking-overlay"
          onClick={() => {
            if (!manualBookingLoading) {
              setManualBookingSlot(null);
            }
          }}
        >
          <div
            className="manual-booking-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="manual-booking-modal-header">
              <div>
                <h2>Manual Booking</h2>
                <p>Enter the customer's contact details.</p>
              </div>

              <button
                type="button"
                className="manual-booking-close"
                disabled={manualBookingLoading}
                onClick={() => setManualBookingSlot(null)}
              >
                ×
              </button>
            </div>

            <div className="manual-booking-slot-info">
              <CalendarDays size={17} />
              <div>
                <strong>
                  {formatBookingDate(manualBookingSlot.date)}
                </strong>

                <span>
                  {formatTime(manualBookingSlot.startTime)} –{" "}
                  {formatTime(getNextHour(manualBookingSlot.startTime))}
                </span>
              </div>
            </div>

            <form onSubmit={createManualBooking}>
              <div className="manual-booking-field">
                <label htmlFor="manual-customer-name">
                  Customer Name
                </label>

                <input
                  id="manual-customer-name"
                  type="text"
                  placeholder="Enter customer name"
                  value={manualCustomerName}
                  onChange={(e) =>
                    setManualCustomerName(e.target.value)
                  }
                  required
                  autoFocus
                />
              </div>

              <div className="manual-booking-field">
                <label htmlFor="manual-customer-phone">
                  Phone Number
                </label>

                <input
                  id="manual-customer-phone"
                  type="tel"
                  placeholder="Enter phone number"
                  value={manualCustomerPhone}
                  onChange={(e) =>
                    setManualCustomerPhone(e.target.value)
                  }
                  required
                />
              </div>

              <div className="manual-booking-modal-actions">
                <button
                  type="button"
                  className="manual-booking-cancel"
                  disabled={manualBookingLoading}
                  onClick={() => setManualBookingSlot(null)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="manual-booking-submit"
                  disabled={manualBookingLoading}
                >
                  {manualBookingLoading
                    ? "Confirming..."
                    : "Confirm Booking"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BOOKING DETAILS POPUP */}
      {selectedBooking && (
        <div
          className="booking-details-overlay"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            className="booking-details-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="booking-details-header">
              <div>
                <h2>Booking Details</h2>
                <p>Customer booking information</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                aria-label="Close booking details"
              >
                ×
              </button>
            </div>

            <div className="booking-details-content">
              <div>
                <UserRound size={18} />
                <span>
                  <small>Customer Name</small>
                  <strong>
                    {getCustomerName(selectedBooking)}
                  </strong>
                </span>
              </div>

              <div>
                <Phone size={18} />
                <span>
                  <small>Phone Number</small>
                  <strong>
                    {getCustomerPhone(selectedBooking) || "Not provided"}
                  </strong>
                </span>
              </div>

              <div>
                <MapPin size={18} />
                <span>
                  <small>Venue</small>
                  <strong>
                    {selectedBooking.venue?.name ||
                      selectedVenue?.name ||
                      "Venue"}
                  </strong>
                </span>
              </div>

              <div>
                <CalendarDays size={18} />
                <span>
                  <small>Booking Date</small>
                  <strong>
                    {formatBookingDate(selectedBooking.bookingDate)}
                  </strong>
                </span>
              </div>

              <div>
                <Clock size={18} />
                <span>
                  <small>Booking Time</small>
                  <strong>
                    {formatTime(selectedBooking.startTime)} –{" "}
                    {formatTime(selectedBooking.endTime)}
                  </strong>
                </span>
              </div>

              <div>
                <CheckCircle size={18} />
                <span>
                  <small>Status</small>
                  <strong>
                    {selectedBooking.status.charAt(0).toUpperCase() +
                      selectedBooking.status.slice(1)}
                  </strong>
                </span>
              </div>

              <div>
                <span>
                  <small>Total Price</small>
                  <strong>
                    Rs.{" "}
                    {Number(
                      selectedBooking.totalPrice || 0
                    ).toLocaleString("en-IN")}
                  </strong>
                </span>
              </div>
            </div>

            {selectedBooking.status === "confirmed" && (
              <button
                type="button"
                className="booking-details-cancel-btn"
                disabled={!!actionLoading}
                onClick={() => cancelOwnerBooking(selectedBooking._id)}
              >
                {actionLoading === selectedBooking._id
                  ? "Cancelling..."
                  : "Cancel Booking"}
              </button>
            )}

            <button
              type="button"
              className="booking-details-close-btn"
              onClick={() => setSelectedBooking(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default OwnerBookings;
