
const express = require("express");
const router = express.Router();

const upload = require("../middleware/upload");

const {
  createVenue,
  getMyVenues,
  getApprovedVenues,
  getVenueById,
  getAllVenues,
  updateVenueStatus,
  setVenueSuspension,
  updateVenue,
  manageVenuePhotos,
} = require("../controllers/venueController");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

// ==========================================
// CUSTOMER OR OWNER ACCESS
// ==========================================

const customerOrOwner = (req, res, next) => {
  if (
    req.user &&
    ["customer", "owner"].includes(req.user.role)
  ) {
    return next();
  }

  return res.status(403).json({
    message: "Only customers and owners can access this route.",
  });
};

// ==========================================
// PUBLIC: BROWSE APPROVED VENUES
// ==========================================

router.get("/", getApprovedVenues);

// ==========================================
// CUSTOMER OR OWNER: REGISTER VENUE
// ==========================================

router.post(
  "/",
  protect,
  customerOrOwner,
  upload.single("image"),
  createVenue
);

// ==========================================
// CUSTOMER OR OWNER: GET MY VENUES
// ==========================================

router.get(
  "/my",
  protect,
  customerOrOwner,
  getMyVenues
);

// ==========================================
// ADMIN: GET ALL VENUES
// ==========================================

router.get(
  "/admin/all",
  protect,
  adminOnly,
  getAllVenues
);

// ==========================================
// ADMIN: APPROVE OR REJECT VENUE
// ==========================================

router.patch(
  "/admin/:id/status",
  protect,
  adminOnly,
  updateVenueStatus
);

// ==========================================
// ADMIN: SUSPEND OR REACTIVATE VENUE
// ==========================================

router.patch(
  "/admin/:id/suspension",
  protect,
  adminOnly,
  setVenueSuspension
);

// ==========================================
// OWNER OR ADMIN: UPDATE VENUE DETAILS
// ==========================================

router.put(
  "/:id",
  protect,
  upload.single("image"),
  updateVenue
);

// ==========================================
// OWNER OR ADMIN: MANAGE VENUE PHOTOS
// ==========================================

// Upload multiple venue photos
router.post(
  "/:id/photos",
  protect,
  upload.array("images", 10),
  manageVenuePhotos
);

// Delete an individual venue photo
router.delete(
  "/:id/photos",
  protect,
  manageVenuePhotos
);

// Set a gallery photo as the cover image
router.patch(
  "/:id/photos",
  protect,
  manageVenuePhotos
);

// ==========================================
// PUBLIC: GET ONE VENUE
// ==========================================

router.get(
  "/:id",
  getVenueById
);

module.exports = router;
