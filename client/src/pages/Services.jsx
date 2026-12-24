
import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import {
  MapPin,
  Clock,
  CalendarDays,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import "./Services.css";

// ==========================================
// VENUE CARD WITH PHOTO GALLERY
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

  // Track the currently displayed image
  const [activeImage, setActiveImage] = useState(0);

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
    <div className="service-card">

      {/* VENUE PHOTO GALLERY */}
      <div className="venue-card-gallery">
        {images.length > 0 ? (
          <img
            src={images[activeImage]}
            alt={`${venue.name} - Photo ${activeImage + 1}`}
            className="ground-image"
          />
        ) : (
          <div className="ground-image-placeholder">
            {venue.sport || "Sports Venue"}
          </div>
        )}

        {/* PHOTO NAVIGATION */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              className="venue-image-arrow previous"
              onClick={previousImage}
              aria-label="Previous photo"
            >
              <ChevronLeft size={22} />
            </button>

            <button
              type="button"
              className="venue-image-arrow next"
              onClick={nextImage}
              aria-label="Next photo"
            >
              <ChevronRight size={22} />
            </button>

            <span className="venue-image-counter">
              {activeImage + 1} / {images.length}
            </span>

            {/* PHOTO DOTS */}
            <div className="venue-image-dots">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  className={activeImage === index ? "active" : ""}
                  onClick={() => setActiveImage(index)}
                  aria-label={`Show photo ${index + 1}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* VENUE INFORMATION */}
      <span className="services-tag">{venue.sport}</span>

      <h2>{venue.name}</h2>

      <p>{venue.description}</p>

      <div className="service-details">
        <span>
          <MapPin size={16} />
          {venue.location}
        </span>

        <strong>Rs. {venue.pricePerHour}/hour</strong>
      </div>

      <div className="service-details">
        <span>
          <Clock size={16} />
          {venue.openingTime || "06:00"} -{" "}
          {venue.closingTime || "21:00"}
        </span>
      </div>

      <p>
        Facilities: {(venue.facilities || []).join(", ")}
      </p>

      {/* BOOKING BUTTON */}
      <Link
        to={`/book/${venue._id}`}
        className="book-service-btn"
      >
        <CalendarDays size={18} />
        Book Now
      </Link>
    </div>
  );
}

// ==========================================
// SERVICES PAGE
// ==========================================

function Services() {
  const [searchParams] = useSearchParams();
  const sportFromUrl = searchParams.get("sport");

  const validSports = [
    "Football",
    "Futsal",
    "Cricket",
    "Basketball",
    "Badminton",
    "Volleyball",
  ];

  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchTerm, setSearchTerm] = useState("");

  const [selectedSport, setSelectedSport] = useState(
    validSports.includes(sportFromUrl) ? sportFromUrl : "All"
  );

  const [selectedLocation, setSelectedLocation] = useState("All");

  // FETCH VENUES
  useEffect(() => {
    const fetchVenues = async () => {
      try {
        const response = await axios.get(
          "http://localhost:5000/api/venues"
        );

        setVenues(response.data.venues || []);
      } catch (err) {
        setError(
          "Unable to load sports venues. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchVenues();
  }, []);

  // AVAILABLE LOCATIONS
  const locations = [
    ...new Set(
      venues.map((venue) => venue.location).filter(Boolean)
    ),
  ];

  // FILTER VENUES
  const filteredVenues = venues.filter((venue) => {
    const matchesSearch = (venue.name || "")
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesSport =
      selectedSport === "All" ||
      venue.sport === selectedSport;

    const matchesLocation =
      selectedLocation === "All" ||
      venue.location === selectedLocation;

    return (
      matchesSearch &&
      matchesSport &&
      matchesLocation
    );
  });

  // CLEAR FILTERS
  const clearFilters = () => {
    setSearchTerm("");
    setSelectedSport("All");
    setSelectedLocation("All");
  };

  return (
    <div className="services-page">

      {/* PAGE HEADING */}
      <div className="services-heading">
        <span className="services-tag">
          BOOK YOUR SPORTS VENUE
        </span>

        <h1>Find Your Perfect Sports Venue</h1>

        <p>
          Explore available sports venues and book your preferred time.
        </p>
      </div>

      {/* FILTERS */}
      {!loading && !error && (
        <div className="ground-filters">

          <div className="search-box">
            <Search size={20} />

            <input
              type="text"
              placeholder="Search venue by name..."
              value={searchTerm}
              onChange={(e) =>
                setSearchTerm(e.target.value)
              }
            />
          </div>

          <select
            value={selectedSport}
            onChange={(e) =>
              setSelectedSport(e.target.value)
            }
          >
            <option value="All">All Sports</option>

            {validSports.map((sport) => (
              <option key={sport} value={sport}>
                {sport}
              </option>
            ))}
          </select>

          <select
            value={selectedLocation}
            onChange={(e) =>
              setSelectedLocation(e.target.value)
            }
          >
            <option value="All">All Locations</option>

            {locations.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="clear-filters-btn"
            onClick={clearFilters}
          >
            <X size={16} />
            Clear Filters
          </button>

        </div>
      )}

      {/* LOADING AND ERROR */}
      {loading && <p>Loading sports venues...</p>}

      {error && (
        <p className="error-message">{error}</p>
      )}

      {/* EMPTY VENUES */}
      {!loading && !error && venues.length === 0 && (
        <p>No sports venues are available right now.</p>
      )}

      {/* VENUE RESULTS */}
      {!loading && !error && venues.length > 0 && (
        <>
          <p className="results-count">
            Showing {filteredVenues.length} of{" "}
            {venues.length} sports venues
          </p>

          {filteredVenues.length === 0 ? (
            <p className="no-results">
              No matching venues found. Try changing your
              search or filters.
            </p>
          ) : (
            <div className="services-grid">
              {filteredVenues.map((venue) => (
                <VenueCard
                  key={venue._id}
                  venue={venue}
                />
              ))}
            </div>
          )}
        </>
      )}

    </div>
  );
}

export default Services;
