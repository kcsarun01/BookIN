
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Verify login token
const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        message: "Not authorized. Please log in.",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User not found.",
      });
    }

    if (user.accountStatus === "suspended") {
      return res.status(403).json({
        message: "Your account has been suspended.",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(401).json({
      message: "Invalid or expired token.",
    });
  }
};

// Admin access
const adminOnly = (req, res, next) => {
  console.log("ADMIN CHECK:", {
    id: req.user?._id,
    email: req.user?.email,
    role: req.user?.role,
  });

  if (req.user && req.user.role === "admin") {
    return next();
  }

  return res.status(403).json({
    message: "Access denied. Admin permission required.",
  });
};

// Approved owner access
const ownerOnly = (req, res, next) => {
  if (
    req.user &&
    req.user.role === "owner" &&
    req.user.ownerStatus === "approved"
  ) {
    return next();
  }

  return res.status(403).json({
    message: "Approved venue owner permission required.",
  });
};

// Customer access
const customerOnly = (req, res, next) => {
  if (req.user && req.user.role === "customer") {
    return next();
  }

  return res.status(403).json({
    message: "Customer permission required.",
  });
};

module.exports = {
  protect,
  adminOnly,
  ownerOnly,
  customerOnly,
};
