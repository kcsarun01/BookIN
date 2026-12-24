
const mongoose = require("mongoose");

// ==========================================
// DAILY OPERATING SCHEDULE
// ==========================================

const dayScheduleSchema = new mongoose.Schema(
  {
    isOpen: {
      type: Boolean,
      default: true,
    },
    openingTime: {
      type: String,
      default: "06:00",
    },
    closingTime: {
      type: String,
      default: "22:00",
    },
  },
  { _id: false }
);

// ==========================================
// VENUE SCHEMA
// ==========================================

const venueSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    name: {
      type: String,
      required: [true, "Venue name is required"],
      trim: true,
    },

    sport: {
      type: String,
      enum: [
        "Football",
        "Futsal",
        "Cricket",
        "Basketball",
        "Badminton",
        "Volleyball",
        "Pickleball",
      ],
      required: [true, "Sport type is required"],
    },

    pricePerHour: {
      type: Number,
      required: [true, "Hourly price is required"],
      min: [1, "Hourly price must be greater than zero"],
    },

    facilities: {
      type: [
        {
          type: String,
          trim: true,
          required: true,
        },
      ],
      required: true,
      validate: {
        validator: function (value) {
          return (
            Array.isArray(value) &&
            value.length > 0 &&
            value.every((item) => item.trim() !== "")
          );
        },
        message: "At least one venue facility is required",
      },
    },

    description: {
      type: String,
      required: [true, "Venue description is required"],
      trim: true,
    },

    location: {
      type: String,
      required: [true, "Venue location is required"],
      trim: true,
    },

    address: {
      type: String,
      required: [true, "Full venue address is required"],
      trim: true,
    },

    phone: {
      type: String,
      required: [true, "Contact number is required"],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Business email is required"],
      lowercase: true,
      trim: true,
    },

    image: {
      type: String,
      required: [true, "Venue image URL is required"],
      trim: true,
    },

    images: {
      type: [String],
      default: [],
    },

    // ======================================
    // OPERATING HOURS
    // ======================================

    openingTime: {
      type: String,
      default: "06:00",
    },

    closingTime: {
      type: String,
      default: "22:00",
    },

    weeklySchedule: {
      monday: {
        type: dayScheduleSchema,
        default: () => ({}),
      },
      tuesday: {
        type: dayScheduleSchema,
        default: () => ({}),
      },
      wednesday: {
        type: dayScheduleSchema,
        default: () => ({}),
      },
      thursday: {
        type: dayScheduleSchema,
        default: () => ({}),
      },
      friday: {
        type: dayScheduleSchema,
        default: () => ({}),
      },
      saturday: {
        type: dayScheduleSchema,
        default: () => ({}),
      },
      sunday: {
        type: dayScheduleSchema,
        default: () => ({}),
      },
    },

    // ======================================
    // AVAILABILITY
    // ======================================

    isAvailable: {
      type: Boolean,
      default: true,
    },

    // ======================================
    // ADMIN APPROVAL
    // ======================================

    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },

    isSuspended: {
      type: Boolean,
      default: false,
    },

    adminRemarks: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// ==========================================
// EXPORT MODEL
// ==========================================

module.exports = mongoose.model("Venue", venueSchema);
