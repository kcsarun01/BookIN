
const Booking = require("../models/Booking");
const GroundClosure = require("../models/GroundClosure");
const Venue = require("../models/Venue");

const OPENING_TIME = "06:00";
const CLOSING_TIME = "21:00";

// Get current date and time in Nepal
const getNepalDateTime = () => {
  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const values = {};

  parts.forEach((part) => {
    values[part.type] = part.value;
  });

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
};

const convertTimeToMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

// Validate operating hours
const validateOperatingHours = (startTime, endTime) => {
  const start = convertTimeToMinutes(startTime);
  const end = convertTimeToMinutes(endTime);

  return (
    start >= convertTimeToMinutes(OPENING_TIME) &&
    end <= convertTimeToMinutes(CLOSING_TIME) &&
    end > start
  );
};

// Find overlapping venue closure
const findVenueClosure = async (
  venueId,
  bookingDate,
  startTime,
  endTime
) => {
  const query = {
    venue: venueId,
    closureDate: bookingDate,
  };

  if (!startTime || !endTime) {
    return GroundClosure.findOne(query);
  }

  query.$or = [
    { startTime: null },
    { endTime: null },
    {
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    },
  ];

  return GroundClosure.findOne(query);
};

// Get all venue IDs belonging to an owner
const getOwnerVenueIds = async (ownerId) => {
  const venues = await Venue.find({
    owner: ownerId,
  }).select("_id");

  return venues.map((venue) => venue._id);
};

// Find an approved and active venue
const getActiveVenue = async (venueId) => {
  return Venue.findOne({
    _id: venueId,
    approvalStatus: "approved",
    isSuspended: { $ne: true },
    isAvailable: { $ne: false },
  });
};

// Get the submitted venue ID.
// groundId is temporarily supported for old frontend requests.
const getSubmittedVenueId = (data) => {
  return data.venueId || data.groundId;
};

// Validate date and time
const validateBookingDateTime = (bookingDate, startTime, endTime) => {
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

  if (!datePattern.test(bookingDate)) {
    return "Invalid booking date.";
  }

  const selectedDate = new Date(`${bookingDate}T00:00:00.000Z`);

  if (
    Number.isNaN(selectedDate.getTime()) ||
    selectedDate.toISOString().slice(0, 10) !== bookingDate
  ) {
    return "Please select a valid booking date.";
  }

  if (!timePattern.test(startTime) || !timePattern.test(endTime)) {
    return "Invalid booking time.";
  }

  const start = convertTimeToMinutes(startTime);
  const end = convertTimeToMinutes(endTime);

  if (end <= start) {
    return "End time must be after start time.";
  }

  const now = getNepalDateTime();

  if (
    bookingDate < now.date ||
    (bookingDate === now.date && start <= now.minutes)
  ) {
    return "Please select a future booking time.";
  }

  return null;
};

// Check whether a venue slot is already booked
const findExistingBooking = async (
  venueId,
  bookingDate,
  startTime,
  endTime
) => {
  return Booking.findOne({
    venue: venueId,
    bookingDate,
    status: { $in: ["pending", "confirmed"] },
    startTime: { $lt: endTime },
    endTime: { $gt: startTime },
  });
};

// Create a customer booking
const createBooking = async (req, res) => {
  try {
    const { bookingDate, startTime, endTime } = req.body;
    const venueId = getSubmittedVenueId(req.body);

    if (!venueId || !bookingDate || !startTime || !endTime) {
      return res.status(400).json({
        message: "Please provide venue, date, start time and end time.",
      });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(venueId)) {
      return res.status(400).json({
        message: "Invalid venue ID.",
      });
    }

    const validationError = validateBookingDateTime(
      bookingDate,
      startTime,
      endTime
    );

    if (validationError) {
      return res.status(400).json({
        message: validationError,
      });
    }

    const venue = await getActiveVenue(venueId);

    if (!venue) {
      return res.status(404).json({
        message: "Venue not found or currently unavailable.",
      });
    }

    if (venue.owner.toString() === req.user.id.toString()) {
      return res.status(403).json({
        message: "You cannot book your own venue.",
      });
    }

    if (!validateOperatingHours(startTime, endTime)) {
      return res.status(400).json({
        message: "This venue operates from 06:00 AM to 09:00 PM.",
      });
    }

    const closure = await findVenueClosure(
      venueId,
      bookingDate,
      startTime,
      endTime
    );

    if (closure) {
      return res.status(409).json({
        message: "This venue is closed for the selected date or time.",
      });
    }

    const existingBooking = await findExistingBooking(
      venueId,
      bookingDate,
      startTime,
      endTime
    );

    if (existingBooking) {
      return res.status(409).json({
        message: "This venue is already booked during the selected time.",
      });
    }

    const duration =
      (convertTimeToMinutes(endTime) -
        convertTimeToMinutes(startTime)) / 60;

    const totalPrice = duration * venue.pricePerHour;

    const booking = await Booking.create({
      customer: req.user.id,
      venue: venueId,
      bookingDate,
      startTime,
      endTime,
      totalPrice,
      status: "pending",
      bookingType: "online",
    });

    return res.status(201).json({
      message: "Venue booked successfully. Waiting for owner confirmation.",
      booking,
    });
  } catch (error) {
    console.error("Create booking error:", error);

    return res.status(500).json({
      message: "Failed to create booking.",
      error: error.message,
    });
  }
};

// Get bookings belonging to logged-in customer
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      customer: req.user.id,
    })
      .populate("venue", "name sport location pricePerHour image")
      .sort({ createdAt: -1 });

    return res.status(200).json(bookings);
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch bookings.",
      error: error.message,
    });
  }
};

// Cancel a customer's booking
const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      customer: req.user.id,
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found.",
      });
    }

    if (
      ["cancelled", "completed", "rejected"].includes(booking.status)
    ) {
      return res.status(400).json({
        message: "This booking cannot be cancelled.",
      });
    }

    booking.status = "cancelled";
    await booking.save();

    return res.status(200).json({
      message: "Booking cancelled successfully.",
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to cancel booking.",
      error: error.message,
    });
  }
};

// Check venue availability
const checkAvailability = async (req, res) => {
  try {
    const { bookingDate, startTime, endTime } = req.query;
    const venueId = getSubmittedVenueId(req.query);

    if (!venueId || !bookingDate || !startTime || !endTime) {
      return res.status(400).json({
        message: "Please provide venue, date, start time and end time.",
      });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(venueId)) {
      return res.status(400).json({
        message: "Invalid venue ID.",
      });
    }

    const validationError = validateBookingDateTime(
      bookingDate,
      startTime,
      endTime
    );

    if (validationError) {
      return res.status(400).json({
        message: validationError,
      });
    }

    const venue = await getActiveVenue(venueId);

    if (!venue) {
      return res.status(200).json({
        available: false,
        message: "This venue is currently unavailable for booking.",
      });
    }

    if (venue.owner.toString() === req.user.id.toString()) {
      return res.status(403).json({
        message: "You cannot book your own venue.",
      });
    }

    if (!validateOperatingHours(startTime, endTime)) {
      return res.status(200).json({
        available: false,
        message: "This venue operates from 06:00 AM to 09:00 PM.",
      });
    }

    const closure = await findVenueClosure(
      venueId,
      bookingDate,
      startTime,
      endTime
    );

    if (closure) {
      return res.status(200).json({
        available: false,
        message: "This venue is closed for the selected date or time.",
      });
    }

    const existingBooking = await findExistingBooking(
      venueId,
      bookingDate,
      startTime,
      endTime
    );

    if (existingBooking) {
      return res.status(200).json({
        available: false,
        message: "This time slot is already booked.",
      });
    }

    return res.status(200).json({
      available: true,
      message: "This time slot is available!",
    });
  } catch (error) {
    console.error("Check availability error:", error);

    return res.status(500).json({
      message: "Unable to check availability.",
      error: error.message,
    });
  }
};

// Get bookings for all venues owned by the logged-in owner
const getOwnerBookings = async (req, res) => {
  try {
    const venueIds = await getOwnerVenueIds(req.user._id);

    const bookings = await Booking.find({
      venue: { $in: venueIds },
    })
      .populate("customer", "name email phone")
      .populate("venue", "name sport location pricePerHour")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      total: bookings.length,
      bookings,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to fetch owner bookings.",
      error: error.message,
    });
  }
};

// Owner accepts or rejects a pending booking
const updateOwnerBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["confirmed", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be confirmed or rejected.",
      });
    }

    const venueIds = await getOwnerVenueIds(req.user._id);

    const booking = await Booking.findOne({
      _id: req.params.id,
      venue: { $in: venueIds },
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found for your venues.",
      });
    }

    if (booking.status !== "pending") {
      return res.status(400).json({
        message: "Only pending bookings can be accepted or rejected.",
      });
    }

    booking.status = status;
    await booking.save();

    return res.status(200).json({
      message: `Booking ${status} successfully.`,
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to update booking status.",
      error: error.message,
    });
  }
};

// Owner completes a confirmed booking
const completeOwnerBooking = async (req, res) => {
  try {
    const venueIds = await getOwnerVenueIds(req.user._id);

    const booking = await Booking.findOne({
      _id: req.params.id,
      venue: { $in: venueIds },
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found for your venues.",
      });
    }

    if (booking.status !== "confirmed") {
      return res.status(400).json({
        message: "Only confirmed bookings can be completed.",
      });
    }

    booking.status = "completed";
    await booking.save();

    return res.status(200).json({
      message: "Booking marked as completed.",
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Failed to complete booking.",
      error: error.message,
    });
  }
};

// Create a manual booking for an offline customer
const createManualBooking = async (req, res) => {
  try {
    const {
      bookingDate,
      startTime,
      endTime,
      customerName,
      customerPhone,
    } = req.body;

    const venueId = getSubmittedVenueId(req.body);

    if (
      !venueId ||
      !bookingDate ||
      !startTime ||
      !endTime ||
      !customerName?.trim() ||
      !customerPhone?.trim()
    ) {
      return res.status(400).json({
        message: "Please provide venue, date, time, customer name and phone.",
      });
    }

    if (!/^[0-9a-fA-F]{24}$/.test(venueId)) {
      return res.status(400).json({
        message: "Invalid venue ID.",
      });
    }

    const validationError = validateBookingDateTime(
      bookingDate,
      startTime,
      endTime
    );

    if (validationError) {
      return res.status(400).json({
        message: validationError,
      });
    }

    if (!validateOperatingHours(startTime, endTime)) {
      return res.status(400).json({
        message: "Invalid booking time. Venue operates from 06:00 to 21:00.",
      });
    }

    const venueIds = await getOwnerVenueIds(req.user._id);

    const ownsVenue = venueIds.some(
      (id) => id.toString() === venueId
    );

    if (!ownsVenue) {
      return res.status(403).json({
        message: "You do not own this venue.",
      });
    }

    const venue = await getActiveVenue(venueId);

    if (!venue) {
      return res.status(404).json({
        message: "Venue is unavailable.",
      });
    }

    const closure = await findVenueClosure(
      venueId,
      bookingDate,
      startTime,
      endTime
    );

    if (closure) {
      return res.status(409).json({
        message: "This slot is closed.",
      });
    }

    const existingBooking = await findExistingBooking(
      venueId,
      bookingDate,
      startTime,
      endTime
    );

    if (existingBooking) {
      return res.status(409).json({
        message: "This slot is already booked.",
      });
    }

    const duration =
      (convertTimeToMinutes(endTime) -
        convertTimeToMinutes(startTime)) / 60;

    const totalPrice = duration * venue.pricePerHour;

    const booking = await Booking.create({
      bookingType: "manual",
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      venue: venueId,
      bookingDate,
      startTime,
      endTime,
      totalPrice,
      status: "confirmed",
    });

    return res.status(201).json({
      message: "Manual booking confirmed.",
      booking,
    });
  } catch (error) {
    console.error("Manual booking error:", error);

    return res.status(500).json({
      message: "Failed to create manual booking.",
      error: error.message,
    });
  }
};

// Owner cancels a confirmed booking
const cancelOwnerBooking = async (req, res) => {
  try {
    const venueIds = await getOwnerVenueIds(req.user._id);

    const booking = await Booking.findOne({
      _id: req.params.id,
      venue: { $in: venueIds },
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found for your venues.",
      });
    }

    if (booking.status !== "confirmed") {
      return res.status(400).json({
        message: "Only confirmed bookings can be cancelled by the owner.",
      });
    }

    booking.status = "cancelled";
    await booking.save();

    return res.status(200).json({
      message: "Booking cancelled successfully.",
      booking,
    });
  } catch (error) {
    console.error("Owner cancellation error:", error);

    return res.status(500).json({
      message: "Failed to cancel booking.",
      error: error.message,
    });
  }
};

module.exports = {
  checkAvailability,
  createBooking,
  getMyBookings,
  cancelBooking,
  getOwnerBookings,
  updateOwnerBookingStatus,
  completeOwnerBooking,
  createManualBooking,
  cancelOwnerBooking,
};
