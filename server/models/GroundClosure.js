
const mongoose = require("mongoose");

const groundClosureSchema = new mongoose.Schema(
  {
    venue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Venue",
      required: true,
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    closureDate: {
      type: String,
      required: true,
    },

    startTime: {
      type: String,
      default: null,
    },

    endTime: {
      type: String,
      default: null,
    },

    reason: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

groundClosureSchema.index({
  venue: 1,
  closureDate: 1,
  startTime: 1,
});

module.exports = mongoose.model(
  "GroundClosure",
  groundClosureSchema
);
