import axios from "axios";
import type { AxiosInstance, AxiosRequestConfig } from "axios";


// Types for our API
export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  barcode: string;
  sku: string;
  unit: string;
  cost: number;
  taxRate: number;
}

export interface SaleItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  discount: number;
  tax: number;
}

export interface SaleData {
  items: Array<{
    productId: string;
    name: string;
    price: number;
    quantity: number;
    total: number;
    discount: number;
    tax: number;
  }>;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
}

export interface ChangeBreakdown {
  total: number;
  breakdown: {
    denomination: string;
    count: number;
    subtotal: number;
  }[];
}

export interface ChangeResult {
  success: boolean;
  message?: string;
  shortage?: number;
  breakdown?: ChangeBreakdown;
  change?: {
    change: number;
    breakdown?: ChangeBreakdown;
  };
}

export interface Transaction {
  id: string;
  date: Date;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  change: number;
  paymentMethod: string;
  receiptNumber: string;
  customerName: string;
  status: "completed" | "pending";
}

export interface SaleResult {
  success: boolean;
  message?: string;
  transaction?: Transaction;
  change?: ChangeResult;
}

export interface CustomerBalanceInfo {
  customerId: string;
  totalTransactions: number;
  totalSpent: number;
  averagePurchase: number;
  lastPurchase?: Date;
  error?: string;
}

const API_BASE_URL = 'http://localhost:5000/api';

class ApiService {
  private axiosInstance: AxiosInstance;
  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json'
      },
    });
    this.axiosInstance.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('authToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );
     this.axiosInstance.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('authToken');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.axiosInstance.get<T>(url, config);
    return response.data;
  }
  async post<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.axiosInstance.post<T>(url, data, config);
    return response.data;
  }

  async put<T>(url: string, data?: any, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.axiosInstance.put<T>(url, data, config);
    return response.data;
  }

  async delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.axiosInstance.delete<T>(url, config);
    return response.data;
  }
  }

// Main API call function with comprehensive token handling
const apiCall = async (endpoint: string, method: string = 'GET', data?: any) => {
  try {
    console.log(`📡 API Call: ${method} ${API_BASE_URL}${endpoint}`);
    
    // 1. Get token from localStorage - check multiple possible keys
    const token = localStorage.getItem('token') || 
                  localStorage.getItem('authToken') || 
                  localStorage.getItem('jwtToken') ||
                  localStorage.getItem('accessToken') ||
                  sessionStorage.getItem('token');
    
    console.log('🔑 Token check:', token ? `Found token: ${token.substring(0, 20)}...` : 'No token found');
    
    // 2. Prepare headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    // 3. ADD TOKEN TO HEADERS - CRITICAL STEP
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
      console.log('✅ Authorization header added with token');
    } else {
      console.error('❌ No authentication token found!');
      console.log('📋 Full localStorage contents:');
      Object.keys(localStorage).forEach(key => {
        console.log(`  - ${key}: ${localStorage.getItem(key)}`);
      });
    }

    // 4. Make the API call
    console.log('🚀 Making fetch request with headers:', headers);
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined,
    });

    console.log(`📊 Response Status: ${response.status} ${response.statusText}`);
    
    // 5. Log response headers for debugging
    console.log('📋 Response headers:', Object.fromEntries([...response.headers.entries()]));
    
    // 6. Handle 401 Unauthorized (token expired/invalid)
    if (response.status === 401) {
      console.error('❌ Unauthorized (401) - Token invalid or expired');
      
      // Try to read the response body for more info
      try {
        const errorBody = await response.text();
        console.error('📝 Error response body:', errorBody);
      } catch (e) {
        console.error('Could not read error response body');
      }
      
      // Clear all possible token storage
      localStorage.removeItem('token');
      localStorage.removeItem('authToken');
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('accessToken');
      sessionStorage.removeItem('token');
      
      throw new Error('Session expired. Please login again.');
    }
    
    // 7. Handle other errors
    if (!response.ok) {
      let errorMessage = `HTTP Error: ${response.status} ${response.statusText}`;
      let errorDetails: any = {};
      
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
        errorDetails = errorData;
        console.error('📝 Error details:', errorData);
      } catch (parseError) {
        // If response is not JSON, try to get text
        try {
          const text = await response.text();
          if (text) {
            errorMessage = `${errorMessage} - ${text.substring(0, 200)}`;
          }
        } catch (textError) {
          console.error('Could not read error response as text');
        }
      }
      
      throw new Error(errorMessage);
    }

    // 8. Parse and return successful response
    const responseText = await response.text();
    console.log(`✅ Received response (${responseText.length} chars)`);
    
    let responseData;
    try {
      responseData = JSON.parse(responseText);
      console.log(`📦 Parsed JSON response for ${endpoint}`);
    } catch (parseError) {
      console.error('❌ Failed to parse JSON response:', parseError);
      console.log('Raw response:', responseText);
      throw new Error('Invalid JSON response from server');
    }
    
    return responseData;
    
  } catch (error: any) {
    console.error('❌ API call failed:', {
      endpoint,
      method,
      error: error.message,
      stack: error.stack
    });
    
    // Re-throw with more context
    throw new Error(`API call to ${endpoint} failed: ${error.message}`);
  }
};    

// Utility functions for authentication
export const isAuthenticated = (): boolean => {
  const token = localStorage.getItem('token') || 
                localStorage.getItem('authToken') || 
                localStorage.getItem('jwtToken');
  return !!token;
};

export const getCurrentToken = (): string | null => {
  return localStorage.getItem('token') || 
         localStorage.getItem('authToken') || 
         localStorage.getItem('jwtToken');
};

export const clearAuth = (): void => {
  localStorage.removeItem('token');
  localStorage.removeItem('authToken');
  localStorage.removeItem('jwtToken');
  localStorage.removeItem('accessToken');
  sessionStorage.removeItem('token');
  console.log('🔒 All authentication tokens cleared');
};

// Mock data for development (remove when connecting to real backend)
const mockChangeBreakdown = (amount: number): ChangeBreakdown => {
  const denominations = [5000, 2000, 1000, 500, 200, 100, 50, 25, 10, 5];
  let remaining = amount;
  const breakdown: { denomination: string; count: number; subtotal: number }[] = [];
  
  for (const denomination of denominations) {
    if (remaining >= denomination) {
      const count = Math.floor(remaining / denomination);
      const subtotal = count * denomination;
      breakdown.push({
        denomination: `${denomination.toLocaleString()} XAF`,
        count,
        subtotal
      });
      remaining = remaining % denomination;
    }
  }
  
  if (remaining > 0) {
    breakdown.push({
      denomination: `${remaining.toLocaleString()} XAF`,
      count: 1,
      subtotal: remaining
    });
  }
  
  return {
    total: amount,
    breakdown
  };
};

// API Functions

/**
 * Calculate change for a sale
 */
export const calculateChange = async (total: number, paid: number): Promise<ChangeResult> => {
  try {
    const response = await apiCall('/sales/calculate-change', 'POST', {
      total,
      paid
    });
    
    return {
      success: true,
      breakdown: response.breakdown,
      change: {
        change: response.changeAmount || (paid - total),
        breakdown: response.breakdown
      }
    };
  } catch (error: any) {
    console.warn('Using mock change calculation:', error.message);
    
    // Fallback to mock calculation if API fails
    if (paid < total) {
      return {
        success: false,
        message: `Insufficient payment. Need ${(total - paid).toLocaleString()} XAF more.`,
        shortage: total - paid,
      };
    }
    
    const changeAmount = paid - total;
    const breakdown = mockChangeBreakdown(changeAmount);
    
    return {
      success: true,
      breakdown,
      change: {
        change: changeAmount,
        breakdown
      }
    };
  }
};

/**
 * Complete a sale
 */
export const completeSale = async (saleData: SaleData): Promise<SaleResult> => {
  try {
    // Validate sale data
    if (!saleData.items || saleData.items.length === 0) {
      return {
        success: false,
        message: 'Cannot complete sale: No items in cart'
      };
    }
    
    if (saleData.amountPaid < saleData.total) {
      return {
        success: false,
        message: `Insufficient payment. Received ${saleData.amountPaid.toLocaleString()} XAF but total is ${saleData.total.toLocaleString()} XAF`
      };
    }
    
    console.log('Sending sale data to backend:', JSON.stringify(saleData, null, 2));
    
    // Send sale data to backend
    const response = await apiCall('/sales', 'POST', saleData);
    
    console.log('Backend API response:', response);
    console.log('Response keys:', Object.keys(response));
    
    if (response.success) {
      // Debug: Check what's in the response
      console.log('Response has data?:', 'data' in response);
      console.log('Response has sale?:', 'sale' in response);
      console.log('Response has transaction?:', 'transaction' in response);
      console.log('Response.data:', response.data);
      console.log('Response.data.sale:', response.data?.sale);
      
      // Try to get transaction from multiple possible locations
      let transactionData = null;
      
      if (response.data?.sale) {
        transactionData = response.data.sale;
      } else if (response.sale) {
        transactionData = response.sale;
      } else if (response.data) {
        transactionData = response.data;
      } else if (response.transaction) {
        transactionData = response.transaction;
      }
      
      if (!transactionData) {
        console.error('No transaction data found in response:', response);
        return {
          success: false,
          message: 'No transaction data received from server'
        };
      }
      
      console.log('Transaction data found:', transactionData);
      
      return {
        success: true,
        transaction: transactionData,
        change: transactionData.change || 0
      };
    } else {
      return {
        success: false,
        message: response.message || 'Failed to complete sale'
      };
    }
  } catch (error: any) {
    console.error('Error completing sale:', error);
    return {
      success: false,
      message: error.message || 'Failed to complete sale. Please try again.'
    };
  }
};
/**
 * Get customer balance/info
 */
export const getCustomerBalance = async (customerId: string): Promise<CustomerBalanceInfo> => {
  try {
    const response = await apiCall(`/customers/${customerId}/balance`);
    
    return {
      customerId: response.customerId || customerId,
      totalTransactions: response.totalTransactions || 0,
      totalSpent: response.totalSpent || 0,
      averagePurchase: response.averagePurchase || 0,
      lastPurchase: response.lastPurchase ? new Date(response.lastPurchase) : undefined,
      error: response.error
    };
  } catch (error) {
    console.error('Error getting customer balance:', error);
    return {
      customerId,
      totalTransactions: 0,
      totalSpent: 0,
      averagePurchase: 0,
      error: 'Failed to fetch customer information'
    };
  }
};


export const getSales = async (startDate?: string, endDate?: string) => {
  try {
    let url = '/api/sales';
    const params = new URLSearchParams();
    
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    
    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
    
    const response = await apiCall(url, 'GET');
    return response;
  } catch (error: any) {
    console.error('Error fetching sales:', error);
    throw error;
  }
};

// In your ../services/api.ts file, update the getTodaySales function:

export const getTodaySales = async () => {
  try {
    const token = localStorage.getItem('token');
    
    // Option 1: If your backend has a different endpoint
    // Try this endpoint first:
    const response = await fetch(`${API_BASE_URL}/sales/today`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });
    
    // If that fails, try other common endpoints:
    if (!response.ok) {
      // Try alternative endpoint
      const altResponse = await fetch(`${API_BASE_URL}/transactions/today`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (altResponse.ok) {
        return await altResponse.json();
      }
      
      // Try getting all transactions and filter on frontend
      const allSalesResponse = await fetch(`${API_BASE_URL}/transactions`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (allSalesResponse.ok) {
        const allData = await allSalesResponse.json();
        // Filter for today's transactions on frontend
        const today = new Date();
        const todayStr = today.toISOString().split('T')[0];
        
        const todaySales = allData.data ? 
          allData.data.filter((sale: any) => {
            const saleDate = new Date(sale.createdAt).toISOString().split('T')[0];
            return saleDate === todayStr;
          }) : [];
        
        return {
          success: true,
          data: { sales: todaySales }
        };
      }
      
      throw new Error('No sales endpoint found');
    }
    
    return await response.json();
  } catch (error: any) {
    console.error('Error in getTodaySales:', error);
    return { 
      success: false, 
      message: error.message || 'Failed to fetch today sales',
      error: error.message
    };
  }
};
/**
 * Get products from API
 */
export const getProducts = async (): Promise<Product[]> => {
  try {
    console.log('🛒 Fetching products from API...');
    const response = await apiCall('/products');
    
    // DEBUG: Log the raw response
    console.log('📦 Raw API Response type:', typeof response, 'isArray?', Array.isArray(response));
    
    // Handle different response formats
    let productsArray: any[] = [];
    
    if (Array.isArray(response)) {
      productsArray = response;
    } else if (response && response.products && Array.isArray(response.products)) {
      productsArray = response.products;
    } else if (response && response.data && Array.isArray(response.data)) {
      productsArray = response.data;
    } else {
      console.error('❌ Invalid products response format:', response);
      return [];
    }
    
    if (productsArray.length === 0) {
      console.log('ℹ️ No products found in response');
      return [];
    }
    
    // Show first product structure for debugging
    console.log('🔍 First product structure:', productsArray[0]);
    
    // Transform products to match our frontend interface
    const transformedProducts = productsArray.map((product: any, index: number) => {
      // Debug each product
      console.log(`🔄 Mapping product ${index + 1}:`, product);
      
      // Get ID - try multiple possible fields
      const productId = product.id || product._id || `prod-${index + 1}`;
      
      // Get price - try multiple possible fields
      const price = product.sellingPrice || product.price || product.unitPrice || 0;
      
      // Get stock - try multiple possible fields
      const stock = product.quantityInStock || product.quantity || product.stock || 0;
      
      // Get cost - try multiple possible fields
      const cost = product.costPrice || product.cost || 0;
      
      // Create transformed product
      const transformed: Product = {
        id: productId,
        name: product.name || product.productName || `Product ${index + 1}`,
        category: product.category || product.type || 'General',
        price: Number(price),
        stock: Number(stock),
        barcode: product.barcode || product.code || productId,
        sku: product.sku || `SKU-${productId.substring(0, 8)}`,
        unit: product.unit || product.unitOfMeasure || 'pcs',
        cost: Number(cost),
        taxRate: product.taxRate || product.vatRate || 0
      };
      
      console.log(`✅ Transformed product ${index + 1}:`, transformed);
      return transformed;
    });
    
    console.log(`🎉 Successfully transformed ${transformedProducts.length} products`);
    return transformedProducts;
  } catch (error: any) {
    console.error('❌ Error fetching products:', error);
    console.error('📝 Error message:', error.message);
    
    // Try a direct fetch for debugging (without authorization for diagnosis)
    try {
      console.log('🔍 Trying direct fetch for debugging...');
      const directResponse = await fetch('http://localhost:5000/api/products');
      console.log('📊 Direct fetch status:', directResponse.status, directResponse.statusText);
      
      if (directResponse.ok) {
        const directData = await directResponse.json();
        console.log('📋 Direct fetch data:', directData);
        
        // Check if it's an auth issue
        if (directResponse.status === 401 || directResponse.status === 403) {
          console.error('🔐 Auth issue detected! The endpoint requires authentication.');
          console.error('💡 Make sure:');
          console.error('   1. You are logged in');
          console.error('   2. The token is in localStorage');
          console.error('   3. The token is valid and not expired');
        }
      } else {
        console.error('❌ Direct fetch failed with status:', directResponse.status);
      }
    } catch (directError) {
      console.error('❌ Direct fetch also failed:', directError);
    }
    
    return [];
  }
};

/**
 * Get a single product by ID
 */
export const getProductById = async (id: string): Promise<Product | null> => {
  try {
    const response = await apiCall(`/products/${id}`);
    
    return {
      id: response.id || response._id || id,
      name: response.name || response.productName || 'Unnamed Product',
      category: response.category || response.type || 'General',
      price: Number(response.sellingPrice) || Number(response.price) || Number(response.unitPrice) || 0,
      stock: Number(response.quantityInStock) || Number(response.quantity) || Number(response.stock) || 0,
      barcode: response.barcode || response.code || id,
      sku: response.sku || `SKU-${id.substring(0, 8)}`,
      unit: response.unit || response.unitOfMeasure || 'pcs',
      cost: Number(response.costPrice) || Number(response.cost) || 0,
      taxRate: response.taxRate || response.vatRate || 0
    };
  } catch (error) {
    console.error(`❌ Error fetching product ${id}:`, error);
    return null;
  }
};

/**
 * Get product by barcode
 */
export const getProductByBarcode = async (barcode: string): Promise<Product | null> => {
  try {
    const response = await apiCall(`/products/barcode/${barcode}`);
    
    return {
      id: response.id || response._id || barcode,
      name: response.name || response.productName || 'Unnamed Product',
      category: response.category || response.type || 'General',
      price: Number(response.sellingPrice) || Number(response.price) || Number(response.unitPrice) || 0,
      stock: Number(response.quantityInStock) || Number(response.quantity) || Number(response.stock) || 0,
      barcode: barcode,
      sku: response.sku || `SKU-${barcode.substring(0, 8)}`,
      unit: response.unit || response.unitOfMeasure || 'pcs',
      cost: Number(response.costPrice) || Number(response.cost) || 0,
      taxRate: response.taxRate || response.vatRate || 0
    };
  } catch (error) {
    console.error(`❌ Error fetching product by barcode ${barcode}:`, error);
    return null;
  }
};

/**
 * Update product stock after sale
 */
export const updateProductStock = async (productId: string, quantitySold: number): Promise<boolean> => {
  try {
    const response = await apiCall(`/products/${productId}/stock`, 'PATCH', {
      quantity: quantitySold
    });
    
    return response.success === true || response.updated === true;
  } catch (error) {
    console.error(`❌ Error updating stock for product ${productId}:`, error);
    return false;
  }
};

/**
 * Login to get authentication token
 */
export const loginUser = async (email: string, password: string): Promise<{success: boolean, token?: string, message?: string}> => {
  try {
    console.log('🔐 Attempting login...');
    
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
    
    console.log('📊 Login response status:', response.status);
    
    const responseData = await response.json();
    
    if (!response.ok) {
      console.error('❌ Login failed:', responseData);
      return {
        success: false,
        message: responseData.message || responseData.error || 'Login failed'
      };
    }
    
    console.log('✅ Login successful:', responseData);
    
    // Store token - check for different possible response fields
    const token = responseData.token || responseData.accessToken || responseData.jwt;
    
    if (token) {
      // Store in localStorage (primary location)
      localStorage.setItem('token', token);
      
      // Also store in backup locations for compatibility
      localStorage.setItem('authToken', token);
      localStorage.setItem('accessToken', token);
      
      console.log('🔑 Token saved to localStorage');
      
      // Also store user info if available
      if (responseData.user) {
        localStorage.setItem('user', JSON.stringify(responseData.user));
      }
      
      return {
        success: true,
        token: token
      };
    }
    
    return {
      success: false,
      message: 'No authentication token received from server'
    };
    
  } catch (error: any) {
    console.error('❌ Login error:', error);
    return {
      success: false,
      message: error.message || 'Network error during login'
    };
  }
};

/**
 * Logout function
 */
export const logout = (): { success: boolean } => {
  clearAuth();
  localStorage.removeItem('user');
  console.log('👋 User logged out');
  return { success: true };
};

/**
 * Check API health
 */
export const checkApiHealth = async (): Promise<boolean> => {
  try {
    // Health check without authentication
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    return response.ok;
  } catch (error) {
    console.error('❌ API health check failed:', error);
    return false;
  }
};

/**
 * Get current user info
 */
export const getCurrentUser = async () => {
  try {
    const response = await apiCall('/auth/me');
    return response;
  } catch (error) {
    console.error('Error fetching current user:', error);
    return null;
  }
};

/**
 * Refresh authentication token
 */
export const refreshToken = async (): Promise<{success: boolean, token?: string}> => {
  try {
    const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include'
    });
    
    if (response.ok) {
      const data = await response.json();
      const newToken = data.token || data.accessToken;
      
      if (newToken) {
        localStorage.setItem('token', newToken);
        return { success: true, token: newToken };
      }
    }
    
    return { success: false };
  } catch (error) {
    console.error('Token refresh failed:', error);
    return { success: false };
  }
};

export const apiService = new ApiService();