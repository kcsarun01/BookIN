
import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
  Store,
  MapPin,
  Phone,
  Mail,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Plus,
  X,
  CalendarDays,
} from "lucide-react";
import "./OwnerDashboard.css";

function OwnerDashboard() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    location: "",
    address: "",
    phone: "",
    email: "",
    image: "",
  });

  const fetchMyVenues = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      const response = await axios.get(
        "http://localhost:5000/api/venues/my",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setVenues(response.data.venues || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load your venues."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyVenues();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("token");

      const response = await axios.post(
        "http://localhost:5000/api/venues",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setSuccess(
        response.data.message ||
          "Venue registered successfully. Waiting for admin approval."
      );

      setFormData({
        name: "",
        description: "",
        location: "",
        address: "",
        phone: "",
        email: "",
        image: "",
      });

      setShowForm(false);

      await fetchMyVenues();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to register venue."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusIcon = (status) => {
    if (status === "approved") return <CheckCircle size={16} />;
    if (status === "rejected") return <XCircle size={16} />;
    return <Clock size={16} />;
  };

  return (
    <div className="owner-dashboard">
      <header className="owner-header">
        <div>
          <Link to="/" className="owner-logo">
            Book<span>IN</span>
          </Link>
          <p>Venue Owner Dashboard</p>
        </div>

        <div className="owner-header-actions">
          <Link to="/owner/bookings" className="owner-refresh-btn">
            <CalendarDays size={17} />
            Manage Bookings
          </Link>

          <Link to="/" className="owner-home-btn">
            Back to Home
          </Link>
        </div>
      </header>

      <main className="owner-content">
        <section className="owner-welcome">
          <div>
            <p className="owner-eyebrow">OWNER PANEL</p>
            <h1>My Venues</h1>
            <p>
              Manage your registered sports venues and monitor their
              approval status.
            </p>
          </div>

          <div className="owner-header-actions">
            <button
              className="owner-refresh-btn"
              onClick={fetchMyVenues}
              disabled={loading}
            >
              <RefreshCw size={17} />
              Refresh
            </button>

            <button
              className="owner-add-btn"
              onClick={() => {
                setShowForm(!showForm);
                setSuccess("");
                setError("");
              }}
            >
              {showForm ? <X size={17} /> : <Plus size={17} />}
              {showForm ? "Close Form" : "Register New Venue"}
            </button>
          </div>
        </section>

        {success && (
          <div className="owner-success">
            <CheckCircle size={18} />
            {success}
          </div>
        )}

        {showForm && (
          <section className="owner-form-section">
            <div className="owner-section-heading">
              <div>
                <h2>Register a New Venue</h2>
                <p>
                  Enter your sports venue details for administrator review.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="owner-venue-form">
              <div className="owner-form-grid">
                <div className="owner-form-group">
                  <label>Venue Name *</label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Kathmandu Sports Arena"
                    required
                  />
                </div>

                <div className="owner-form-group">
                  <label>Location / City *</label>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="e.g. Kathmandu"
                    required
                  />
                </div>

                <div className="owner-form-group owner-full-width">
                  <label>Full Address *</label>
                  <input
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="e.g. Thamel, Kathmandu, Nepal"
                    required
                  />
                </div>

                <div className="owner-form-group">
                  <label>Contact Phone *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="e.g. 9800000000"
                    required
                  />
                </div>

                <div className="owner-form-group">
                  <label>Contact Email</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="venue@example.com"
                  />
                </div>

                <div className="owner-form-group owner-full-width">
                  <label>Venue Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe your sports venue and facilities..."
                    rows="4"
                  />
                </div>

                <div className="owner-form-group owner-full-width">
                  <label>Venue Image URL</label>
                  <input
                    type="url"
                    name="image"
                    value={formData.image}
                    onChange={handleChange}
                    placeholder="https://example.com/venue-image.jpg"
                  />
                </div>
              </div>

              <p className="owner-form-note">
                Your venue will remain pending until an administrator
                reviews and approves it.
              </p>

              <div className="owner-form-actions">
                <button
                  type="button"
                  className="owner-cancel-btn"
                  onClick={() => setShowForm(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="owner-submit-btn"
                  disabled={submitting}
                >
                  {submitting ? "Registering..." : "Submit Venue"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="owner-summary">
          <div className="owner-summary-card">
            <span>Total Venues</span>
            <h2>{venues.length}</h2>
          </div>

          <div className="owner-summary-card">
            <span>Approved</span>
            <h2>
              {venues.filter((v) => v.approvalStatus === "approved").length}
            </h2>
          </div>

          <div className="owner-summary-card">
            <span>Pending</span>
            <h2>
              {venues.filter((v) => v.approvalStatus === "pending").length}
            </h2>
          </div>
        </section>

        <section className="owner-venues-section">
          <div className="owner-section-heading">
            <div>
              <h2>Your Registered Venues</h2>
              <p>All venues registered under your owner account.</p>
            </div>
          </div>

          {loading ? (
            <div className="owner-message">Loading your venues...</div>
          ) : error && venues.length === 0 ? (
            <div className="owner-error">{error}</div>
          ) : venues.length === 0 ? (
            <div className="owner-empty">
              <Store size={42} />
              <h3>No venues registered yet</h3>
              <p>
                Your registered venues will appear here once you add them.
              </p>
            </div>
          ) : (
            <>
              {error && <div className="owner-error">{error}</div>}

              <div className="owner-venues-grid">
                {venues.map((venue) => (
                  <article className="owner-venue-card" key={venue._id}>
                    {venue.image ? (
                      <img
                        src={venue.image}
                        alt={venue.name}
                        className="owner-venue-image"
                      />
                    ) : (
                      <div className="owner-venue-placeholder">
                        <Store size={38} />
                      </div>
                    )}

                    <div className="owner-venue-details">
                      <div className="owner-venue-title">
                        <h3>{venue.name}</h3>

                        <span
                          className={`owner-status ${
                            venue.approvalStatus || "pending"
                          }`}
                        >
                          {getStatusIcon(venue.approvalStatus)}
                          {venue.approvalStatus || "pending"}
                        </span>
                      </div>

                      <p className="owner-venue-description">
                        {venue.description || "No description provided."}
                      </p>

                      <div className="owner-venue-info">
                        <p>
                          <MapPin size={16} />
                          {venue.location || "Location unavailable"}
                        </p>

                        <p>
                          <Store size={16} />
                          {venue.address || "Address unavailable"}
                        </p>

                        <p>
                          <Phone size={16} />
                          {venue.phone || "No phone number"}
                        </p>

                        <p>
                          <Mail size={16} />
                          {venue.email || "No email provided"}
                        </p>
                      </div>

                      {venue.approvalStatus === "pending" && (
                        <p className="owner-status-note">
                          Your venue is waiting for administrator approval.
                        </p>
                      )}

                      {venue.approvalStatus === "rejected" && (
                        <p className="owner-status-note rejected-note">
                          This venue application was rejected. Please contact
                          the administrator for more information.
                        </p>
                      )}

                      {venue.approvalStatus === "suspended" && (
                        <p className="owner-status-note rejected-note">
                          This venue is currently suspended.
                        </p>
                      )}

                      {venue.approvalStatus === "approved" && (
                        <p className="owner-status-note approved-note">
                          Your venue is approved.
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

export default OwnerDashboard;
