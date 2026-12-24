
import { useEffect, useState } from "react";
import axios from "axios";
import {
  LayoutDashboard,
  Users,
  Store,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Search,
  CalendarDays,
  Clock,
  CheckCircle,
} from "lucide-react";

import "./AdminDashboard.css";

function AdminDashboard() {
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [owners, setOwners] = useState([]);
  const [venues, setVenues] = useState([]);

  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [ownerLoading, setOwnerLoading] = useState(true);
  const [venueLoading, setVenueLoading] = useState(true);

  const [error, setError] = useState("");
  const [customerError, setCustomerError] = useState("");
  const [ownerError, setOwnerError] = useState("");
  const [venueError, setVenueError] = useState("");

  const [updating, setUpdating] = useState("");

  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  // ==========================================
  // FETCH BOOKINGS
  // ==========================================

  const fetchBookings = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5000/api/admin/appointments",
        { headers }
      );

      setBookings(response.data.bookings || []);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load bookings."
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // FETCH CUSTOMERS
  // ==========================================

  const fetchCustomers = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5000/api/admin/customers",
        { headers }
      );

      setCustomers(response.data.customers || []);
      setCustomerError("");
    } catch (err) {
      setCustomerError(
        err.response?.data?.message || "Unable to load customers."
      );
    } finally {
      setCustomerLoading(false);
    }
  };

  // ==========================================
  // FETCH VENUE OWNERS
  // ==========================================

  const fetchOwners = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5000/api/admin/owners",
        { headers }
      );

      setOwners(response.data.owners || []);
      setOwnerError("");
    } catch (err) {
      setOwnerError(
        err.response?.data?.message || "Unable to load venue owners."
      );
    } finally {
      setOwnerLoading(false);
    }
  };

  // ==========================================
  // FETCH VENUES
  // ==========================================

  const fetchVenues = async () => {
    try {
      const response = await axios.get(
        "http://localhost:5000/api/venues/admin/all",
        { headers }
      );

      setVenues(response.data.venues || []);
      setVenueError("");
    } catch (err) {
      setVenueError(
        err.response?.data?.message || "Unable to load venues."
      );
    } finally {
      setVenueLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    fetchCustomers();
    fetchOwners();
    fetchVenues();
  }, []);

  // ==========================================
  // VALIDATE VENUE REGISTRATION DETAILS
  // ==========================================

  const getVenueValidation = (venue) => {
    const missingFields = [];

    const requiredFields = [
      ["Venue name", venue.name],
      ["Sport", venue.sport],
      ["Location", venue.location],
      ["Full address", venue.address],
      ["Contact number", venue.phone],
      ["Business email", venue.email],
      ["Description", venue.description],
      ["Venue image", venue.image],
    ];

    requiredFields.forEach(([label, value]) => {
      if (typeof value !== "string" || !value.trim()) {
        missingFields.push(label);
      }
    });

    // Validate price.
    const price = Number(venue.pricePerHour);

    if (
      venue.pricePerHour === null ||
      venue.pricePerHour === undefined ||
      String(venue.pricePerHour).trim() === "" ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      missingFields.push("Valid hourly price");
    }

    // Validate facilities.
    const hasFacilities =
      Array.isArray(venue.facilities) &&
      venue.facilities.some(
        (facility) =>
          typeof facility === "string" &&
          facility.trim() !== ""
      );

    if (!hasFacilities) {
      missingFields.push("At least one facility");
    }

    // Validate email.
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      typeof venue.email !== "string" ||
      !emailPattern.test(venue.email.trim())
    ) {
      missingFields.push("Valid business email");
    }

    // Validate phone.
    const phoneDigits = String(venue.phone || "").replace(
      /\D/g,
      ""
    );

    if (
      phoneDigits.length < 7 ||
      phoneDigits.length > 15
    ) {
      missingFields.push("Valid contact number");
    }

    // Validate image URL.
    let validImage = false;

    try {
      const imageUrl = new URL(venue.image);

      validImage = ["http:", "https:"].includes(
        imageUrl.protocol
      );
    } catch {
      validImage = false;
    }

    if (!validImage) {
      missingFields.push("Valid venue image URL");
    }

    return {
      isComplete: missingFields.length === 0,
      missingFields,
    };
  };

  // ==========================================
  // APPROVE OR REJECT VENUE
  // ==========================================

  const updateVenueStatus = async (id, approvalStatus) => {
    const venue = venues.find((item) => item._id === id);

    if (!venue) {
      alert("Venue not found.");
      return;
    }

    // Prevent incomplete venue approval.
    if (approvalStatus === "approved") {
      const validation = getVenueValidation(venue);

      if (!validation.isComplete) {
        alert(
          "This venue cannot be approved yet.\n\nMissing or invalid details:\n" +
            validation.missingFields.join("\n")
        );
        return;
      }
    }

    const action =
      approvalStatus === "approved" ? "approve" : "reject";

    if (
      !window.confirm(
        `Are you sure you want to ${action} this venue?`
      )
    ) {
      return;
    }

    try {
      setUpdating(id);

      await axios.patch(
        `http://localhost:5000/api/venues/admin/${id}/status`,
        { approvalStatus },
        { headers }
      );

      await Promise.all([fetchVenues(), fetchOwners()]);

      alert(`Venue ${approvalStatus} successfully.`);
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to update venue."
      );
    } finally {
      setUpdating("");
    }
  };

  // ==========================================
  // SUSPEND OR REACTIVATE VENUE
  // ==========================================

  const updateVenueSuspension = async (id, isSuspended) => {
    const action = isSuspended ? "suspend" : "reactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} this venue?`
      )
    ) {
      return;
    }

    try {
      setUpdating(id);

      await axios.patch(
        `http://localhost:5000/api/venues/admin/${id}/suspension`,
        { isSuspended },
        { headers }
      );

      await fetchVenues();

      alert(
        isSuspended
          ? "Venue suspended successfully."
          : "Venue reactivated successfully."
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to update venue suspension."
      );
    } finally {
      setUpdating("");
    }
  };

  // ==========================================
  // SUSPEND OR REACTIVATE USER
  // ==========================================

  const updateUserAccount = async (id, accountStatus) => {
    const action =
      accountStatus === "suspended" ? "suspend" : "reactivate";

    if (
      !window.confirm(
        `Are you sure you want to ${action} this user account?`
      )
    ) {
      return;
    }

    try {
      setUpdating(id);

      await axios.patch(
        `http://localhost:5000/api/admin/users/${id}/status`,
        { accountStatus },
        { headers }
      );

      await Promise.all([fetchCustomers(), fetchOwners()]);

      alert(`User account ${action}d successfully.`);
    } catch (err) {
      alert(
        err.response?.data?.message ||
          "Unable to update user account."
      );
    } finally {
      setUpdating("");
    }
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  // ==========================================
  // NAVIGATION
  // ==========================================

  const changeTab = (tab) => {
    setActiveTab(tab);
    setSearch("");
    setMenuOpen(false);
  };

  const formatDate = (date) => {
    if (!date) return "—";
    return new Date(date).toLocaleDateString("en-GB");
  };

  // ==========================================
  // COMBINED USER LIST
  // ==========================================

  const allUsers = [
    ...customers.map((user) => ({
      ...user,
      role: "Customer",
      userType: "customer",
    })),
    ...owners.map((owner) => ({
      ...owner,
      role: "Venue Owner",
      userType: "owner",
    })),
  ];

  const filteredUsers = allUsers.filter((user) => {
    const value = search.toLowerCase();

    return (
      user.name?.toLowerCase().includes(value) ||
      user.email?.toLowerCase().includes(value) ||
      user.role.toLowerCase().includes(value)
    );
  });

  // ==========================================
  // REGISTERED VENUES
  // ==========================================

  const registeredVenues = venues.filter(
    (venue) => venue.approvalStatus === "approved"
  );

  const filteredVenues = registeredVenues.filter((venue) => {
    const value = search.toLowerCase();

    return (
      venue.name?.toLowerCase().includes(value) ||
      venue.location?.toLowerCase().includes(value) ||
      venue.owner?.name?.toLowerCase().includes(value)
    );
  });

  // ==========================================
  // PENDING VENUE REQUESTS
  // ==========================================

  const venueRequests = venues.filter(
    (venue) =>
      !venue.approvalStatus ||
      venue.approvalStatus === "pending"
  );

  const filteredRequests = venueRequests.filter((venue) => {
    const value = search.toLowerCase();

    return (
      venue.name?.toLowerCase().includes(value) ||
      venue.location?.toLowerCase().includes(value) ||
      venue.owner?.name?.toLowerCase().includes(value)
    );
  });

  // ==========================================
  // DASHBOARD STATISTICS
  // ==========================================

  const stats = [
    {
      label: "Total Users",
      value: allUsers.length,
      icon: Users,
    },
    {
      label: "Registered Venues",
      value: registeredVenues.length,
      icon: Store,
    },
    {
      label: "Total Bookings",
      value: bookings.length,
      icon: CalendarDays,
    },
    {
      label: "Venue Requests",
      value: venueRequests.length,
      icon: Clock,
    },
  ];

  // ==========================================
  // BOOKING STATUS STATISTICS
  // ==========================================

  const pendingBookings = bookings.filter(
    (booking) => booking.status === "pending"
  ).length;

  const confirmedBookings = bookings.filter(
    (booking) => booking.status === "confirmed"
  ).length;

  const completedBookings = bookings.filter(
    (booking) => booking.status === "completed"
  ).length;

  const cancelledBookings = bookings.filter(
  (booking) => booking.status === "cancelled"
).length;

const rejectedBookings = bookings.filter(
  (booking) => booking.status === "rejected"
).length;

  const bookingStatusStats = [
    {
      label: "Pending Bookings",
      value: pendingBookings,
      className: "pending-card",
    },
    {
      label: "Confirmed Bookings",
      value: confirmedBookings,
      className: "confirmed-card",
    },
    {
      label: "Completed Bookings",
      value: completedBookings,
      className: "completed-card",
    },
    {
      label: "Cancelled Bookings",
      value: cancelledBookings,
      className: "cancelled-card",
    },
    {
      label: "Rejected Bookings",
      value: rejectedBookings,
      className: "rejected-card",
    },
  ];

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="admin-layout">
      {/* SIDEBAR */}
      <aside
        className={`admin-sidebar ${menuOpen ? "open" : ""}`}
      >
        <div className="admin-brand">
          <span>Book</span>IN

          <button
            className="mobile-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <p className="sidebar-label">ADMIN MENU</p>

        <button
          className={`sidebar-link ${
            activeTab === "overview" ? "active" : ""
          }`}
          onClick={() => changeTab("overview")}
        >
          <LayoutDashboard size={19} />
          Dashboard
        </button>

        <button
          className={`sidebar-link ${
            activeTab === "venues" ? "active" : ""
          }`}
          onClick={() => changeTab("venues")}
        >
          <Store size={19} />
          Registered Venues
        </button>

        <button
          className={`sidebar-link ${
            activeTab === "users" ? "active" : ""
          }`}
          onClick={() => changeTab("users")}
        >
          <Users size={19} />
          Users
        </button>

        <button
          className={`sidebar-link ${
            activeTab === "requests" ? "active" : ""
          }`}
          onClick={() => changeTab("requests")}
        >
          <ShieldCheck size={19} />
          Venue Requests
        </button>

        <div className="sidebar-bottom">
          <button className="sidebar-logout" onClick={logout}>
            <LogOut size={18} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* MOBILE OVERLAY */}
      {menuOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* MAIN CONTENT */}
      <main className="admin-main">
        <button
          className="mobile-menu"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
        >
          <Menu size={23} />
        </button>

        {/* DASHBOARD */}
        {activeTab === "overview" && (
          <section className="admin-content">
            <div className="admin-welcome">
              <h2>Welcome back, Admin</h2>
              <p>Here's what's happening with your platform.</p>
            </div>

            <div className="admin-stats">
              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    className="admin-stat-card"
                    key={stat.label}
                  >
                    <div className="stat-icon purple">
                      <Icon size={21} />
                    </div>
                    <p>{stat.label}</p>
                    <h2>{stat.value}</h2>
                  </div>
                );
              })}
            </div>

            <div className="booking-status-section">
              <div className="booking-status-heading">
                <h2>Booking Overview</h2>
                <p>Summary of all booking statuses.</p>
              </div>

              <div className="booking-status-summary">
                {bookingStatusStats.map((stat) => (
                  <div
                    className={`booking-status-card ${stat.className}`}
                    key={stat.label}
                  >
                    <span>{stat.label}</span>
                    <h2>{loading ? "—" : stat.value}</h2>
                  </div>
                ))}
              </div>
            </div>

            <section className="admin-panel">
              <div className="panel-heading">
                <div>
                  <h2>Recent Bookings</h2>
                  <p>Latest bookings across BookIN.</p>
                </div>
              </div>

              <BookingTable
                bookings={bookings.slice(0, 5)}
                loading={loading}
                error={error}
                formatDate={formatDate}
              />
            </section>
          </section>
        )}

        {/* REGISTERED VENUES */}
        {activeTab === "venues" && (
          <section className="admin-content">
            <div className="admin-panel">
              <div className="panel-heading">
                <div>
                  <h2>Registered Venues</h2>
                  <p>
                    View and manage approved venues on BookIN.
                  </p>
                </div>

                <span className="result-count">
                  {registeredVenues.length} venues
                </span>
              </div>

              <div className="admin-search">
                <Search size={18} />
                <input
                  placeholder="Search venues..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {venueLoading ? (
                <p className="table-message">Loading venues...</p>
              ) : venueError ? (
                <p className="table-error">{venueError}</p>
              ) : filteredVenues.length === 0 ? (
                <p className="table-message">
                  No registered venues found.
                </p>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Venue</th>
                        <th>Owner</th>
                        <th>Location</th>
                        <th>Phone</th>
                        <th>Approval</th>
                        <th>Suspension</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredVenues.map((venue) => (
                        <tr key={venue._id}>
                          <td>
                            <strong>{venue.name}</strong>
                            <span className="table-subtext">
                              {venue.email || "—"}
                            </span>
                          </td>

                          <td>{venue.owner?.name || "Unknown"}</td>
                          <td>{venue.location || "—"}</td>
                          <td>{venue.phone || "—"}</td>

                          <td>
                            <span className="admin-status approved">
                              Approved
                            </span>
                          </td>

                          <td>
                            {venue.isSuspended ? (
                              <span className="admin-status suspended">
                                Suspended
                              </span>
                            ) : (
                              <span className="admin-status active">
                                Active
                              </span>
                            )}
                          </td>

                          <td>
                            <button
                              className={`owner-action-btn ${
                                venue.isSuspended
                                  ? "reactivate"
                                  : "suspend"
                              }`}
                              disabled={updating === venue._id}
                              onClick={() =>
                                updateVenueSuspension(
                                  venue._id,
                                  !venue.isSuspended
                                )
                              }
                            >
                              {updating === venue._id
                                ? "Updating..."
                                : venue.isSuspended
                                  ? "Reactivate"
                                  : "Suspend"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* USERS */}
        {activeTab === "users" && (
          <section className="admin-content">
            <div className="admin-panel">
              <div className="panel-heading">
                <div>
                  <h2>All Users</h2>
                  <p>
                    View and manage customers and venue owners.
                  </p>
                </div>

                <span className="result-count">
                  {allUsers.length} users
                </span>
              </div>

              <div className="admin-search">
                <Search size={18} />
                <input
                  placeholder="Search users by name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {customerLoading || ownerLoading ? (
                <p className="table-message">Loading users...</p>
              ) : customerError || ownerError ? (
                <p className="table-error">
                  {customerError || ownerError}
                </p>
              ) : filteredUsers.length === 0 ? (
                <p className="table-message">No users found.</p>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email Address</th>
                        <th>Account Type</th>
                        <th>Joined Date</th>
                        <th>Account Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredUsers.map((user) => {
                        const isSuspended =
                          user.accountStatus === "suspended";

                        return (
                          <tr
                            key={`${user.userType}-${user._id}`}
                          >
                            <td>
                              <strong>{user.name}</strong>
                            </td>

                            <td>{user.email}</td>
                            <td>{user.role}</td>
                            <td>{formatDate(user.createdAt)}</td>

                            <td>
                              <span
                                className={`admin-status ${
                                  isSuspended
                                    ? "suspended"
                                    : "active"
                                }`}
                              >
                                {isSuspended
                                  ? "Suspended"
                                  : "Active"}
                              </span>
                            </td>

                            <td>
                              <button
                                className={`owner-action-btn ${
                                  isSuspended
                                    ? "reactivate"
                                    : "suspend"
                                }`}
                                disabled={updating === user._id}
                                onClick={() =>
                                  updateUserAccount(
                                    user._id,
                                    isSuspended
                                      ? "active"
                                      : "suspended"
                                  )
                                }
                              >
                                {updating === user._id
                                  ? "Updating..."
                                  : isSuspended
                                    ? "Reactivate"
                                    : "Suspend"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* VENUE REQUESTS */}
        {activeTab === "requests" && (
          <section className="admin-content">
            <div className="admin-panel">
              <div className="panel-heading">
                <div>
                  <h2>Venue Requests</h2>
                  <p>
                    Review and approve new venue applications.
                  </p>
                </div>

                <span className="result-count">
                  {venueRequests.length} pending requests
                </span>
              </div>

              <div className="admin-search">
                <Search size={18} />
                <input
                  placeholder="Search venue requests..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {venueLoading ? (
                <p className="table-message">
                  Loading venue requests...
                </p>
              ) : venueError ? (
                <p className="table-error">{venueError}</p>
              ) : filteredRequests.length === 0 ? (
                <p className="table-message">
                  No pending venue requests.
                </p>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Venue</th>
                        <th>Owner</th>
                        <th>Location</th>
                        <th>Sport</th>
                        <th>Price / Hour</th>
                        <th>Registration Details</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredRequests.map((venue) => {
                        const validation =
                          getVenueValidation(venue);

                        return (
                          <tr key={venue._id}>
                            <td>
                              <strong>
                                {venue.name || "Missing name"}
                              </strong>
                              <span className="table-subtext">
                                {venue.email || "Missing email"}
                              </span>
                            </td>

                            <td>
                              {venue.owner?.name || "Unknown"}
                            </td>

                            <td>
                              {venue.location || "Missing location"}
                            </td>

                            <td>
                              {venue.sport || "Missing sport"}
                            </td>

                            <td>
                              {Number(venue.pricePerHour) > 0
                                ? `Rs. ${Number(
                                    venue.pricePerHour
                                  ).toLocaleString("en-IN")}`
                                : "Missing price"}
                            </td>

                            <td>
                              {validation.isComplete ? (
                                <span className="admin-status approved">
                                  Complete
                                </span>
                              ) : (
                                <>
                                  <span className="admin-status suspended">
                                    Incomplete
                                  </span>

                                  <span className="table-subtext">
                                    {validation.missingFields.join(
                                      ", "
                                    )}
                                  </span>
                                </>
                              )}
                            </td>

                            <td>
                              <div className="owner-actions">
                                <button
                                  className="owner-action-btn approve"
                                  disabled={
                                    updating === venue._id ||
                                    !validation.isComplete
                                  }
                                  title={
                                    validation.isComplete
                                      ? "Approve venue"
                                      : "Complete all required details before approval"
                                  }
                                  onClick={() =>
                                    updateVenueStatus(
                                      venue._id,
                                      "approved"
                                    )
                                  }
                                >
                                  <CheckCircle size={15} />
                                  Approve
                                </button>

                                <button
                                  className="owner-action-btn reject"
                                  disabled={updating === venue._id}
                                  onClick={() =>
                                    updateVenueStatus(
                                      venue._id,
                                      "rejected"
                                    )
                                  }
                                >
                                  Reject
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

// ==========================================
// BOOKING TABLE - ADMIN VIEW ONLY
// ==========================================

function BookingTable({ bookings, loading, error, formatDate }) {
  if (loading) {
    return <p className="table-message">Loading bookings...</p>;
  }

  if (error) {
    return <p className="table-error">{error}</p>;
  }

  if (!bookings.length) {
    return <p className="table-message">No bookings found.</p>;
  }

  return (
    <div className="admin-table-wrapper">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Venue</th>
            <th>Customer</th>
            <th>Date & Time</th>
            <th>Amount</th>
            <th>Status</th>
          </tr>
        </thead>

        <tbody>
          {bookings.map((item) => (
            <tr key={item._id}>
              <td>
                <strong>
                  {item.venue?.name || "Venue unavailable"}
                </strong>
                <span className="table-subtext">
                  {item.venue?.sport || "—"}
                </span>
              </td>

              <td>
  <strong>
    {item.bookingType === "manual"
      ? item.customerName || "Manual customer"
      : item.customer?.name || "Unknown customer"}
  </strong>

  <span className="table-subtext">
    {item.bookingType === "manual"
      ? "Manual Booking"
      : item.customer?.email || "—"}
  </span>
</td>

              <td>
                <strong>{formatDate(item.bookingDate)}</strong>
                <span className="table-subtext">
                  {item.startTime} – {item.endTime}
                </span>
              </td>

              <td>
                <strong>
                  Rs.{" "}
                  {Number(item.totalPrice || 0).toLocaleString(
                    "en-IN"
                  )}
                </strong>
              </td>

              <td>
                <span className={`admin-status ${item.status}`}>
                  {item.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminDashboard;
