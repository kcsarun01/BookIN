
const express = require("express");
const router = express.Router();

const {
  getAllGrounds,
  getGroundById,
  createGround,
  updateGround,
  manageGroundPhotos,
  deleteGround
} = require("../controllers/groundController");

const {
  protect,
  ownerOnly
} = require("../middleware/authMiddleware");

// Allow either an admin or an owner
const ownerOrAdmin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    return next();
  }

  return ownerOnly(req, res, next);
};

// Public routes
router.get("/", getAllGrounds);
router.get("/:id", getGroundById);

// Protected ground management routes
router.post("/", protect, ownerOrAdmin, createGround);
router.put("/:id", protect, ownerOrAdmin, updateGround);

// Ground photo management
router.patch("/:id/photos", protect, ownerOrAdmin, manageGroundPhotos);

// Delete ground
router.delete("/:id", protect, ownerOrAdmin, deleteGround);

module.exports = router;
