
const User = require("../models/User");
const Booking = require("../models/Booking");

// Get all bookings
const getAllAppointments = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("customer", "name email")
      .populate("venue", "name sport location pricePerHour")
      .sort({ createdAt: -1 });

    res.status(200).json({
      total: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get all bookings error:", error);

    res.status(500).json({
      message: "Unable to fetch bookings.",
      error: error.message,
    });
  }
};

// Update booking status
const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "pending",
      "confirmed",
      "rejected",
      "cancelled",
      "completed",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid booking status.",
      });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found.",
      });
    }

    booking.status = status;
    await booking.save();

    res.status(200).json({
      message: "Booking status updated successfully.",
      booking,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update booking status.",
      error: error.message,
    });
  }
};

// Get all registered customers
const getAllCustomers = async (req, res) => {
  try {
    const customers = await User.find({ role: "customer" })
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      total: customers.length,
      customers,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch customers.",
      error: error.message,
    });
  }
};

// Get all registered venue owners
const getAllOwners = async (req, res) => {
  try {
    const owners = await User.find({ role: "owner" })
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      total: owners.length,
      owners,
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch owners.",
      error: error.message,
    });
  }
};

// Approve or reject owner applications
const updateOwnerStatus = async (req, res) => {
  try {
    const { ownerStatus } = req.body;

    if (!["approved", "rejected", "pending"].includes(ownerStatus)) {
      return res.status(400).json({
        message: "Invalid owner status.",
      });
    }

    const owner = await User.findOne({
      _id: req.params.id,
      role: "owner",
    });

    if (!owner) {
      return res.status(404).json({
        message: "Owner account not found.",
      });
    }

    owner.ownerStatus = ownerStatus;
    await owner.save();

    res.status(200).json({
      message: `Owner ${ownerStatus} successfully.`,
      owner: {
        id: owner._id,
        name: owner.name,
        email: owner.email,
        role: owner.role,
        ownerStatus: owner.ownerStatus,
        accountStatus: owner.accountStatus,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update owner status.",
      error: error.message,
    });
  }
};

// Suspend or reactivate customer/owner accounts
const updateAccountStatus = async (req, res) => {
  try {
    const { accountStatus } = req.body;

    if (!["active", "suspended"].includes(accountStatus)) {
      return res.status(400).json({
        message: "Invalid account status.",
      });
    }

    const user = await User.findOne({
      _id: req.params.id,
      role: { $in: ["customer", "owner"] },
    });

    if (!user) {
      return res.status(404).json({
        message: "Customer or owner account not found.",
      });
    }

    user.accountStatus = accountStatus;
    await user.save();

    res.status(200).json({
      message: `Account ${accountStatus} successfully.`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        accountStatus: user.accountStatus,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update account status.",
      error: error.message,
    });
  }
};

module.exports = {
  getAllAppointments,
  updateAppointmentStatus,
  getAllCustomers,
  getAllOwners,
  updateOwnerStatus,
  updateAccountStatus,
};
