import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Function to check session expiration (12 hours)
export const checkSessionExpiration = (): boolean => {
  const expirationTime = localStorage.getItem("loginExpiration");
  const token = localStorage.getItem("token");
  
  if (!token || !expirationTime) {
    return true; // No token or expiration time, session expired
  }
  
  const now = new Date();
  const expirationDate = new Date(expirationTime);
  
  return now > expirationDate;
};

// Function to get remaining session time
export const getRemainingSessionTime = (): string => {
  const expirationTime = localStorage.getItem("loginExpiration");
  
  if (!expirationTime) {
    return "Session expired";
  }
  
  const now = new Date();
  const expirationDate = new Date(expirationTime);
  
  if (now > expirationDate) {
    return "Session expired";
  }
  
  const remainingMs = expirationDate.getTime() - now.getTime();
  const remainingHours = Math.floor(remainingMs / (1000 * 60 * 60));
  const remainingMinutes = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));
  
  if (remainingHours > 0) {
    return `${remainingHours}h ${remainingMinutes}m`;
  } else {
    return `${remainingMinutes}m`;
  }
};

// Hook to check session on component mount
export const useSessionCheck = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkSession = () => {
      const isExpired = checkSessionExpiration();
      
      if (isExpired) {
        // Clear all auth data
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("loginExpiration");
        localStorage.removeItem("loginTime");
        localStorage.removeItem("userRole");
        
        // Show expiration message
        alert("Your session has expired. Please login again.");
        
        // Redirect to login
        navigate("/login");
      }
    };

    // Check immediately on mount
    checkSession();

    // Set up interval to check every minute
    const intervalId = setInterval(checkSession, 60000); // Check every minute

    // Cleanup interval on unmount
    return () => clearInterval(intervalId);
  }, [navigate]);
};

// Function to force logout
export const forceLogout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("loginExpiration");
  localStorage.removeItem("loginTime");
  localStorage.removeItem("userRole");
  window.location.href = "/login";
};