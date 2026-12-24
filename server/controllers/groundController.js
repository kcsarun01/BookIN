
const Ground = require("../models/Ground");
const Booking = require("../models/Booking");
const Venue = require("../models/Venue");

// Get grounds belonging to approved and active venues
const getAllGrounds = async (req, res) => {
  try {
    const venues = await Venue.find({
      approvalStatus: "approved",
      isSuspended: { $ne: true }
    }).select("_id");

    const venueIds = venues.map((venue) => venue._id);

    const grounds = await Ground.find({
      venue: { $in: venueIds },
      isAvailable: true
    })
      .populate("venue", "name location address image sport pricePerHour")
      .sort({ createdAt: -1 });

    res.status(200).json({
      total: grounds.length,
      grounds
    });
  } catch (error) {
    console.error("Get grounds error:", error);
    res.status(500).json({
      message: "Failed to fetch grounds."
    });
  }
};

// Get one ground by ID
const getGroundById = async (req, res) => {
  try {
    const ground = await Ground.findById(req.params.id)
      .populate(
        "venue",
        "name location address owner approvalStatus isSuspended"
      );

    if (!ground) {
      return res.status(404).json({
        message: "Ground not found."
      });
    }

    const isAdmin = req.user?.role === "admin";

    const isOwner =
      req.user?.role === "owner" &&
      ground.venue?.owner?.toString() === req.user._id.toString();

    const venueActive =
      ground.venue?.approvalStatus === "approved" &&
      ground.venue?.isSuspended !== true;

    if (!venueActive && !isAdmin && !isOwner) {
      return res.status(404).json({
        message: "Ground not found."
      });
    }

    if (!ground.isAvailable && !isAdmin && !isOwner) {
      return res.status(404).json({
        message: "Ground not found."
      });
    }

    res.status(200).json(ground);
  } catch (error) {
    console.error("Get ground error:", error);
    res.status(400).json({
      message: "Invalid ground ID."
    });
  }
};

// Owner or admin creates a ground
const createGround = async (req, res) => {
  try {
    const {
      venueId,
      name,
      sport,
      location,
      description,
      pricePerHour,
      image,
      images,
      facilities
    } = req.body;

    if (!venueId) {
      return res.status(400).json({
        message: "Please provide a venue ID."
      });
    }

    const venue = await Venue.findById(venueId);

    if (!venue) {
      return res.status(404).json({
        message: "Venue not found."
      });
    }

    if (req.user.role === "owner") {
      if (venue.owner.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          message: "You can only manage your own venues."
        });
      }

      if (
        venue.approvalStatus !== "approved" ||
        venue.isSuspended
      ) {
        return res.status(403).json({
          message: "Your venue must be approved and active."
        });
      }
    }

    const existingGround = await Ground.findOne({
      venue: venue._id
    });

    if (existingGround) {
      return res.status(400).json({
        message: "This venue already has its one ground registered."
      });
    }

    const photoList = Array.isArray(images)
      ? images.filter((photo) => typeof photo === "string" && photo.trim())
      : [];

    const mainImage = image || photoList[0] || venue.image || "";

    const ground = await Ground.create({
      venue: venue._id,
      name: name || venue.name,
      sport: sport || venue.sport,
      location: location || venue.location,
      description: description || venue.description || venue.name,
      pricePerHour: pricePerHour ?? venue.pricePerHour,
      image: mainImage,
      images: photoList.length ? photoList : mainImage ? [mainImage] : [],
      facilities: facilities || venue.facilities || []
    });

    res.status(201).json({
      message: "Ground created successfully.",
      ground
    });
  } catch (error) {
    console.error("Create ground error:", error);
    res.status(400).json({
      message: error.message
    });
  }
};

// Verify that the current owner can manage this ground
const verifyGroundOwner = async (ground, user) => {
  if (user.role === "admin") {
    return { allowed: true, venue: null };
  }

  if (user.role !== "owner") {
    return { allowed: false, venue: null };
  }

  const venue = await Venue.findOne({
    _id: ground.venue,
    owner: user._id
  });

  if (!venue) {
    return { allowed: false, venue: null };
  }

  if (
    venue.approvalStatus !== "approved" ||
    venue.isSuspended
  ) {
    return { allowed: false, venue };
  }

  return { allowed: true, venue };
};

// Owner or admin updates ground details
const updateGround = async (req, res) => {
  try {
    const ground = await Ground.findById(req.params.id);

    if (!ground) {
      return res.status(404).json({
        message: "Ground not found."
      });
    }

    const permission = await verifyGroundOwner(ground, req.user);

    if (!permission.allowed) {
      return res.status(403).json({
        message: "You cannot update this ground."
      });
    }

    const allowedFields = [
      "name",
      "sport",
      "location",
      "description",
      "pricePerHour",
      "image",
      "images",
      "facilities",
      "isAvailable",
      "weeklySchedule"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (updates.pricePerHour !== undefined) {
      const price = Number(updates.pricePerHour);

      if (!Number.isFinite(price) || price < 1) {
        return res.status(400).json({
          message: "Price must be a positive number."
        });
      }

      updates.pricePerHour = price;
    }

    if (updates.images !== undefined) {
      if (
        !Array.isArray(updates.images) ||
        updates.images.some(
          (photo) => typeof photo !== "string" || !photo.trim()
        )
      ) {
        return res.status(400).json({
          message: "Images must be an array of valid photo URLs."
        });
      }
    }

    if (updates.image !== undefined && typeof updates.image !== "string") {
      return res.status(400).json({
        message: "Main image must be a valid URL string."
      });
    }

    const updatedGround = await Ground.findByIdAndUpdate(
      req.params.id,
      updates,
      {
        new: true,
        runValidators: true
      }
    ).populate("venue", "name location");

    res.status(200).json({
      message: "Ground updated successfully.",
      ground: updatedGround
    });
  } catch (error) {
    console.error("Update ground error:", error);
    res.status(400).json({
      message: error.message
    });
  }
};

// Add, replace, delete or select ground photos
const manageGroundPhotos = async (req, res) => {
  try {
    const ground = await Ground.findById(req.params.id);

    if (!ground) {
      return res.status(404).json({
        message: "Ground not found."
      });
    }

    const permission = await verifyGroundOwner(ground, req.user);

    if (!permission.allowed) {
      return res.status(403).json({
        message: "You cannot manage photos for this ground."
      });
    }

    const { action, image, oldImage } = req.body;

    // Include the legacy main image if it is not yet in the gallery.
    let photos = [...(ground.images || [])];

    if (ground.image && !photos.includes(ground.image)) {
      photos.unshift(ground.image);
    }

    if (action === "add") {
      const newPhotos = Array.isArray(req.body.images)
        ? req.body.images
        : [image];

      const validPhotos = newPhotos.filter(
        (photo) =>
          typeof photo === "string" &&
          photo.trim().length > 0
      );

      if (!validPhotos.length) {
        return res.status(400).json({
          message: "Please provide at least one valid photo URL."
        });
      }

      photos = [...new Set([...photos, ...validPhotos])];
    } else if (action === "replace") {
      if (!oldImage || !image || typeof image !== "string") {
        return res.status(400).json({
          message: "Please provide the old and new photo URLs."
        });
      }

      const index = photos.indexOf(oldImage);

      if (index === -1) {
        return res.status(404).json({
          message: "Photo not found."
        });
      }

      photos[index] = image.trim();

      if (ground.image === oldImage) {
        ground.image = image.trim();
      }
    } else if (action === "delete") {
      if (!image) {
        return res.status(400).json({
          message: "Please provide the photo URL to delete."
        });
      }

      photos = photos.filter((photo) => photo !== image);

      if (ground.image === image) {
        ground.image = photos[0] || "";
      }
    } else if (action === "cover") {
      if (!image || !photos.includes(image)) {
        return res.status(400).json({
          message: "Select a photo that exists in your gallery."
        });
      }

      ground.image = image;
    } else {
      return res.status(400).json({
        message: "Invalid photo management action."
      });
    }

    ground.images = photos;

    // Keep the main image synchronized with the first gallery photo
    // if no cover image has been selected.
    if (!ground.image && photos.length > 0) {
      ground.image = photos[0];
    }

    await ground.save();
    // Keep the Venue cover image synchronized with the Ground cover image.
await Venue.updateOne(
  { _id: ground.venue },
  {
    $set: {
      image: ground.image || "",
    },
  }
);

    res.status(200).json({
      message: "Ground photos updated successfully.",
      image: ground.image,
      images: ground.images
    });
  } catch (error) {
    console.error("Manage ground photos error:", error);
    res.status(400).json({
      message: error.message || "Unable to manage ground photos."
    });
  }
};

// Owner or admin deletes a ground
const deleteGround = async (req, res) => {
  try {
    const ground = await Ground.findById(req.params.id);

    if (!ground) {
      return res.status(404).json({
        message: "Ground not found."
      });
    }

    const permission = await verifyGroundOwner(ground, req.user);

    if (!permission.allowed) {
      return res.status(403).json({
        message: "You cannot delete another owner's ground."
      });
    }

    const existingBookings = await Booking.exists({
      ground: ground._id
    });

    if (existingBookings) {
      return res.status(400).json({
        message: "This ground cannot be deleted because booking records exist. Mark it unavailable instead."
      });
    }

    await ground.deleteOne();

    res.status(200).json({
      message: "Ground deleted successfully."
    });
  } catch (error) {
    console.error("Delete ground error:", error);
    res.status(400).json({
      message: "Unable to delete ground."
    });
  }
};

module.exports = {
  getAllGrounds,
  getGroundById,
  createGround,
  updateGround,
  manageGroundPhotos,
  deleteGround
};
