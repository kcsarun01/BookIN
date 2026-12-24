
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import {
  Store,
  MapPin,
  Phone,
  Mail,
  Clock,
  AlertCircle
} from "lucide-react";

import "./MyVenue.css";

function MyVenue() {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMyVenues = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await axios.get(
          "http://localhost:5000/api/venues/my",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setVenues(response.data.venues || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load your venue."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMyVenues();
  }, []);

  if (loading) {
    return (
      <div className="my-venue-page">
        Loading your venue...
      </div>
    );
  }

  if (error) {
    return (
      <div className="my-venue-page">
        <p className="my-venue-error">{error}</p>
      </div>
    );
  }

  return (
    <main className="my-venue-page">
      <div className="my-venue-container">

        <div className="my-venue-heading">
          <div>
            <span className="my-venue-eyebrow">
              VENUE MANAGEMENT
            </span>
            <h1>My Venue</h1>
            <p>Manage your registered sports venues.</p>
          </div>

          <Store size={34} />
        </div>

        {venues.length === 0 ? (
          <div className="my-venue-empty">
            <Store size={42} />
            <h2>No venue registered yet</h2>
            <p>Register your sports venue to get started.</p>

            <Link to="/register-venue">
              Register Your Venue
            </Link>
          </div>
        ) : (
          <div className="my-venue-list">

            {venues.map((venue) => (
              <article
                className="my-venue-card"
                key={venue._id}
              >

                {venue.image ? (
                  <img
                    src={venue.image}
                    alt={venue.name}
                    className="my-venue-image"
                  />
                ) : (
                  <div className="my-venue-image-placeholder">
                    <Store size={48} />
                    <span>Venue Image</span>
                  </div>
                )}

                <div className="my-venue-card-content">

                  <div className="my-venue-card-heading">
                    <h2>{venue.name}</h2>

                    <span
                      className={`venue-status status-${venue.approvalStatus}`}
                    >
                      {venue.approvalStatus}
                    </span>
                  </div>

                  <p className="my-venue-description">
                    {venue.description || "No description added."}
                  </p>

                  <div className="my-venue-details">

                    <p>
                      <MapPin size={18} />
                      {venue.address}, {venue.location}
                    </p>

                    <p>
                      <Phone size={18} />
                      {venue.phone}
                    </p>

                    {venue.email && (
                      <p>
                        <Mail size={18} />
                        {venue.email}
                      </p>
                    )}

                  </div>

                  {venue.approvalStatus === "pending" && (
                    <div className="venue-pending-message">
                      <Clock size={18} />
                      Your venue is waiting for admin approval.
                    </div>
                  )}

                  {venue.approvalStatus === "rejected" && (
                    <div className="venue-rejected-message">
                      <AlertCircle size={18} />

                      <div>
                        <strong>Venue registration rejected</strong>
                        <p>
                          {venue.adminRemarks ||
                            "Please contact the administration team for more information."}
                        </p>
                      </div>
                    </div>
                  )}

                  {venue.approvalStatus === "approved" && (
                    <div className="venue-approved-section">

                      <div className="venue-approved-message">
                        Your venue has been approved. You can now manage your ground.
                      </div>

                      <Link
                        to="/manage-grounds"
                        className="manage-venue-button"
                      >
                        Manage Venue →
                      </Link>

                    </div>
                  )}

                </div>
              </article>
            ))}

          </div>
        )}

      </div>
    </main>
  );
}

export default MyVenue;
