export interface ManagerStats {
  totalRevenue: number;
  avgTransactionValue: number;
  transactionCount: number;
  topProduct: {
    id: string;
    name: string;
    quantity: number;
    revenue: number;
  };
  bestEmployee: {
    id: string;
    name: string;
    sales: number;
    transactions: number;
  };
  lowStockItems: Array<{
    id: string;
    name: string;
    currentStock: number;
    minStock: number;
  }>;
  recentTransactions: RecentTransaction[];
}

export interface RecentTransaction {
  id: string;
  timestamp: Date;
  employeeName: string;
  amount: number;
  itemCount: number;
  status: 'completed' | 'refunded' | 'pending';
}

export interface SalesDataPoint {
  date: string;
  revenue: number;
  transactions: number;
  avgTicket: number;
}

export interface InventoryAlert {
  productId: string;
  productName: string;
  currentStock: number;
  reorderLevel: number;
  lastRestocked: Date;
}

export interface EmployeePerformance {
  employeeId: string;
  name: string;
  salesToday: number;
  salesThisWeek: number;
  transactionsCount: number;
  avgTransactionValue: number;
}