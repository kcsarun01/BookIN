
import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  UserRound,
  ChevronDown,
  LogOut,
  UserPen,
  Menu,
  X
} from "lucide-react";

import "./Navbar.css";

function getStoredUser() {
  try {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (!token || !storedUser) return null;

    return JSON.parse(storedUser);
  } catch {
    return null;
  }
}

function Navbar() {
  const [user, setUser] = useState(getStoredUser);
  const [hasVenue, setHasVenue] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const isLoggedIn = Boolean(user && localStorage.getItem("token"));

  const isApprovedOwner =
    user?.role === "owner" && user?.ownerStatus === "approved";

  const loadUserAndVenues = useCallback(async () => {
    const currentUser = getStoredUser();
    const token = localStorage.getItem("token");

    setUser(currentUser);

    if (!currentUser || !token) {
      setHasVenue(false);
      setPendingCount(0);
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5000/api/venues/my",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        setHasVenue(false);
        return;
      }

      const data = await response.json();

      setHasVenue(
        Array.isArray(data.venues) && data.venues.length > 0
      );
    } catch (error) {
      console.error("Failed to load venues:", error);
    }
  }, []);

  const loadPendingRequests = useCallback(async () => {
    const token = localStorage.getItem("token");
    const currentUser = getStoredUser();

    if (
      !token ||
      currentUser?.role !== "owner" ||
      currentUser?.ownerStatus !== "approved"
    ) {
      setPendingCount(0);
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5000/api/appointments/owner",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) return;

      const data = await response.json();

      const bookings = Array.isArray(data)
        ? data
        : data.bookings || data.appointments || [];

      const count = bookings.filter(
        booking => booking.status?.toLowerCase() === "pending"
      ).length;

      setPendingCount(count);
    } catch (error) {
      console.error("Failed to load booking notifications:", error);
    }
  }, []);

  useEffect(() => {
    loadUserAndVenues();

    const handleAuthChange = () => {
      loadUserAndVenues();
      loadPendingRequests();
    };

    const handleVenueRegistered = () => {
      loadUserAndVenues();
    };

    const handleOutsideClick = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    };

    window.addEventListener("auth-changed", handleAuthChange);
    window.addEventListener("venue-registered", handleVenueRegistered);
    window.addEventListener("storage", handleAuthChange);

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      window.removeEventListener("auth-changed", handleAuthChange);
      window.removeEventListener("venue-registered", handleVenueRegistered);
      window.removeEventListener("storage", handleAuthChange);

      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, [loadUserAndVenues, loadPendingRequests]);

  useEffect(() => {
    if (!isApprovedOwner) {
      setPendingCount(0);
      return;
    }

    loadPendingRequests();

    const interval = setInterval(loadPendingRequests, 15000);

    return () => clearInterval(interval);
  }, [isApprovedOwner, loadPendingRequests]);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setHasVenue(false);
    setPendingCount(0);
    setDropdownOpen(false);

    window.dispatchEvent(new Event("auth-changed"));

    navigate("/login");
  };

  const closeMobileMenu = () => {
    setMobileOpen(false);
    setDropdownOpen(false);
  };

  return (
    <header className="bookin-navbar">
      <div className="bookin-navbar-inner">

        <Link to="/" className="bookin-logo" onClick={closeMobileMenu}>
          Book<span>IN</span>
        </Link>

        <nav className={`bookin-nav-links ${mobileOpen ? "mobile-active" : ""}`}>

          {isLoggedIn && (
            <>
              <Link to="/my-bookings" onClick={closeMobileMenu}>
                My Bookings
              </Link>

              <Link
                to={hasVenue ? "/my-venue" : "/register-venue"}
                onClick={closeMobileMenu}
              >
                {hasVenue ? "My Venue" : "Register Your Venue"}
              </Link>

              {isApprovedOwner && (
                <Link
                  to="/owner/bookings"
                  className="booking-requests-link"
                  onClick={closeMobileMenu}
                >
                  Booking Requests

                  {pendingCount > 0 && (
                    <span className="nav-notification-count">
                      {pendingCount > 99 ? "99+" : pendingCount}
                    </span>
                  )}
                </Link>
              )}
            </>
          )}
        </nav>

        <div className="bookin-nav-right">

          {isLoggedIn ? (
            <div className="profile-container" ref={dropdownRef}>

              <button
                className="profile-button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
              >
                <span className="profile-avatar">
                  <UserRound size={19} />
                </span>

                <span className="profile-name">
                  {user?.name?.split(" ")[0] || "Account"}
                </span>

                <ChevronDown size={16} />
              </button>

              {dropdownOpen && (
                <div className="profile-dropdown">

                  <div className="dropdown-user">
                    <strong>{user?.name || "User"}</strong>
                    <span>{user?.email || ""}</span>
                  </div>

                  <Link
                    to="/edit-profile"
                    className="dropdown-item"
                    onClick={closeMobileMenu}
                  >
                    <UserPen size={17} />
                    Edit Profile
                  </Link>

                  <button
                    className="dropdown-item logout-item"
                    onClick={logout}
                  >
                    <LogOut size={17} />
                    Sign Out
                  </button>

                </div>
              )}
            </div>
          ) : (
            <div className="guest-buttons">
              <Link to="/login" className="guest-login">
                Login
              </Link>

              <Link to="/register" className="guest-signup">
                Sign Up
              </Link>
            </div>
          )}

          <button
            className="mobile-menu-button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X size={23} /> : <Menu size={23} />}
          </button>

        </div>
      </div>
    </header>
  );
}

export default Navbar;
