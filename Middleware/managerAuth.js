// middleware/managerAuth.js
import { verify } from "jsonwebtoken";

const verifyManager = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({ error: "Access token required" });
    }

    const decoded = verify(token, process.env.JWT_SECRET);

    // Check if user has manager role
    if (decoded.role !== "manager" && decoded.role !== "superadmin") {
      return res.status(403).json({ error: "Manager access required" });
    }

    // Add user info to request
    req.user = {
      id: decoded.userId,
      role: decoded.role,
      branchId: decoded.branchId, // If multi-branch
    };

    next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
};

export default { verifyManager };
