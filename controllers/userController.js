// userController.js - UPDATED VERSION
import asyncHandler from "express-async-handler";
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

// Export each function directly
export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!["admin", "superadmin"].includes(req.user.role)) {
    return res
      .status(403)
      .json({ message: "Only admins or superadmins can add users" });
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ message: "User already exists" });
  }

  const user = await User.create({ name, email, password, role });

  if (!user) {
    return res.status(400).json({ message: "Invalid user data" });
  }

  res.status(201).json({
    message: "User created successfully",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role),
    },
  });
});

export const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find();
  res.json(users);
});

export const updateUser = asyncHandler(async (req, res) => {
  const { name, email, role, password, unlockAccount } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  if (name) user.name = name;
  if (email) user.email = email;
  if (role) user.role = role;

  // Admin or superadmin password reset
  if (password) {
    user.password = password;
  }

  // SUPERADMIN unlocks account
  if (unlockAccount === true && req.user.role === "superadmin") {
    user.loginAttempts = 0;
    user.lockUntil = undefined;
  }

  await user.save();

  res.json({
    message: "User updated successfully",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isLocked: user.isLocked(),
    },
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  await user.remove();
  res.json({ message: "User removed" });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    res.status(400);
    throw new Error("Both current and new password are required");
  }

  const user = await User.findById(req.user.id);

  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    res.status(401);
    throw new Error("Current password is incorrect");
  }

  user.password = newPassword; // hashed automatically
  await user.save();

  res.json({ message: "Password changed successfully" });
});

export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    res.status(401);
    throw new Error("Invalid email or password");
  }

  // Check if account is locked
  if (user.isLocked()) {
    res.status(423);
    throw new Error("Account locked. Contact admin.");
  }

  const isMatch = await user.matchPassword(password);

  if (!isMatch) {
    user.loginAttempts += 1;

    // Lock account after 5 failed attempts
    if (user.loginAttempts >= 5) {
      user.lockUntil = Date.now() + 30 * 60 * 1000; // 30 minutes
    }

    await user.save();

    res.status(401);
    throw new Error("Invalid email or password");
  }

  // Successful login → reset attempts
  user.loginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLogin = new Date();
  await user.save();

  res.json({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    token: generateToken(user._id, user.role),
  });
});

export const createUserWithRole = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const userExists = await User.findOne({ email });
  if (userExists) {
    res.status(400);
    throw new Error("User already exists");
  }

  const allowedRoles = ["salesperson", "manager", "admin"];
  const userRole = allowedRoles.includes(role) ? role : "salesperson";

  const user = await User.create({
    name,
    email,
    password,
    role: userRole,
  });

  if (user) {
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role),
    });
  } else {
    res.status(400);
    throw new Error("Invalid user data");
  }
});
