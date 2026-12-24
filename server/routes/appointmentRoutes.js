
const express = require("express");
const router = express.Router();

const {
  checkAvailability,
  createBooking,
  getMyBookings,
  cancelBooking,
  getOwnerBookings,
  updateOwnerBookingStatus,
  completeOwnerBooking,
  createManualBooking,
  cancelOwnerBooking,
} = require("../controllers/appointmentController");

const {
  getGroundClosures,
  createGroundClosure,
  deleteGroundClosure,
  reopenGroundClosureSlot,
} = require("../controllers/groundClosureController");

const { protect, ownerOnly } = require("../middleware/authMiddleware");

// Customer booking routes
router.get("/availability", protect, checkAvailability);
router.post("/", protect, createBooking);
router.get("/my", protect, getMyBookings);
router.patch("/:id/cancel", protect, cancelBooking);

// Owner booking routes
router.get("/owner", protect, ownerOnly, getOwnerBookings);

router.post(
  "/owner/manual",
  protect,
  ownerOnly,
  createManualBooking
);

router.patch(
  "/owner/:id/status",
  protect,
  ownerOnly,
  updateOwnerBookingStatus
);

router.patch(
  "/owner/:id/complete",
  protect,
  ownerOnly,
  completeOwnerBooking
);

// Owner cancels a confirmed booking
router.patch(
  "/owner/:id/cancel",
  protect,
  ownerOnly,
  cancelOwnerBooking
);

// Owner venue closure routes
router.get(
  "/owner/closures/:venueId",
  protect,
  ownerOnly,
  getGroundClosures
);

router.post(
  "/owner/closures",
  protect,
  ownerOnly,
  createGroundClosure
);

router.delete(
  "/owner/closures/:id",
  protect,
  ownerOnly,
  deleteGroundClosure
);

router.patch(
  "/owner/closures/:id/slot",
  protect,
  ownerOnly,
  reopenGroundClosureSlot
);

module.exports = router;
