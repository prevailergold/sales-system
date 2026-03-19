// middleware/auth.js
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

export const authorize = (requiredPermissions) => {
  return (req, res, next) => {
    const user = req.user;

    if (!user) return res.status(401).json({ message: "Unauthorized" });

    // Superadmin bypasses all permission checks
    if (user.role === "superadmin") {
      return next();
    }

    const permissionsArray = Array.isArray(requiredPermissions)
      ? requiredPermissions
      : [requiredPermissions];

    const userPermissions = user.permissions || [];

    // Check if user has every required permission, or if they have the wildcard '*'
    const hasPermission = permissionsArray.every(
      (p) => userPermissions.includes(p) || userPermissions.includes("*")
    );

    if (!hasPermission) {
      return res
        .status(403)
        .json({ message: "Forbidden: Insufficient permissions" });
    }

    next();
  };
};

// Role-based access
export const authorizeRoles = (...allowedRoles) => {
  const normalizedRoles = allowedRoles.map((r) => r.toLowerCase());

  return (req, res, next) => {
    const user = req.user;

    if (!user) return res.status(401).json({ message: "Not authenticated" });

    if (!normalizedRoles.includes(user.role)) {
      return res
        .status(403)
        .json({ message: "Forbidden: User role not allowed" });
    }

    next();
  };
};

// Protect middleware for routes
export const protect = async (req, res, next) => {
  let token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("name email role");

    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const role = user.role.toLowerCase();

    // Define role-permission mapping
    const rolePermissions = {
      superadmin: ["*"],
      admin: [
        "create_product",
        "read_product",
        "update_product",
        "delete_product",
      ],
      manager: [
        "create_product",
        "read_product",
        "update_product",
        "delete_product",
      ],
      salesperson: ["read_product", "sell_product"],
      user: ["read_product"],
    };

    const permissions = rolePermissions[role] || [];

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: role,
      permissions: permissions,
    };

    next();
  } catch (err) {
    console.error(err);
    res.status(401).json({ message: "Token failed" });
  }
};
