import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authorization token missing" });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id || decoded.userId).populate(
      "role"
    );

    if (!user) {
      return res.status(401).json({ message: "User not found or deleted" });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name, // ✅ Always the name from account
      email: user.email,
      role: user.role?.name || "unknown", // normalize role
      permissions: user.role?.permissions || [],
    };

    next();
  } catch (error) {
    console.error(error);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
