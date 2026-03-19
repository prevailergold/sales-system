import React from "react";
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  // In a real app, get this from your auth context/state
  const userRole = localStorage.getItem("userRole") || "manager"; // Default for demo

  const isAuthorized = allowedRoles.includes(userRole);

  if (!isAuthorized) {
    // Redirect to login or unauthorized page
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
