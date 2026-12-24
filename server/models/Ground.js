
const mongoose = require("mongoose");

const dayScheduleSchema = new mongoose.Schema(
  {
    isOpen: {
      type: Boolean,
      default: true
    },
    openingTime: {
      type: String,
      default: "06:00"
    },
    closingTime: {
      type: String,
      default: "22:00"
    }
  },
  { _id: false }
);

const groundSchema = new mongoose.Schema(
  {
    venue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Venue",
      required: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    sport: {
      type: String,
      required: true,
      enum: [
        "Football",
        "Futsal",
        "Cricket",
        "Basketball",
        "Badminton",
        "Volleyball",
        "Pickleball"
      ]
    },

    location: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    pricePerHour: {
      type: Number,
      required: true,
      min: 0
    },

    // Main cover photo (kept for existing frontend compatibility).
    image: {
      type: String,
      default: ""
    },

    // Additional ground gallery photos.
    images: {
      type: [String],
      default: []
    },

    facilities: {
      type: [String],
      default: []
    },

    openingTime: {
      type: String,
      default: "06:00"
    },

    closingTime: {
      type: String,
      default: "22:00"
    },

    weeklySchedule: {
      monday: { type: dayScheduleSchema, default: () => ({}) },
      tuesday: { type: dayScheduleSchema, default: () => ({}) },
      wednesday: { type: dayScheduleSchema, default: () => ({}) },
      thursday: { type: dayScheduleSchema, default: () => ({}) },
      friday: { type: dayScheduleSchema, default: () => ({}) },
      saturday: { type: dayScheduleSchema, default: () => ({}) },
      sunday: { type: dayScheduleSchema, default: () => ({}) }
    },

    isAvailable: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Ground", groundSchema);
