
const express = require("express");
const router = express.Router();

const {
  getAllAppointments,
  updateAppointmentStatus,
  getAllCustomers,
  getAllOwners,
  updateOwnerStatus,
  updateAccountStatus,
} = require("../controllers/adminController");

const { protect } = require("../middleware/authMiddleware");
const { admin } = require("../middleware/adminMiddleware");

// All routes require administrator access

// Booking management
router.get("/appointments", protect, admin, getAllAppointments);
router.patch("/appointments/:id", protect, admin, updateAppointmentStatus);

// Customer management
router.get("/customers", protect, admin, getAllCustomers);

// Owner management
router.get("/owners", protect, admin, getAllOwners);

router.patch("/owners/:id/status", protect, admin, updateOwnerStatus);

// Account suspension and reactivation
router.patch("/users/:id/status", protect, admin, updateAccountStatus);

module.exports = router;
