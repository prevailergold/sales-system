// src/types/dashboard.ts
export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  conversionRate: number;
  returningCustomers: number;
  newCustomers: number;
  lowStockItems: number;
  pendingOrders: number;
  todayRevenue?: number;
  todayOrders?: number;
  yesterdayRevenue?: number;
  revenueChange?: number;
  orderChange?: number;
}

export interface Transaction {
  id: string;
  transactionId: string;
  customerName: string;
  customerEmail?: string;
  amount: number;
  status: 'completed' | 'pending' | 'failed' | 'refunded' | 'cancelled';
  paymentMethod: 'cash' | 'card' | 'mobile' | 'online';
  items: number;
  taxAmount: number;
  discountAmount: number;
  createdAt: Date;
  updatedAt: Date;
  employeeId?: string;
  employeeName?: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  subCategory?: string;
  price: number;
  costPrice: number;
  quantitySold: number;
  revenue: number;
  stock: number;
  minStock: number;
  unit: string;
  image?: string;
  brand?: string;
}

export interface EmployeePerformanceData {
  id: string;
  name: string;
  email: string;
  role: string;
  sales: number;
  transactions: number;
  conversionRate: number;
  averageTicket: number;
  target: number;
  achieved: number;
  rating: number;
  attendance: number;
  lastActive?: Date;
}

export interface LowStockItem {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  minStock: number;
  category: string;
  supplier?: string;
  lastOrdered?: Date;
  reorderQuantity: number;
  unit: string;
}

export interface SalesDataPoint {
  date: Date;
  sales: number;
  orders: number;
  customers: number;
  averageOrderValue: number;
}

export interface PeakHoursData {
  labels: string[];
  data: number[];
}

export interface ManagerDashboardData {
  stats: DashboardStats;
  salesTrend: SalesDataPoint[];
  recentTransactions: Transaction[];
  topProducts: Product[];
  employeePerformance: EmployeePerformanceData[];
  lowStockProducts: LowStockItem[];
  peakHours: PeakHoursData;
  storeMetrics?: {
    storeId: string;
    storeName: string;
    location: string;
    manager: string;
    openHours: string;
    totalEmployees: number;
  };
}