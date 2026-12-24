
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  Store,
  MapPin,
  Phone,
  Mail,
  Image,
  FileText,
  IndianRupee,
  Trophy,
  Upload,
  X,
} from "lucide-react";

import "./RegisterVenue.css";

function RegisterVenue() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    sport: "",
    pricePerHour: "",
    facilities: "",
    location: "",
    address: "",
    phone: "",
    email: "",
    description: "",
  });

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Clean up image preview URL when it changes or component unmounts.
  useEffect(() => {
    if (!imagePreview) return;

    return () => {
      URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Handle image selection.
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setError("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      e.target.value = "";
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // Remove selected image.
  const handleRemoveImage = () => {
    setSelectedImage(null);
    setImagePreview("");

    const fileInput = document.getElementById("venueImage");

    if (fileInput) {
      fileInput.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    // Check required text fields.
    const allFieldsCompleted = Object.values(formData).every(
      (value) => typeof value === "string" && value.trim() !== ""
    );

    if (!allFieldsCompleted) {
      setError("Please complete every venue registration field.");
      return;
    }

    // Check selected image.
    if (!selectedImage) {
      setError("Please select a venue image.");
      return;
    }

    // Validate hourly price.
    const price = Number(formData.pricePerHour);

    if (!Number.isFinite(price) || price <= 0) {
      setError("Please enter a valid price greater than zero.");
      return;
    }

    // Validate business email.
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(formData.email.trim())) {
      setError("Please enter a valid business email address.");
      return;
    }

    // Validate contact number.
    const phoneDigits = formData.phone.replace(/\D/g, "");

    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      setError("Please enter a valid contact number.");
      return;
    }

    // Validate facilities.
    const facilities = formData.facilities
      .split(",")
      .map((facility) => facility.trim())
      .filter(Boolean);

    if (facilities.length === 0) {
      setError("Please enter at least one venue facility.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Please log in before registering a venue.");
      return;
    }

    try {
      setLoading(true);

      // Create FormData for image and text fields.
      const submissionData = new FormData();

      submissionData.append("name", formData.name.trim());
      submissionData.append("sport", formData.sport.trim());
      submissionData.append("pricePerHour", price);
      submissionData.append("facilities", facilities.join(","));
      submissionData.append("location", formData.location.trim());
      submissionData.append("address", formData.address.trim());
      submissionData.append("phone", formData.phone.trim());
      submissionData.append("email", formData.email.trim());
      submissionData.append(
        "description",
        formData.description.trim()
      );

      // Field name must match upload.single("image") in backend.
      submissionData.append("image", selectedImage);

      const response = await axios.post(
        "http://localhost:5000/api/venues",
        submissionData,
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

      window.dispatchEvent(new Event("venue-registered"));

      setTimeout(() => {
        navigate("/my-venue");
      }, 1800);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to register your venue. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-venue-page">
      <main className="register-venue-container">
        <div className="register-venue-heading">
          <div className="register-venue-heading-icon">
            <Store size={30} />
          </div>

          <p className="register-venue-eyebrow">
            BECOME A BOOKIN PARTNER
          </p>

          <h1>Register Your Venue</h1>

          <p>
            Bring your sports venue to BookIN and connect
            with customers looking for a place to play.
          </p>
        </div>

        <form
          className="register-venue-form"
          onSubmit={handleSubmit}
        >
          <h2>Venue Information</h2>

          <div className="register-venue-field">
            <label htmlFor="name">Venue Name *</label>
            <div className="register-venue-input">
              <Store size={18} />
              <input
                id="name"
                type="text"
                name="name"
                placeholder="Enter your venue name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="register-venue-field">
            <label htmlFor="sport">Sport *</label>
            <div className="register-venue-input">
              <Trophy size={18} />
              <select
                id="sport"
                name="sport"
                value={formData.sport}
                onChange={handleChange}
                required
              >
                <option value="">Select a sport</option>
                <option value="Football">Football</option>
                <option value="Futsal">Futsal</option>
                <option value="Cricket">Cricket</option>
                <option value="Basketball">Basketball</option>
                <option value="Badminton">Badminton</option>
                <option value="Volleyball">Volleyball</option>
                <option value="Pickleball">Pickleball</option>
              </select>
            </div>
          </div>

          <div className="register-venue-field">
            <label htmlFor="pricePerHour">
              Price Per Hour (Rs.) *
            </label>
            <div className="register-venue-input">
              <IndianRupee size={18} />
              <input
                id="pricePerHour"
                type="number"
                name="pricePerHour"
                placeholder="e.g. 1500"
                min="1"
                value={formData.pricePerHour}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="register-venue-field">
            <label htmlFor="facilities">Facilities *</label>
            <div className="register-venue-input">
              <FileText size={18} />
              <input
                id="facilities"
                type="text"
                name="facilities"
                placeholder="e.g. Parking, Changing Room, Washroom"
                value={formData.facilities}
                onChange={handleChange}
                required
              />
            </div>
            <small>Separate facilities with commas.</small>
          </div>

          <div className="register-venue-field">
            <label htmlFor="location">City / Location *</label>
            <div className="register-venue-input">
              <MapPin size={18} />
              <input
                id="location"
                type="text"
                name="location"
                placeholder="e.g. Kathmandu, Lalitpur"
                value={formData.location}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="register-venue-field">
            <label htmlFor="address">Full Address *</label>
            <div className="register-venue-input">
              <MapPin size={18} />
              <input
                id="address"
                type="text"
                name="address"
                placeholder="Enter complete venue address"
                value={formData.address}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="register-venue-row">
            <div className="register-venue-field">
              <label htmlFor="phone">Contact Number *</label>
              <div className="register-venue-input">
                <Phone size={18} />
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  placeholder="98XXXXXXXX"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="register-venue-field">
              <label htmlFor="email">Business Email *</label>
              <div className="register-venue-input">
                <Mail size={18} />
                <input
                  id="email"
                  type="email"
                  name="email"
                  placeholder="venue@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
          </div>

          <div className="register-venue-field">
            <label htmlFor="description">Venue Description *</label>
            <div className="register-venue-input register-venue-textarea">
              <FileText size={18} />
              <textarea
                id="description"
                name="description"
                placeholder="Tell customers about your sports venue..."
                rows="4"
                value={formData.description}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Venue image upload */}
          <div className="register-venue-field">
            <label htmlFor="venueImage">Venue Image *</label>

            <div className="register-venue-upload">
              <input
                id="venueImage"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                hidden
              />

              <label
                htmlFor="venueImage"
                className="register-venue-upload-button"
              >
                <Upload size={20} />
                Choose Venue Image
              </label>

              <small>
                JPG, PNG or WEBP. Maximum file size: 5 MB.
              </small>
            </div>

            {imagePreview && (
              <div className="register-venue-image-preview">
                <img
                  src={imagePreview}
                  alt="Venue preview"
                />

                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="register-venue-remove-image"
                  aria-label="Remove selected image"
                >
                  <X size={18} />
                </button>

                <p>{selectedImage?.name}</p>
              </div>
            )}
          </div>

          <div className="register-venue-notice">
            <strong>Admin Approval Required</strong>
            <p>
              All venue information must be completed before submission.
              Your venue will be reviewed by the BookIN administration
              team and will become publicly available only after approval.
            </p>
          </div>

          {error && (
            <div className="register-venue-error">
              {error}
            </div>
          )}

          {success && (
            <div className="register-venue-success">
              {success}
            </div>
          )}

          <button
            type="submit"
            className="register-venue-submit"
            disabled={loading}
          >
            {loading ? "Submitting..." : "Submit Venue for Approval"}
          </button>
        </form>
      </main>

      <footer className="home-footer">
        <div className="home-footer-content">
          <div className="home-footer-brand">
            <h3>BookIN</h3>
            <p>Discover. Register. Book. Play.</p>
          </div>

          <div className="home-footer-links">
            <Link to="/">Home</Link>
            <Link to="/">Browse Venues</Link>
            <Link to="/my-bookings">My Bookings</Link>
            <Link to="/register-venue">Register Your Venue</Link>
          </div>
        </div>

        <div className="home-footer-bottom">
          © {new Date().getFullYear()} BookIN. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

export default RegisterVenue;

