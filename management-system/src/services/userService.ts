// src/services/userService.ts
import { apiService } from './api';
import type { User } from '../types/auth';


// Define response interfaces
interface UsersResponse {
  users: User[];
  total: number;
  page: number;
  pages: number;
}

interface SingleUserResponse {
  user: User;
}

interface ActivitiesResponse {
  activities: any[];
}

export const userService = {
  // Get all users (for manager/admin)
  async getUsers(params?: {
    role?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<UsersResponse> {
    const response = await apiService.get<UsersResponse>('/users', { params });
    return response;
  },

  // Get user by ID
  async getUserById(id: string): Promise<User> {
    const response = await apiService.get<SingleUserResponse>(`/users/${id}`);
    return response.user;
  },

  // Create new user
  async createUser(userData: Partial<User>): Promise<User> {
    const response = await apiService.post<SingleUserResponse>('/users', userData);
    return response.user;
  },

  // Update user
  async updateUser(id: string, userData: Partial<User>): Promise<User> {
    const response = await apiService.put<SingleUserResponse>(`/users/${id}`, userData);
    return response.user;
  },

  // Delete user - don't use type argument for delete
  async deleteUser(id: string): Promise<void> {
    await apiService.delete(`/users/${id}`);
  },

  

  // Get user activity log
  async getUserActivity(userId: string): Promise<any[]> {
    const response = await apiService.get<ActivitiesResponse>(`/users/${userId}/activity`);
    return response.activities || [];
  },
};