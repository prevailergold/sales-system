import React from "react";
import { Navigate, useLocation } from "react-router-dom";

interface NavigationGuardProps {
  children: React.ReactNode;
  allowedRoles: string[];
}

const NavigationGuard: React.FC<NavigationGuardProps> = ({
  children,
  allowedRoles,
}) => {
  const location = useLocation();

  const userString = localStorage.getItem("user");

  if (!userString) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  try {
    const user = JSON.parse(userString);

    // Check if user role is allowed for this page
    if (!allowedRoles.includes(user.role)) {
      // Redirect to appropriate dashboard based on role
      if (user.role === "superadmin" || user.role === "admin") {
        return <Navigate to="/admin-dashboard" replace />;
      } else {
        return <Navigate to="/dashboard" replace />;
      }
    }
  } catch (error) {
    console.error("Error parsing user data:", error);
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export default NavigationGuard;
