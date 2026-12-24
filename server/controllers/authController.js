
const User = require("../models/User");
const jwt = require("jsonwebtoken");

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "7d"
  });
};

// Register customer or venue owner
const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone, role } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please provide name, email and password"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters"
      });
    }

    // Only customer and owner registration is allowed
    const selectedRole = role || "customer";

    if (!["customer", "owner"].includes(selectedRole)) {
      return res.status(400).json({
        message: "Invalid registration role"
      });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Check existing email
    const existingUser = await User.findOne({
      email: cleanEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    // Create user
    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      phone: phone || "",
      password,
      role: selectedRole,
      ownerStatus:
        selectedRole === "owner" ? "pending" : "not_applicable"
    });

    res.status(201).json({
      message:
        selectedRole === "owner"
          ? "Owner registration submitted. Please wait for admin approval."
          : "Customer registration successful",

      token: generateToken(user._id),

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        ownerStatus: user.ownerStatus,
        accountStatus: user.accountStatus
      }
    });

  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      message: "Registration failed"
    });
  }
};

// Login user
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password"
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // Prevent suspended accounts from logging in
    if (user.accountStatus === "suspended") {
      return res.status(403).json({
        message: "Your account has been suspended. Contact administration."
      });
    }

    res.status(200).json({
      message: "Login successful",

      token: generateToken(user._id),

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        ownerStatus: user.ownerStatus,
        accountStatus: user.accountStatus
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Login failed"
    });
  }
};

module.exports = {
  registerUser,
  loginUser
};
