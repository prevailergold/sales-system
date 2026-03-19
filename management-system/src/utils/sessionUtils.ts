export const setLoginExpiration = () => {
  const now = new Date();
  const currentHour = now.getHours();
  
  let logoutTime = new Date();
  
  if (currentHour < 12) {
    // If it's before 12PM, set logout at 12PM today
    logoutTime.setHours(12, 0, 0, 0);
  } else {
    // If it's 12PM or later, set logout at 12AM tomorrow
    logoutTime.setDate(logoutTime.getDate() + 1);
    logoutTime.setHours(0, 0, 0, 0);
  }
  
  localStorage.setItem("loginExpiration", logoutTime.toISOString());
};

export const isSessionExpired = (): boolean => {
  const expiration = localStorage.getItem("loginExpiration");
  if (!expiration) return true;
  
  const now = new Date();
  const expiryDate = new Date(expiration);
  
  return now >= expiryDate;
};

// Clear all auth data
export const clearAuthData = (): void => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("loginExpiration");
  localStorage.removeItem("loginTime");
  localStorage.removeItem("userRole");
};

// Get remaining session time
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
  
  return `${remainingHours}h ${remainingMinutes}m`;
};