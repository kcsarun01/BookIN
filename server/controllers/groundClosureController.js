
const GroundClosure = require("../models/GroundClosure");
const Booking = require("../models/Booking");
const Venue = require("../models/Venue");

// Check whether the venue belongs to the logged-in owner
const getOwnerVenue = async (venueId, ownerId) => {
  const venue = await Venue.findOne({
    _id: venueId,
    owner: ownerId,
    approvalStatus: "approved",
    isSuspended: { $ne: true }
  });

  return venue;
};

// Get all closures for a venue
const getGroundClosures = async (req, res) => {
  try {
    const { venueId } = req.params;

    const venue = await getOwnerVenue(venueId, req.user._id);

    if (!venue) {
      return res.status(404).json({
        message: "Venue not found or you do not have permission."
      });
    }

    const closures = await GroundClosure.find({
      venue: venueId,
      owner: req.user._id
    }).sort({ closureDate: 1, startTime: 1 });

    return res.status(200).json({
      total: closures.length,
      closures
    });
  } catch (error) {
    console.error("Get venue closures error:", error);
    return res.status(500).json({
      message: "Failed to fetch venue closures."
    });
  }
};

// Create a full-day or time-slot closure
const createGroundClosure = async (req, res) => {
  try {
    const {
      venueId,
      closureDate,
      startTime,
      endTime,
      reason
    } = req.body;

    if (!venueId || !closureDate) {
      return res.status(400).json({
        message: "Venue and closure date are required."
      });
    }

    const venue = await getOwnerVenue(venueId, req.user._id);

    if (!venue) {
      return res.status(404).json({
        message: "Venue not found or you do not have permission."
      });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(closureDate)) {
      return res.status(400).json({
        message: "Invalid closure date."
      });
    }

    const parsedDate = new Date(`${closureDate}T00:00:00+05:45`);

    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== closureDate
    ) {
      return res.status(400).json({
        message: "Invalid closure date."
      });
    }

    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kathmandu",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());

    if (closureDate < today) {
      return res.status(400).json({
        message: "You cannot close a past date."
      });
    }

    const hasStartTime = Boolean(startTime);
    const hasEndTime = Boolean(endTime);

    if (hasStartTime !== hasEndTime) {
      return res.status(400).json({
        message: "Both start time and end time are required."
      });
    }

    if (hasStartTime) {
      if (
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)
      ) {
        return res.status(400).json({
          message: "Invalid time format."
        });
      }

      const toMinutes = (time) => {
        const [hours, minutes] = time.split(":").map(Number);
        return hours * 60 + minutes;
      };

      const closureStart = toMinutes(startTime);
      const closureEnd = toMinutes(endTime);

      if (
        closureStart < 360 ||
        closureEnd > 1260 ||
        closureStart >= closureEnd
      ) {
        return res.status(400).json({
          message: "Closure must be between 06:00 AM and 09:00 PM."
        });
      }
    }

    const bookingQuery = {
      venue: venueId,
      bookingDate: closureDate,
      status: { $in: ["pending", "confirmed"] }
    };

    if (hasStartTime) {
      bookingQuery.startTime = { $lt: endTime };
      bookingQuery.endTime = { $gt: startTime };
    }

    const existingBooking = await Booking.findOne(bookingQuery);

    if (existingBooking) {
      return res.status(409).json({
        message: hasStartTime
          ? "This time cannot be closed because a booking already exists."
          : "This date cannot be closed because bookings already exist."
      });
    }

    const existingClosures = await GroundClosure.find({
      venue: venueId,
      closureDate,
      owner: req.user._id
    });

    const overlaps = existingClosures.some((closure) => {
      if (!closure.startTime || !closure.endTime) return true;
      if (!hasStartTime) return true;

      return startTime < closure.endTime &&
        endTime > closure.startTime;
    });

    if (overlaps) {
      return res.status(409).json({
        message: "This date or time is already closed."
      });
    }

    const closure = await GroundClosure.create({
      venue: venueId,
      owner: req.user._id,
      closureDate,
      startTime: hasStartTime ? startTime : null,
      endTime: hasEndTime ? endTime : null,
      reason: reason || ""
    });

    return res.status(201).json({
      message: "Venue closure created successfully.",
      closure
    });
  } catch (error) {
    console.error("Create venue closure error:", error);
    return res.status(500).json({
      message: "Failed to create venue closure."
    });
  }
};

// Remove an entire closure
const deleteGroundClosure = async (req, res) => {
  try {
    const closure = await GroundClosure.findOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!closure) {
      return res.status(404).json({
        message: "Closure not found or you do not have permission."
      });
    }

    await closure.deleteOne();

    return res.status(200).json({
      message: "Venue closure removed successfully."
    });
  } catch (error) {
    console.error("Delete venue closure error:", error);
    return res.status(500).json({
      message: "Failed to remove venue closure."
    });
  }
};

// Reopen one hourly slot inside a closure
const reopenGroundClosureSlot = async (req, res) => {
  try {
    const { startTime, endTime } = req.body;

    if (!startTime || !endTime) {
      return res.status(400).json({
        message: "Start time and end time are required."
      });
    }

    const closure = await GroundClosure.findOne({
      _id: req.params.id,
      owner: req.user._id
    });

    if (!closure) {
      return res.status(404).json({
        message: "Availability closure not found."
      });
    }

    const toMinutes = (time) => {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
      const [hour, minute] = time.split(":").map(Number);
      return hour * 60 + minute;
    };

    const start = toMinutes(startTime);
    const end = toMinutes(endTime);

    const closureStart = closure.startTime
      ? toMinutes(closure.startTime)
      : 360;

    const closureEnd = closure.endTime
      ? toMinutes(closure.endTime)
      : 1260;

    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      end - start !== 60 ||
      start < closureStart ||
      end > closureEnd
    ) {
      return res.status(400).json({
        message: "Invalid time slot for this closure."
      });
    }

    const booking = await Booking.findOne({
      venue: closure.venue,
      bookingDate: closure.closureDate,
      status: { $in: ["pending", "confirmed"] },
      startTime: { $lt: endTime },
      endTime: { $gt: startTime }
    });

    if (booking) {
      return res.status(400).json({
        message: "This time slot has a customer booking."
      });
    }

    const remainingClosures = [];

    if (closureStart < start) {
      remainingClosures.push({
        startTime: closure.startTime || "06:00",
        endTime: startTime
      });
    }

    if (end < closureEnd) {
      remainingClosures.push({
        startTime: endTime,
        endTime: closure.endTime || "21:00"
      });
    }

    await GroundClosure.deleteOne({ _id: closure._id });

    if (remainingClosures.length) {
      await GroundClosure.insertMany(
        remainingClosures.map((range) => ({
          venue: closure.venue,
          owner: closure.owner,
          closureDate: closure.closureDate,
          startTime: range.startTime,
          endTime: range.endTime,
          reason: closure.reason
        }))
      );
    }

    return res.status(200).json({
      message: "Time slot reopened successfully."
    });
  } catch (error) {
    console.error("Reopen venue closure slot error:", error);
    return res.status(500).json({
      message: "Unable to reopen this time slot."
    });
  }
};

module.exports = {
  getGroundClosures,
  createGroundClosure,
  deleteGroundClosure,
  reopenGroundClosureSlot
};
