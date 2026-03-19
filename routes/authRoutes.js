import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import User from "../models/userModel.js";
import {
  protect,
  authorizeRoles,
  sessionChecker,
} from "../Middleware/authMiddleware.js";
import {
  login,
  registerCustomer,
  registerAdmin,
  loginUser,
  getCurrentUser,
  createSuperadmin,
  logout,
  getSession,
} from "../controllers/authController.js";
import { getMe } from "../controllers/authController.js";
const router = express.Router();

router.post("/login", login);
router.post("/logout", sessionChecker, logout);
router.get("/session", getSession);
router.post("/register", registerCustomer);
router.get("/me", protect, getCurrentUser, getMe);
// Admin routes
router.post(
  "/admin/register",
  protect,
  authorizeRoles("superadmin", "admin"),
  registerAdmin
);
router.post("/login", loginUser);
router.get("/protected", sessionChecker, (req, res) => {
  res.json({ message: "Protected data" });
});

// Superadmin only route (for initial setup)
router.post("/create-superadmin", createSuperadmin);
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user)
      return res.status(401).json({ message: "Invalid email or password" });
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ message: "Invalid email or password" });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({
      token,
      user: { id: user._id, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;
