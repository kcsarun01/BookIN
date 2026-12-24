
import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
  Edit,
  X,
  Store,
  MapPin,
  Image as ImageIcon,
  CheckCircle,
  RefreshCw,
  Upload,
  Trash2,
  Star,
} from "lucide-react";
import "./ManageGrounds.css";

const API_URL = "http://localhost:5000/api";

const initialForm = {
  name: "",
  sport: "Football",
  location: "",
  address: "",
  phone: "",
  email: "",
  description: "",
  pricePerHour: "",
  facilities: "",
};

function ManageGrounds() {
  const [venues, setVenues] = useState([]);
  const [currentVenue, setCurrentVenue] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingImage, setDeletingImage] = useState("");

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(initialForm);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");

  const [selectedPhotos, setSelectedPhotos] = useState([]);
  const [photoPreviews, setPhotoPreviews] = useState([]);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("token");

  const authConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  // ==========================================
  // FETCH VENUES
  // ==========================================

  const fetchVenues = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await axios.get(
        `${API_URL}/venues/my`,
        authConfig
      );

      const myVenues = Array.isArray(response.data)
        ? response.data
        : response.data.venues || [];

      setVenues(myVenues);

      const approvedVenues = myVenues.filter(
        (venue) => venue.approvalStatus === "approved"
      );

      setCurrentVenue((previous) => {
        if (
          previous &&
          approvedVenues.some(
            (venue) => venue._id === previous._id
          )
        ) {
          return approvedVenues.find(
            (venue) => venue._id === previous._id
          );
        }

        return approvedVenues[0] || null;
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your venues."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVenues();
  }, []);

  // ==========================================
  // CLEAN UP PHOTO PREVIEWS
  // ==========================================

  useEffect(() => {
    const previews = selectedPhotos.map((file) =>
      URL.createObjectURL(file)
    );

    setPhotoPreviews(previews);

    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedPhotos]);

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(selectedImage);
    setImagePreview(previewUrl);

    return () => URL.revokeObjectURL(previewUrl);
  }, [selectedImage]);

  // ==========================================
  // VENUE STATUS
  // ==========================================

  const approvedVenues = venues.filter(
    (venue) => venue.approvalStatus === "approved"
  );

  const pendingVenues = venues.filter(
    (venue) => venue.approvalStatus === "pending"
  );

  const rejectedVenues = venues.filter(
    (venue) => venue.approvalStatus === "rejected"
  );

  // ==========================================
  // UPDATE VENUE IN STATE
  // ==========================================

  const updateVenueInState = (updatedVenue) => {
    setVenues((previous) =>
      previous.map((venue) =>
        venue._id === updatedVenue._id
          ? updatedVenue
          : venue
      )
    );

    setCurrentVenue(updatedVenue);
  };

  // ==========================================
  // SELECT VENUE
  // ==========================================

  const handleVenueChange = (venueId) => {
    const selected = approvedVenues.find(
      (venue) => venue._id === venueId
    );

    setCurrentVenue(selected || null);
    setEditing(false);
    setSelectedImage(null);
    setImagePreview("");
    setSelectedPhotos([]);
    setMessage("");
    setError("");
  };

  // ==========================================
  // EDIT VENUE
  // ==========================================

  const handleEdit = () => {
    if (!currentVenue) return;

    setForm({
      name: currentVenue.name || "",
      sport: currentVenue.sport || "Football",
      location: currentVenue.location || "",
      address: currentVenue.address || "",
      phone: currentVenue.phone || "",
      email: currentVenue.email || "",
      description: currentVenue.description || "",
      pricePerHour: currentVenue.pricePerHour || "",
      facilities: Array.isArray(currentVenue.facilities)
        ? currentVenue.facilities.join(", ")
        : "",
    });

    setSelectedImage(null);
    setSelectedPhotos([]);
    setEditing(true);
    setMessage("");
    setError("");
  };

  // ==========================================
  // FORM INPUT CHANGE
  // ==========================================

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ==========================================
  // SINGLE COVER IMAGE SELECTION
  // ==========================================

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      event.target.value = "";
      return;
    }

    setError("");
    setSelectedImage(file);
  };

  // ==========================================
  // MULTIPLE PHOTO SELECTION
  // ==========================================

  const handleMultiplePhotos = (event) => {
    const files = Array.from(event.target.files || []);

    if (!files.length) return;

    setError("");
    setMessage("");

    if (files.length > 10) {
      setError("You can upload a maximum of 10 photos at once.");
      event.target.value = "";
      return;
    }

    const invalidFile = files.find(
      (file) =>
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
    );

    if (invalidFile) {
      setError("Please select only JPG, PNG or WEBP images.");
      event.target.value = "";
      return;
    }

    const oversizedFile = files.find(
      (file) => file.size > 5 * 1024 * 1024
    );

    if (oversizedFile) {
      setError("Each image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    if (
      (currentVenue?.images || []).length + files.length > 10
    ) {
      setError("A venue can have a maximum of 10 photos in total.");
      event.target.value = "";
      return;
    }

    setSelectedPhotos(files);
    event.target.value = "";
  };

  // ==========================================
  // UPLOAD MULTIPLE PHOTOS
  // ==========================================

  const handleUploadPhotos = async () => {
    if (!currentVenue || !selectedPhotos.length) {
      setError("Please select photos first.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setMessage("");

      const photoData = new FormData();

      selectedPhotos.forEach((photo) => {
        photoData.append("images", photo);
      });

      const response = await axios.post(
        `${API_URL}/venues/${currentVenue._id}/photos`,
        photoData,
        authConfig
      );

      updateVenueInState(response.data.venue);

      setSelectedPhotos([]);
      setMessage("Photos uploaded successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to upload photos."
      );
    } finally {
      setUploading(false);
    }
  };

  // ==========================================
  // DELETE PHOTO
  // ==========================================

  const handleDeletePhoto = async (image) => {
    if (!currentVenue) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this photo?"
    );

    if (!confirmed) return;

    try {
      setDeletingImage(image);
      setError("");
      setMessage("");

      const response = await axios.delete(
        `${API_URL}/venues/${currentVenue._id}/photos`,
        {
          ...authConfig,
          data: { image },
        }
      );

      updateVenueInState(response.data.venue);
      setMessage("Photo deleted successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete photo."
      );
    } finally {
      setDeletingImage("");
    }
  };

  // ==========================================
  // SET COVER PHOTO
  // ==========================================

  const handleSetCover = async (image) => {
    if (!currentVenue || currentVenue.image === image) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const response = await axios.patch(
        `${API_URL}/venues/${currentVenue._id}/photos`,
        {
          action: "cover",
          image,
        },
        authConfig
      );

      updateVenueInState(response.data.venue);
      setMessage("Cover photo updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update cover photo."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // CANCEL EDITING
  // ==========================================

  const handleCancel = () => {
    setEditing(false);
    setSelectedImage(null);
    setSelectedPhotos([]);
    setImagePreview("");
    setError("");
    setMessage("");
  };

  // ==========================================
  // UPDATE VENUE
  // ==========================================

  const handleUpdate = async (event) => {
    event.preventDefault();

    if (!currentVenue) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const venueData = new FormData();

      venueData.append("name", form.name);
      venueData.append("sport", form.sport);
      venueData.append("location", form.location);
      venueData.append("address", form.address);
      venueData.append("phone", form.phone);
      venueData.append("email", form.email);
      venueData.append("description", form.description);
      venueData.append("pricePerHour", form.pricePerHour);
      venueData.append("facilities", form.facilities);

      if (selectedImage) {
        venueData.append("image", selectedImage);
      }

      const response = await axios.put(
        `${API_URL}/venues/${currentVenue._id}`,
        venueData,
        authConfig
      );

      const updatedVenue = response.data.venue || response.data;

      updateVenueInState(updatedVenue);

      setEditing(false);
      setSelectedImage(null);
      setImagePreview("");

      setMessage("Venue details updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update venue details."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="manage-grounds-container">
        <p>Loading your venues...</p>
      </div>
    );
  }

  // ==========================================
  // MAIN PAGE
  // ==========================================

  return (
    <div className="manage-grounds-container">
      <div className="manage-grounds-header">
        <div>
          <h1>Manage Your Venue</h1>
          <p>Manage your venue details and photo gallery.</p>
        </div>

        <button
          type="button"
          className="refresh-btn"
          onClick={fetchVenues}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="error-message">{error}</div>
      )}

      {message && (
        <div className="success-message">{message}</div>
      )}

      {venues.length === 0 ? (
        <div className="empty-state">
          <Store size={42} />
          <h2>You haven't registered a venue yet</h2>
          <p>Register your venue before managing its details.</p>

          <Link to="/my-venue" className="primary-btn">
            Register Your Venue
          </Link>
        </div>
      ) : approvedVenues.length === 0 ? (
        <div className="empty-state">
          <Store size={42} />
          <h2>Your venue is not approved yet</h2>

          {pendingVenues.length > 0 && (
            <p>
              Your venue registration is waiting for admin approval.
            </p>
          )}

          {rejectedVenues.length > 0 && (
            <p>
              Your venue registration was rejected. Please check its
              status or contact the administrator.
            </p>
          )}

          <Link to="/my-venue" className="primary-btn">
            View My Venue
          </Link>
        </div>
      ) : (
        <>
          {approvedVenues.length > 1 && (
            <div className="venue-selector">
              <label htmlFor="venueSelect">
                Select venue
              </label>

              <select
                id="venueSelect"
                value={currentVenue?._id || ""}
                onChange={(event) =>
                  handleVenueChange(event.target.value)
                }
              >
                {approvedVenues.map((venue) => (
                  <option key={venue._id} value={venue._id}>
                    {venue.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {currentVenue && (
            <div className="manage-ground-card">
              <div className="manage-ground-card-header">
                <div>
                  <span className="status-approved">
                    <CheckCircle size={14} />
                    Approved Venue
                  </span>

                  <h2>{currentVenue.name}</h2>

                  <p>
                    <MapPin size={15} />
                    {currentVenue.location}
                  </p>
                </div>

                {!editing && (
                  <button
                    type="button"
                    className="edit-btn"
                    onClick={handleEdit}
                  >
                    <Edit size={16} />
                    Edit Details
                  </button>
                )}
              </div>

              {/* ==================================
                  EDIT VENUE FORM
              ================================== */}

              {editing ? (
                <form
                  onSubmit={handleUpdate}
                  className="venue-form"
                >
                  <h3>Edit Venue Details</h3>

                  <div className="form-grid">
                    <div className="form-group">
                      <label>Venue Name</label>
                      <input
                        name="name"
                        value={form.name}
                        onChange={handleFormChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Sport</label>
                      <select
                        name="sport"
                        value={form.sport}
                        onChange={handleFormChange}
                        required
                      >
                        <option value="Football">Football</option>
                        <option value="Futsal">Futsal</option>
                        <option value="Cricket">Cricket</option>
                        <option value="Basketball">Basketball</option>
                        <option value="Badminton">Badminton</option>
                        <option value="Volleyball">Volleyball</option>
                        <option value="Pickleball">Pickleball</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Location</label>
                      <input
                        name="location"
                        value={form.location}
                        onChange={handleFormChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Full Address</label>
                      <input
                        name="address"
                        value={form.address}
                        onChange={handleFormChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Phone</label>
                      <input
                        name="phone"
                        value={form.phone}
                        onChange={handleFormChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Email</label>
                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleFormChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Price Per Hour (NPR)</label>
                      <input
                        type="number"
                        name="pricePerHour"
                        min="1"
                        value={form.pricePerHour}
                        onChange={handleFormChange}
                        required
                      />
                    </div>

                    <div className="form-group full-width">
                      <label>Cover Image</label>

                      <label
                        htmlFor="venueImage"
                        className="image-upload-label"
                      >
                        <Upload size={18} />
                        Choose Cover Image
                      </label>

                      <input
                        id="venueImage"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageChange}
                        hidden
                      />

                      <small>
                        Maximum size: 5 MB.
                      </small>

                      {selectedImage && imagePreview && (
                        <div className="image-preview">
                          <img
                            src={imagePreview}
                            alt="Venue cover preview"
                          />
                        </div>
                      )}
                    </div>

                    <div className="form-group full-width">
                      <label>
                        Facilities (separate with commas)
                      </label>

                      <input
                        name="facilities"
                        value={form.facilities}
                        onChange={handleFormChange}
                        placeholder="Parking, Changing Room, Wi-Fi"
                        required
                      />
                    </div>

                    <div className="form-group full-width">
                      <label>Description</label>

                      <textarea
                        name="description"
                        value={form.description}
                        onChange={handleFormChange}
                        rows="4"
                        required
                      />
                    </div>

                    {/* ==================================
                        VENUE PHOTO GALLERY
                    ================================== */}

                    <div className="form-group full-width">
                      <div className="venue-gallery-section">
                        <div className="gallery-heading">
                          <div>
                            <h3>Venue Photo Gallery</h3>
                            <p>
                              Add, remove or change your venue photos.
                            </p>
                          </div>

                          <span className="photo-count">
                            {(currentVenue.images || []).length} Photos
                          </span>
                        </div>

                        <div className="gallery-grid">
                          {(currentVenue.images || []).map(
                            (image, index) => (
                              <div
                                className="gallery-item"
                                key={`${image}-${index}`}
                              >
                                <img
                                  src={image}
                                  alt={`${currentVenue.name} ${index + 1}`}
                                />

                                {currentVenue.image === image && (
                                  <span className="cover-badge">
                                    <Star size={12} />
                                    Cover Photo
                                  </span>
                                )}

                                <div className="gallery-actions">
                                  {currentVenue.image !== image && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSetCover(image)
                                      }
                                      disabled={
                                        saving || !!deletingImage
                                      }
                                      title="Set as cover"
                                    >
                                      <Star size={15} />
                                      Cover
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    className="delete-photo-btn"
                                    onClick={() =>
                                      handleDeletePhoto(image)
                                    }
                                    disabled={
                                      !!deletingImage || saving
                                    }
                                    title="Delete photo"
                                  >
                                    {deletingImage === image ? (
                                      "Deleting..."
                                    ) : (
                                      <>
                                        <Trash2 size={15} />
                                        Delete
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>
                            )
                          )}
                        </div>

                        {/* ADD MORE PHOTOS */}

                        <div className="add-photos-section">
                          <h4>Add More Venue Photos</h4>

                          <label
                            htmlFor="multipleVenuePhotos"
                            className="image-upload-label"
                          >
                            <Upload size={18} />
                            Add Photos
                          </label>

                          <input
                            id="multipleVenuePhotos"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            multiple
                            onChange={handleMultiplePhotos}
                            hidden
                          />

                          <small>
                            Maximum 10 photos in total. JPG, PNG or
                            WEBP. Maximum 5 MB per image.
                          </small>

                          {selectedPhotos.length > 0 && (
                            <>
                              <p className="selected-photo-count">
                                {selectedPhotos.length} photos selected
                              </p>

                              <div className="gallery-grid preview-gallery">
                                {photoPreviews.map(
                                  (preview, index) => (
                                    <div
                                      className="gallery-item"
                                      key={`${preview}-${index}`}
                                    >
                                      <img
                                        src={preview}
                                        alt={`Selected photo ${index + 1}`}
                                      />

                                      <span className="cover-badge">
                                        New Photo
                                      </span>
                                    </div>
                                  )
                                )}
                              </div>

                              <div className="form-actions">
                                <button
                                  type="button"
                                  className="cancel-btn"
                                  onClick={() =>
                                    setSelectedPhotos([])
                                  }
                                  disabled={uploading}
                                >
                                  <X size={16} />
                                  Clear Selection
                                </button>

                                <button
                                  type="button"
                                  className="save-btn"
                                  onClick={handleUploadPhotos}
                                  disabled={uploading}
                                >
                                  <Upload size={16} />
                                  {uploading
                                    ? "Uploading..."
                                    : "Upload Photos"}
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* SAVE / CANCEL */}

                  <div className="form-actions">
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={handleCancel}
                    >
                      <X size={16} />
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="save-btn"
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {/* ==================================
                      VENUE DETAILS
                  ================================== */}

                  <div className="venue-details">
                    <div className="venue-cover">
                      {currentVenue.image ? (
                        <img
                          src={currentVenue.image}
                          alt={currentVenue.name}
                        />
                      ) : (
                        <ImageIcon size={40} />
                      )}
                    </div>

                    <div className="venue-info-grid">
                      <div>
                        <strong>Sport</strong>
                        <p>{currentVenue.sport}</p>
                      </div>

                      <div>
                        <strong>Price Per Hour</strong>
                        <p>Rs. {currentVenue.pricePerHour}</p>
                      </div>

                      <div>
                        <strong>Address</strong>
                        <p>{currentVenue.address}</p>
                      </div>

                      <div>
                        <strong>Phone</strong>
                        <p>{currentVenue.phone}</p>
                      </div>

                      <div>
                        <strong>Email</strong>
                        <p>{currentVenue.email}</p>
                      </div>

                      <div>
                        <strong>Facilities</strong>
                        <p>
                          {(currentVenue.facilities || []).join(", ") ||
                            "None listed"}
                        </p>
                      </div>

                      <div className="full-width">
                        <strong>Description</strong>
                        <p>{currentVenue.description}</p>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ManageGrounds;
