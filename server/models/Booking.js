const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: function () {
        return this.bookingType !== "manual";
      },
    },

    customerName: {
      type: String,
      trim: true,
      required: function () {
        return this.bookingType === "manual";
      },
    },

    customerPhone: {
      type: String,
      trim: true,
      required: function () {
        return this.bookingType === "manual";
      },
    },

    bookingType: {
      type: String,
      enum: ["online", "manual"],
      default: "online",
    },

    venue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Venue",
      required: true,
    },

    bookingDate: {
      type: String,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
    },

    endTime: {
      type: String,
      required: true,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "rejected",
        "cancelled",
        "completed",
      ],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Booking", bookingSchema);