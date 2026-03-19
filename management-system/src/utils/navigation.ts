import type { NavigateFunction } from 'react-router-dom';

// Get current user from localStorage
export const getCurrentUser = () => {
  const userString = localStorage.getItem('user');
  if (!userString) return null;
  
  try {
    return JSON.parse(userString);
  } catch (error) {
    console.error('Error parsing user data:', error);
    return null;
  }
};

// Navigate to appropriate dashboard based on role
export const navigateToDashboard = (navigate: NavigateFunction) => {
  const user = getCurrentUser();
  
  if (!user) {
    navigate('/login');
    return;
  }
  
  if (user.role === 'superadmin' || user.role === 'admin') {
    navigate('/admin-dashboard');
  } else {
    navigate('/dashboard');
  }
};

// Check if user has required role
export const hasRole = (requiredRoles: string[]): boolean => {
  const user = getCurrentUser();
  if (!user) return false;
  
  return requiredRoles.includes(user.role);
};