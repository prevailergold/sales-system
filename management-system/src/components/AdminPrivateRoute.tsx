import React from "react";
import { Navigate } from "react-router-dom";

interface AdminPrivateRouteProps {
  children: React.ReactNode;
}

const AdminPrivateRoute: React.FC<AdminPrivateRouteProps> = ({ children }) => {
  const token = localStorage.getItem("token");
  const userString = localStorage.getItem("user");

  if (!token) {
    return <Navigate to="/login" replace />;
  }
  if (!userString) {
    return <Navigate to="/login" replace />;
  }
  try {
    const user = userString ? JSON.parse(userString) : null;

    // Check if user exists and has superadmin role
    if (!user || user.role !== "superadmin") {
      console.log("Access denied. User role:", user?.role);
      return <Navigate to="/dashboard" replace />;
    }

    return <>{children}</>;
  } catch (error) {
    console.error("Error parsing user data:", error);
    return <Navigate to="/login" replace />;
  }
};

export default AdminPrivateRoute;
