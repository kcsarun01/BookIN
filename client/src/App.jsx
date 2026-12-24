
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  Link,
} from "react-router-dom";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import "./App.css";

import Navbar from "./components/Navbar";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Booking from "./pages/Booking";
import MyBookings from "./pages/MyBookings";
import AdminDashboard from "./pages/AdminDashboard";
import ManageGrounds from "./pages/ManageGrounds";
import CustomerDashboard from "./pages/CustomerDashboard";
import RegisterVenue from "./pages/RegisterVenue";
import MyVenue from "./pages/MyVenue";
import OwnerBookings from "./pages/OwnerBooking";

const API_URL = "http://localhost:5000/api";

// ==========================================
// PROTECTED ROUTES
// ==========================================

function ProtectedRoute({ children, allowedRoles }) {
  const token = localStorage.getItem("token");
  const storedUser = localStorage.getItem("user");

  if (!token || !storedUser) {
    return <Navigate to="/login" replace />;
  }

  let user;

  try {
    user = JSON.parse(storedUser);
  } catch {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  if (user.role === "owner" && user.ownerStatus !== "approved") {
    return <Navigate to="/my-venue" replace />;
  }

  return children;
}

// ==========================================
// VENUE CARD WITH MULTIPLE PHOTOS
// ==========================================

function VenueCard({ venue }) {
  const images = [
    ...new Set(
      [
        venue.image,
        ...(Array.isArray(venue.images) ? venue.images : []),
      ].filter(Boolean)
    ),
  ];

  const [activeImage, setActiveImage] = useState(0);

  const formatPrice = (value) =>
    Number(value).toLocaleString("en-IN");

  const previousImage = (event) => {
    event.preventDefault();
    event.stopPropagation();

    setActiveImage((previous) =>
      previous === 0 ? images.length - 1 : previous - 1
    );
  };

  const nextImage = (event) => {
    event.preventDefault();
    event.stopPropagation();

    setActiveImage((previous) =>
      previous === images.length - 1 ? 0 : previous + 1
    );
  };

  return (
    <article className="home-ground-card">
      <div className="home-ground-image">
        {images.length > 0 ? (
          <img
            src={images[activeImage]}
            alt={`${venue.name} photo ${activeImage + 1}`}
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <div className="home-ground-image-placeholder">
            <span>⚽</span>
            <p>{venue.sport || "Sports Venue"}</p>
          </div>
        )}

        {images.length > 1 && (
          <>
            <button
              type="button"
              className="home-gallery-arrow previous"
              onClick={previousImage}
              aria-label="Previous photo"
            >
              <ChevronLeft size={22} />
            </button>

            <button
              type="button"
              className="home-gallery-arrow next"
              onClick={nextImage}
              aria-label="Next photo"
            >
              <ChevronRight size={22} />
            </button>

            <span className="home-gallery-counter">
              {activeImage + 1} / {images.length}
            </span>
          </>
        )}

        {venue.sport && (
          <span className="home-ground-sport">
            {venue.sport}
          </span>
        )}
      </div>

      <div className="home-ground-info">
        <h3>{venue.name}</h3>

        <p className="home-ground-location">
          <span>📍</span>
          {venue.address || venue.location || "Location unavailable"}
        </p>

        <div className="home-ground-bottom">
          <div className="home-ground-price">
            <span>Starting from</span>

            <strong>
              Rs. {formatPrice(venue.pricePerHour)}
              <small> / hour</small>
            </strong>
          </div>

          <Link
            to={`/book/${venue._id}`}
            className="home-ground-book-button"
          >
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}

// ==========================================
// HOMEPAGE
// ==========================================

function Home() {
  const [venues, setVenues] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedSport, setSelectedSport] = useState("All");
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const sports = [
    { name: "All", icon: "🏟️" },
    { name: "Basketball", icon: "🏀" },
    { name: "Futsal", icon: "⚽" },
    { name: "Pickleball", icon: "🎾" },
    { name: "Cricket", icon: "🏏" },
    { name: "Badminton", icon: "🏸" },
    { name: "Football", icon: "⚽" },
    { name: "Volleyball", icon: "🏐" },
  ];

  // FETCH APPROVED VENUES

  useEffect(() => {
    const fetchVenues = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await axios.get(`${API_URL}/venues`);

        setVenues(response.data.venues || []);
      } catch (err) {
        console.error("Homepage loading error:", err);
        setError("Unable to load venues. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchVenues();
  }, []);

  // SEARCH

  const handleSearch = (e) => {
    e.preventDefault();
    setSearched(true);
  };

  // FILTER COMPLETE VENUES

  const completeVenues = venues.filter((venue) => {
    const hasSport =
      typeof venue.sport === "string" &&
      venue.sport.trim() !== "";

    const hasPrice =
      venue.pricePerHour != null &&
      Number.isFinite(Number(venue.pricePerHour)) &&
      Number(venue.pricePerHour) > 0;

    const hasImage =
      typeof venue.image === "string" &&
      venue.image.trim() !== "";

    return hasSport && hasPrice && hasImage;
  });

  // FILTER SEARCH RESULTS

  const filteredVenues = completeVenues.filter((venue) => {
    const matchesSport =
      selectedSport === "All" ||
      venue.sport?.toLowerCase() === selectedSport.toLowerCase();

    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      venue.name?.toLowerCase().includes(searchText) ||
      venue.location?.toLowerCase().includes(searchText) ||
      venue.address?.toLowerCase().includes(searchText) ||
      venue.sport?.toLowerCase().includes(searchText);

    return matchesSport && matchesSearch;
  });

  const handleSportClick = (sport) => {
    setSelectedSport(sport);
    setSearch("");
    setSearched(true);
  };

  const clearSearch = () => {
    setSelectedSport("All");
    setSearch("");
    setSearched(false);
  };

  return (
    <main className="home-page">

      {/* HERO SECTION */}

      <section className="hero-section">
        <img
          src="/c753998f-c493-4303-989b-0e12b0bf1953.png"
          alt="BookIN Indoor Sports Arena"
          className="hero-full-image"
        />
      </section>

      {/* SEARCH AND SPORTS CATEGORIES */}

      <section className="home-explore-section">
        <div className="home-explore-container">

          <form
            className="home-search-form"
            onSubmit={handleSearch}
          >
            <span className="search-icon">⌕</span>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search arenas, sports or locations"
              aria-label="Search arenas, sports or locations"
            />

            <button type="submit">
              Search
            </button>
          </form>

          <div className="home-category-heading">
            <div>
              <span className="home-section-label">
                EXPLORE SPORTS
              </span>

              <h2>Explore venues</h2>
            </div>
          </div>

          <div className="sports-categories">
            {sports.map((sport) => (
              <button
                type="button"
                key={sport.name}
                className={`sport-category ${
                  selectedSport === sport.name && searched
                    ? "active"
                    : ""
                }`}
                onClick={() => handleSportClick(sport.name)}
              >
                <span>{sport.icon}</span>
                {sport.name}
              </button>
            ))}
          </div>

        </div>
      </section>

      {/* SEARCH RESULTS */}

      {searched && (
        <section className="home-results-section" id="venues">

          <div className="home-section-heading">
            <div>
              <span className="home-section-label">
                AVAILABLE VENUES
              </span>

              <h2>
                {selectedSport === "All"
                  ? "Explore all venues"
                  : `${selectedSport} venues`}
              </h2>

              <p>
                {loading
                  ? "Loading venues..."
                  : `${filteredVenues.length} venue${
                      filteredVenues.length !== 1 ? "s" : ""
                    } found`}
              </p>
            </div>

            <button
              type="button"
              className="home-clear-filter"
              onClick={clearSearch}
            >
              Clear search
            </button>
          </div>

          {loading ? (
            <p className="home-status-message">
              Loading venues...
            </p>
          ) : error ? (
            <p className="home-status-message">{error}</p>
          ) : filteredVenues.length === 0 ? (
            <div className="home-no-results">
              <h3>No complete venues found</h3>
              <p>
                Try another sport or search for a different location.
              </p>
            </div>
          ) : (
            <div className="home-grounds-grid">
              {filteredVenues.map((venue) => (
                <VenueCard
                  key={venue._id}
                  venue={venue}
                />
              ))}
            </div>
          )}

        </section>
      )}

      {/* RECENTLY ADDED VENUES */}

      {!searched && (
        <section className="home-recent-section">

          <div className="home-section-heading">
            <div>
              <span className="home-section-label">
                DISCOVER MORE
              </span>

              <h2>Recently added venues</h2>

              <p>
                Explore sports venues available on BookIN.
              </p>
            </div>
          </div>

          {loading ? (
            <p className="home-status-message">
              Loading venues...
            </p>
          ) : error ? (
            <p className="home-status-message">{error}</p>
          ) : completeVenues.length === 0 ? (
            <div className="home-no-results">
              <h3>No complete venues available</h3>
              <p>
                Please check back when more venues are ready.
              </p>
            </div>
          ) : (
            <div className="home-grounds-grid">
              {completeVenues.map((venue) => (
                <VenueCard
                  key={venue._id}
                  venue={venue}
                />
              ))}
            </div>
          )}

        </section>
      )}

      {/* FOOTER */}

      <footer className="home-footer">
        <div className="home-footer-content">

          <div className="home-footer-brand">
            <h3>BookIN</h3>
            <p>Discover. Register. Book. Play.</p>
          </div>

          <div className="home-footer-links">
            <Link to="/">Home</Link>
            <Link to="/my-bookings">My Bookings</Link>
            <Link to="/register-venue">
              Register Your Venue
            </Link>
          </div>

        </div>

        <div className="home-footer-bottom">
          © {new Date().getFullYear()} BookIN. All rights reserved.
        </div>
      </footer>

    </main>
  );
}

// ==========================================
// APP LAYOUT
// ==========================================

function AppLayout() {
  const location = useLocation();

  const hideNavbar =
    location.pathname === "/login" ||
    location.pathname === "/register" ||
    location.pathname.startsWith("/admin");

  return (
    <>
      {!hideNavbar && <Navbar />}

      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route
          path="/customer"
          element={
            <ProtectedRoute allowedRoles={["customer", "owner"]}>
              <CustomerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/book/:id"
          element={
            <ProtectedRoute allowedRoles={["customer", "owner"]}>
              <Booking />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute allowedRoles={["customer", "owner"]}>
              <MyBookings />
            </ProtectedRoute>
          }
        />

        <Route
          path="/register-venue"
          element={
            <ProtectedRoute allowedRoles={["customer", "owner"]}>
              <RegisterVenue />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-venue"
          element={
            <ProtectedRoute allowedRoles={["customer", "owner"]}>
              <MyVenue />
            </ProtectedRoute>
          }
        />

        <Route
          path="/manage-grounds"
          element={
            <ProtectedRoute allowedRoles={["owner", "admin"]}>
              <ManageGrounds />
            </ProtectedRoute>
          }
        />

        <Route
          path="/owner/bookings"
          element={
            <ProtectedRoute allowedRoles={["owner"]}>
              <OwnerBookings />
            </ProtectedRoute>
          }
        />

        <Route
          path="/owner"
          element={<Navigate to="/my-venue" replace />}
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </>
  );
}

// ==========================================
// MAIN APP
// ==========================================

function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}

export default App;
