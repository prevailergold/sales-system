// src/types/auth.ts
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'manager' | 'salesperson' | 'superadmin' | 'cashier' | 'inventory_manager';
  permissions: string[];
  storeId: string;
  storeName?: string;
  department?: string;
  avatar?: string;
  phone?: string;
  address?: string;
  status: 'active' | 'inactive' | 'suspended';
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterCredentials {
  email: string;
  password: string;
  name: string;
  role?: string;
  storeId?: string;
}

export interface Permission {
  id: string;
  name: string;
  description: string;
  category: string;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  level: number;
  isDefault: boolean;
}