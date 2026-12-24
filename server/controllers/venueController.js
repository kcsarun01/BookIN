
const Venue = require("../models/Venue");
const User = require("../models/User");
const fs = require("fs");
const path = require("path");

// ==========================================
// CREATE VENUE
// ==========================================

const createVenue = async (req, res) => {
  try {
    const {
      name,
      sport,
      pricePerHour,
      facilities,
      description,
      location,
      address,
      phone,
      email,
    } = req.body;

    if (!req.file) {
      return res.status(400).json({
        message: "Please upload a venue image.",
      });
    }

    const requiredFields = {
      name,
      sport,
      location,
      address,
      phone,
      email,
      description,
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (typeof value !== "string" || !value.trim()) {
        return res.status(400).json({
          message: `${field} is required. Please complete all venue information.`,
        });
      }
    }

    const price = Number(pricePerHour);

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({
        message: "Please provide a valid hourly price greater than zero.",
      });
    }

    const venueFacilities = Array.isArray(facilities)
      ? facilities.map((item) => String(item).trim()).filter(Boolean)
      : typeof facilities === "string"
        ? facilities.split(",").map((item) => item.trim()).filter(Boolean)
        : [];

    if (!venueFacilities.length) {
      return res.status(400).json({
        message: "Please provide at least one venue facility.",
      });
    }

    const phoneDigits = phone.replace(/\D/g, "");

    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      return res.status(400).json({
        message: "Please provide a valid contact number.",
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
      return res.status(400).json({
        message: "Please provide a valid business email address.",
      });
    }

    if (
      req.user.role === "owner" &&
      req.user.ownerStatus !== "approved"
    ) {
      return res.status(403).json({
        message: "Your owner account is not approved.",
      });
    }

    const imageUrl = `${req.protocol}://${req.get("host")}/uploads/venues/${req.file.filename}`;

    const venue = await Venue.create({
      owner: req.user._id,
      name: name.trim(),
      sport: sport.trim(),
      pricePerHour: price,
      facilities: venueFacilities,
      description: description.trim(),
      location: location.trim(),
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      image: imageUrl,
      images: [imageUrl],
      approvalStatus: "pending",
      isSuspended: false,
    });

    if (req.user.role === "customer") {
      await User.findByIdAndUpdate(req.user._id, {
        ownerStatus: "pending",
      });
    }

    return res.status(201).json({
      message: "Venue registered successfully. Waiting for admin approval.",
      venue,
    });
  } catch (error) {
    console.error("Create venue error:", error);

    return res.status(500).json({
      message: "Failed to register venue",
      error: error.message,
    });
  }
};

// ==========================================
// GET MY VENUES
// ==========================================

const getMyVenues = async (req, res) => {
  try {
    const venues = await Venue.find({
      owner: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      total: venues.length,
      venues,
    });
  } catch (error) {
    console.error("Get my venues error:", error);

    return res.status(500).json({
      message: "Failed to fetch your venues",
      error: error.message,
    });
  }
};

// ==========================================
// GET APPROVED AND ACTIVE VENUES
// ==========================================

const getApprovedVenues = async (req, res) => {
  try {
    const filter = {
      approvalStatus: "approved",
      isSuspended: { $ne: true },
      name: { $exists: true, $nin: ["", null] },
      sport: { $exists: true, $nin: ["", null] },
      location: { $exists: true, $nin: ["", null] },
      address: { $exists: true, $nin: ["", null] },
      phone: { $exists: true, $nin: ["", null] },
      email: { $exists: true, $nin: ["", null] },
      description: { $exists: true, $nin: ["", null] },
      image: { $exists: true, $nin: ["", null] },
      pricePerHour: { $gt: 0 },
      facilities: { $exists: true, $ne: [] },
    };

    if (req.query.location) {
      filter.location = {
        $regex: req.query.location,
        $options: "i",
      };
    }

    const venues = await Venue.find(filter)
      .populate("owner", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      total: venues.length,
      venues,
    });
  } catch (error) {
    console.error("Get approved venues error:", error);

    return res.status(500).json({
      message: "Failed to fetch venues",
      error: error.message,
    });
  }
};

// ==========================================
// GET ONE VENUE
// ==========================================

const getVenueById = async (req, res) => {
  try {
    const venue = await Venue.findById(req.params.id)
      .populate("owner", "name");

    if (!venue) {
      return res.status(404).json({
        message: "Venue not found",
      });
    }

    const isOwner =
      req.user &&
      req.user.role === "owner" &&
      venue.owner?._id.toString() === req.user._id.toString();

    const isAdmin =
      req.user && req.user.role === "admin";

    if (
      (
        venue.approvalStatus !== "approved" ||
        venue.isSuspended === true
      ) &&
      !isOwner &&
      !isAdmin
    ) {
      return res.status(404).json({
        message: "Venue not found",
      });
    }

    return res.status(200).json({ venue });
  } catch (error) {
    console.error("Get venue error:", error);

    return res.status(500).json({
      message: "Failed to fetch venue",
      error: error.message,
    });
  }
};

// ==========================================
// ADMIN: GET ALL VENUES
// ==========================================

const getAllVenues = async (req, res) => {
  try {
    const venues = await Venue.find()
      .populate("owner", "name email phone")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      total: venues.length,
      venues,
    });
  } catch (error) {
    console.error("Get all venues error:", error);

    return res.status(500).json({
      message: "Failed to fetch all venues",
      error: error.message,
    });
  }
};

// ==========================================
// ADMIN: APPROVE OR REJECT VENUE
// ==========================================

const updateVenueStatus = async (req, res) => {
  try {
    const { approvalStatus, adminRemarks } = req.body;

    const allowedStatuses = [
      "pending",
      "approved",
      "rejected",
    ];

    if (!allowedStatuses.includes(approvalStatus)) {
      return res.status(400).json({
        message: "Invalid venue approval status",
      });
    }

    const venue = await Venue.findById(req.params.id);

    if (!venue) {
      return res.status(404).json({
        message: "Venue not found",
      });
    }

    if (approvalStatus === "approved") {
      const requiredVenueFields = [
        venue.name,
        venue.sport,
        venue.location,
        venue.address,
        venue.phone,
        venue.email,
        venue.description,
        venue.image,
      ];

      const hasAllRequiredFields = requiredVenueFields.every(
        (value) =>
          typeof value === "string" &&
          value.trim() !== ""
      );

      const hasValidPrice =
        venue.pricePerHour !== null &&
        venue.pricePerHour !== undefined &&
        Number.isFinite(Number(venue.pricePerHour)) &&
        Number(venue.pricePerHour) > 0;

      const hasFacilities =
        Array.isArray(venue.facilities) &&
        venue.facilities.some(
          (facility) =>
            typeof facility === "string" &&
            facility.trim() !== ""
        );

      const phoneDigits = String(venue.phone || "").replace(
        /\D/g,
        ""
      );

      const hasValidPhone =
        phoneDigits.length >= 7 &&
        phoneDigits.length <= 15;

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      const hasValidEmail =
        typeof venue.email === "string" &&
        emailPattern.test(venue.email.trim());

      let hasValidImage = false;

      try {
        const imageUrl = new URL(venue.image);
        hasValidImage = ["http:", "https:"].includes(
          imageUrl.protocol
        );
      } catch {
        hasValidImage = false;
      }

      if (
        !hasAllRequiredFields ||
        !hasValidPrice ||
        !hasFacilities ||
        !hasValidPhone ||
        !hasValidEmail ||
        !hasValidImage
      ) {
        return res.status(400).json({
          message:
            "This venue cannot be approved because some required information is missing or invalid. Please complete all venue details first.",
        });
      }
    }

    const updateData = { approvalStatus };

    if (adminRemarks !== undefined) {
      updateData.adminRemarks = adminRemarks;
    }

    const updatedVenue = await Venue.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (approvalStatus === "approved") {
      await User.findByIdAndUpdate(venue.owner, {
        $set: {
          role: "owner",
          ownerStatus: "approved",
        },
      });
    }

    if (approvalStatus === "rejected") {
      const otherApprovedVenue = await Venue.findOne({
        owner: venue.owner,
        approvalStatus: "approved",
        _id: { $ne: venue._id },
      });

      if (!otherApprovedVenue) {
        const user = await User.findById(venue.owner);

        if (user && user.role === "customer") {
          user.ownerStatus = "rejected";
          await user.save();
        }
      }
    }

    return res.status(200).json({
      message: `Venue ${approvalStatus} successfully`,
      venue: updatedVenue,
    });
  } catch (error) {
    console.error("Update venue status error:", error);

    return res.status(500).json({
      message: error.message || "Failed to update venue status",
    });
  }
};

// ==========================================
// ADMIN: SUSPEND OR REACTIVATE VENUE
// ==========================================

const setVenueSuspension = async (req, res) => {
  try {
    const { isSuspended } = req.body;

    if (typeof isSuspended !== "boolean") {
      return res.status(400).json({
        message: "Please provide isSuspended as true or false",
      });
    }

    const venue = await Venue.findById(req.params.id);

    if (!venue) {
      return res.status(404).json({
        message: "Venue not found",
      });
    }

    if (venue.approvalStatus !== "approved") {
      return res.status(400).json({
        message: "Only approved venues can be suspended or reactivated",
      });
    }

    const updatedVenue = await Venue.findByIdAndUpdate(
      req.params.id,
      { $set: { isSuspended } },
      { new: true }
    );

    return res.status(200).json({
      message: isSuspended
        ? "Venue suspended successfully"
        : "Venue reactivated successfully",
      venue: updatedVenue,
    });
  } catch (error) {
    console.error("Set venue suspension error:", error);

    return res.status(500).json({
      message: "Failed to update venue suspension",
      error: error.message,
    });
  }
};

// ==========================================
// UPDATE VENUE DETAILS
// ==========================================

const updateVenue = async (req, res) => {
  try {
    const venue = await Venue.findById(req.params.id);

    if (!venue) {
      return res.status(404).json({
        message: "Venue not found.",
      });
    }

    const isOwner =
      venue.owner.toString() === req.user._id.toString();

    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "You are not authorised to update this venue.",
      });
    }

    const {
      name,
      sport,
      location,
      address,
      phone,
      email,
      description,
      pricePerHour,
      facilities,
    } = req.body;

    const requiredFields = {
      name,
      sport,
      location,
      address,
      phone,
      email,
      description,
    };

    for (const [field, value] of Object.entries(requiredFields)) {
      if (typeof value !== "string" || !value.trim()) {
        return res.status(400).json({
          message: `${field} is required.`,
        });
      }
    }

    const price = Number(pricePerHour);

    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({
        message: "Please provide a valid hourly price.",
      });
    }

    const phoneDigits = phone.replace(/\D/g, "");

    if (phoneDigits.length < 7 || phoneDigits.length > 15) {
      return res.status(400).json({
        message: "Please provide a valid contact number.",
      });
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
      return res.status(400).json({
        message: "Please provide a valid email address.",
      });
    }

    const venueFacilities = Array.isArray(facilities)
      ? facilities.map((item) => String(item).trim()).filter(Boolean)
      : typeof facilities === "string"
        ? facilities.split(",").map((item) => item.trim()).filter(Boolean)
        : [];

    if (!venueFacilities.length) {
      return res.status(400).json({
        message: "Please provide at least one facility.",
      });
    }

    // Keep support for the existing single-image update.
    if (req.file) {
      const imageUrl = `${req.protocol}://${req.get("host")}/uploads/venues/${req.file.filename}`;

      venue.image = imageUrl;

      venue.images = [
        imageUrl,
        ...(venue.images || []).filter(
          (photo) => photo !== imageUrl
        ),
      ];
    }

    venue.name = name.trim();
    venue.sport = sport.trim();
    venue.location = location.trim();
    venue.address = address.trim();
    venue.phone = phone.trim();
    venue.email = email.trim();
    venue.description = description.trim();
    venue.pricePerHour = price;
    venue.facilities = venueFacilities;

    await venue.save();

    return res.status(200).json({
      message: "Venue updated successfully.",
      venue,
    });
  } catch (error) {
    console.error("Update venue error:", error);

    return res.status(500).json({
      message: "Failed to update venue.",
      error: error.message,
    });
  }
};

// ==========================================
// OWNER / ADMIN: MANAGE VENUE PHOTOS
// ==========================================


const manageVenuePhotos = async (req, res) => {
  try {
    const venue = await Venue.findById(req.params.id);

    if (!venue) {
      return res.status(404).json({
        message: "Venue not found.",
      });
    }

    const isOwner =
      venue.owner.toString() === req.user._id.toString();

    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        message: "You are not authorised to manage these photos.",
      });
    }

    venue.images = venue.images || [];

    // ==========================================
    // UPLOAD MULTIPLE PHOTOS
    // ==========================================

    if (req.method === "POST") {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          message: "Please select at least one image.",
        });
      }

      if (venue.images.length + req.files.length > 10) {
        return res.status(400).json({
          message: "A venue can have a maximum of 10 photos.",
        });
      }

      const newImages = req.files.map(
        (file) =>
          `${req.protocol}://${req.get("host")}/uploads/venues/${file.filename}`
      );

      venue.images = [...venue.images, ...newImages];

      if (!venue.image) {
        venue.image = newImages[0];
      }

      await venue.save();

      return res.status(200).json({
        message: "Venue photos uploaded successfully.",
        venue,
      });
    }

    // ==========================================
    // DELETE INDIVIDUAL PHOTO
    // ==========================================

    if (req.method === "DELETE") {
      const { image } = req.body;

      if (!image || !venue.images.includes(image)) {
        return res.status(404).json({
          message: "Photo not found in this venue.",
        });
      }

      if (venue.images.length <= 1) {
        return res.status(400).json({
          message: "A venue must have at least one photo.",
        });
      }

      venue.images = venue.images.filter(
        (photo) => photo !== image
      );

      if (venue.image === image) {
        venue.image = venue.images[0];
      }

      await venue.save();

      // Remove the local image file
      try {
        const parsedUrl = new URL(image);
        const filename = path.basename(parsedUrl.pathname);

        if (
          parsedUrl.pathname.startsWith("/uploads/venues/") &&
          filename !== "." &&
          filename !== ".."
        ) {
          const imagePath = path.join(
            __dirname,
            "../uploads/venues",
            filename
          );

          await fs.promises.unlink(imagePath).catch((error) => {
            if (error.code !== "ENOENT") {
              console.error("Image deletion error:", error);
            }
          });
        }
      } catch (error) {
        console.error("Photo cleanup error:", error);
      }

      return res.status(200).json({
        message: "Photo deleted successfully.",
        venue,
      });
    }

    // ==========================================
    // CHANGE COVER PHOTO
    // ==========================================

    if (req.method === "PATCH") {
      const { action, image } = req.body;

      if (action !== "cover") {
        return res.status(400).json({
          message: "Invalid photo action.",
        });
      }

      if (!image || !venue.images.includes(image)) {
        return res.status(404).json({
          message: "Photo not found in this venue.",
        });
      }

      venue.image = image;

      await venue.save();

      return res.status(200).json({
        message: "Cover photo updated successfully.",
        venue,
      });
    }

    return res.status(405).json({
      message: "Method not allowed.",
    });
  } catch (error) {
    console.error("Manage venue photos error:", error);

    return res.status(500).json({
      message: "Failed to manage venue photos.",
      error: error.message,
    });
  }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  createVenue,
  getMyVenues,
  getApprovedVenues,
  getVenueById,
  getAllVenues,
  updateVenueStatus,
  setVenueSuspension,
  updateVenue,
  manageVenuePhotos,
};
