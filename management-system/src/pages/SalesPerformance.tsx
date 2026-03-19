// src/pages/SalesPerformance.tsx - UPDATED WITH REAL DATA
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import "./SalesPerformancePage.css";

interface SaleItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  total: number;
  percent: number;
}

interface Transaction {
  _id: string;
  receiptNumber: string;
  customerName: string;
  items: SaleItem[];
  total: number;
  subtotal: number;
  tax: number;
  discount: number;
  amountPaid: number;
  change: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface SalesPerformanceData {
  dailySales: Transaction[];
  totalRevenue: number;
  totalTransactions: number;
  averageTransactionValue: number;
  topProducts: Array<{
    name: string;
    quantity: number;
    revenue: number;
  }>;
  paymentMethodBreakdown: Array<{
    method: string;
    count: number;
    amount: number;
  }>;
  hourlyData: Array<{
    hour: string;
    sales: number;
    transactions: number;
  }>;
  dailyRevenueData: Array<{
    date: string;
    revenue: number;
    transactions: number;
  }>;
}

const SalesPerformancePage = () => {
  const navigate = useNavigate();
  const [timeFilter, setTimeFilter] = useState<"today" | "week" | "month">(
    "today"
  );
  const [performanceData, setPerformanceData] =
    useState<SalesPerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSalesData();
  }, [timeFilter]);

  // FETCH REAL DATA FROM YOUR BACKEND
  const fetchSalesData = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      // Get date range based on filter
      const now = new Date();
      const startDate = new Date();

      switch (timeFilter) {
        case "today":
          startDate.setHours(0, 0, 0, 0);
          break;
        case "week":
          startDate.setDate(now.getDate() - 7);
          break;
        case "month":
          startDate.setMonth(now.getMonth() - 1);
          break;
      }

      let responseData = null;

      // Try your existing endpoints
      const endpoints = [
        `http://localhost:5000/api/sales?startDate=${startDate.toISOString()}&endDate=${now.toISOString()}`,
        `http://localhost:5000/api/transactions?startDate=${startDate.toISOString()}&endDate=${now.toISOString()}`,
        `http://localhost:5000/api/sales/daily`,
        `http://localhost:5000/api/transactions/recent`,
      ];

      for (const url of endpoints) {
        try {
          console.log(`Trying endpoint: ${url}`);
          const response = await fetch(url, {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          });

          if (response.ok) {
            responseData = await response.json();
            console.log(`Success with endpoint: ${url}`, responseData);
            break;
          }
        } catch (err) {
          console.log(`Endpoint ${url} failed:`, err);
          continue;
        }
      }

      if (!responseData) {
        // If no endpoint works, try to get data from local storage or other sources
        throw new Error("No working sales API endpoint found");
      }

      // Process the API response
      let transactions: Transaction[] = [];

      // Handle different API response structures
      if (responseData.success) {
        if (responseData.data?.sales) {
          transactions = responseData.data.sales;
        } else if (responseData.data) {
          transactions = responseData.data;
        } else if (responseData.sales) {
          transactions = responseData.sales;
        } else if (Array.isArray(responseData)) {
          transactions = responseData;
        }
      } else if (Array.isArray(responseData)) {
        transactions = responseData;
      }

      // Transform the data for display
      processSalesData(transactions);
    } catch (err: any) {
      console.error("Error fetching sales data:", err);
      setError(
        "Unable to load real sales data. Please check your backend connection."
      );

      // Try alternative: Get from localStorage if available
      try {
        const cachedSales = localStorage.getItem("recentSales");
        if (cachedSales) {
          const transactions = JSON.parse(cachedSales);
          processSalesData(transactions);
          setError("Using cached data - API connection failed");
        } else {
          setPerformanceData(getFallbackData());
        }
      } catch (cacheError) {
        setPerformanceData(getFallbackData());
      }
    } finally {
      setLoading(false);
    }
  };

  // PROCESS REAL SALES DATA
  const processSalesData = (transactions: any[]) => {
    if (!transactions || transactions.length === 0) {
      setPerformanceData({
        dailySales: [],
        totalRevenue: 0,
        totalTransactions: 0,
        averageTransactionValue: 0,
        topProducts: [],
        paymentMethodBreakdown: [],
        hourlyData: [],
        dailyRevenueData: [],
      });
      return;
    }

    // Convert to Transaction format if needed
    const formattedTransactions: Transaction[] = transactions.map((t: any) => ({
      _id: t._id || t.id || `trans-${Date.now()}`,
      receiptNumber:
        t.receiptNumber ||
        t.receiptId ||
        `RCPT-${t._id?.slice(-6) || Date.now()}`,
      customerName: t.customerName || t.customer?.name || "Walk-in Customer",
      items:
        t.items?.map((item: any) => ({
          productId: item.productId || item.product?._id || "",
          name: item.name || item.product?.name || "Unknown Product",
          quantity: item.quantity || item.quantitySold || 0,
          price: item.price || item.sellingPrice || 0,
          total: item.total || (item.quantity || 0) * (item.price || 0),
        })) || [],
      total: t.total || t.amount || 0,
      subtotal: t.subtotal || t.total || 0,
      tax: t.tax || 0,
      discount: t.discount || 0,
      amountPaid: t.amountPaid || t.total || 0,
      change: t.change || 0,
      paymentMethod: t.paymentMethod || t.paymentType || "cash",
      status: t.status || "completed",
      createdAt: t.createdAt || t.date || new Date().toISOString(),
      updatedAt: t.updatedAt || t.createdAt || new Date().toISOString(),
    }));

    // Calculate total revenue and transactions
    const totalRevenue = formattedTransactions.reduce(
      (sum, t) => sum + t.total,
      0
    );
    const totalTransactions = formattedTransactions.length;
    const averageTransactionValue =
      totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

    // Calculate top products
    const productMap = new Map<
      string,
      { name: string; quantity: number; revenue: number }
    >();

    formattedTransactions.forEach((transaction) => {
      transaction.items.forEach((item: SaleItem) => {
        const key = item.productId || item.name;
        if (productMap.has(key)) {
          const existing = productMap.get(key)!;
          existing.quantity += item.quantity;
          existing.revenue += item.total;
        } else {
          productMap.set(key, {
            name: item.name,
            quantity: item.quantity,
            revenue: item.total,
          });
        }
      });
    });

    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Calculate payment method breakdown
    const paymentMap = new Map<
      string,
      { method: string; count: number; amount: number }
    >();

    formattedTransactions.forEach((transaction) => {
      const method = transaction.paymentMethod || "cash";
      if (paymentMap.has(method)) {
        const existing = paymentMap.get(method)!;
        existing.count += 1;
        existing.amount += transaction.total;
      } else {
        paymentMap.set(method, {
          method,
          count: 1,
          amount: transaction.total,
        });
      }
    });

    const paymentMethodBreakdown = Array.from(paymentMap.values());

    // Generate hourly data (for today's filter)
    const hourlyData = generateHourlyData(formattedTransactions);

    // Generate daily revenue data
    const dailyRevenueData = generateDailyRevenueData(formattedTransactions);

    setPerformanceData({
      dailySales: formattedTransactions,
      totalRevenue,
      totalTransactions,
      averageTransactionValue,
      topProducts,
      paymentMethodBreakdown,
      hourlyData,
      dailyRevenueData,
    });
  };

  // GENERATE REAL HOURLY DATA FROM TRANSACTIONS
  const generateHourlyData = (
    transactions: Transaction[]
  ): Array<{ hour: string; sales: number; transactions: number }> => {
    const hourlyMap = new Map<
      string,
      { sales: number; transactions: number }
    >();

    // Initialize hours
    const hours = [
      "8 AM",
      "9 AM",
      "10 AM",
      "11 AM",
      "12 PM",
      "1 PM",
      "2 PM",
      "3 PM",
      "4 PM",
      "5 PM",
      "6 PM",
      "7 PM",
      "8 PM",
    ];
    hours.forEach((hour) => {
      hourlyMap.set(hour, { sales: 0, transactions: 0 });
    });

    // Group transactions by hour
    transactions.forEach((transaction) => {
      const transactionDate = new Date(transaction.createdAt);
      const hour = transactionDate.getHours();
      const ampm = hour >= 12 ? "PM" : "AM";
      const hour12 = hour % 12 || 12;
      const hourLabel = `${hour12} ${ampm}`;

      const current = hourlyMap.get(hourLabel) || { sales: 0, transactions: 0 };
      current.sales += transaction.total;
      current.transactions += 1;
      hourlyMap.set(hourLabel, current);
    });

    return hours.map((hour) => ({
      hour,
      sales: hourlyMap.get(hour)?.sales || 0,
      transactions: hourlyMap.get(hour)?.transactions || 0,
    }));
  };

  // GENERATE REAL DAILY REVENUE DATA
  const generateDailyRevenueData = (
    transactions: Transaction[]
  ): Array<{ date: string; revenue: number; transactions: number }> => {
    const dailyMap = new Map<
      string,
      { revenue: number; transactions: number }
    >();

    // Group transactions by date
    transactions.forEach((transaction) => {
      const transactionDate = new Date(transaction.createdAt);
      const dateKey = transactionDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });

      const current = dailyMap.get(dateKey) || { revenue: 0, transactions: 0 };
      current.revenue += transaction.total;
      current.transactions += 1;
      dailyMap.set(dateKey, current);
    });

    // Convert to array and sort by date
    return Array.from(dailyMap.entries())
      .map(([date, data]) => ({
        date,
        revenue: data.revenue,
        transactions: data.transactions,
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  // FALLBACK DATA (ONLY USED IF NO REAL DATA AVAILABLE)
  const getFallbackData = (): SalesPerformanceData => {
    return {
      dailySales: [],
      totalRevenue: 0,
      totalTransactions: 0,
      averageTransactionValue: 0,
      topProducts: [],
      paymentMethodBreakdown: [],
      hourlyData: [],
      dailyRevenueData: [],
    };
  };

  const formatCurrency = (amount: number) => {
    return (
      new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount) + " XAF"
    );
  };

  const formatCompactCurrency = (amount: number) => {
    if (amount >= 1000000) {
      return (amount / 1000000).toFixed(1) + "M";
    }
    if (amount >= 1000) {
      return (amount / 1000).toFixed(0) + "K";
    }
    return amount.toString();
  };

  // Colors for charts
  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8"];

  if (loading) {
    return (
      <div className="sales-performance-loading">
        <div className="loading-spinner"></div>
        <p>Loading real sales data...</p>
      </div>
    );
  }

  return (
    <div className="sales-performance-page">
      {/* Header */}
      <div className="performance-header">
        <div className="header-left">
          <button className="back-btn" onClick={() => navigate("/dashboard")}>
            ← Back to Dashboard
          </button>
          <h1>Sales Performance Analytics</h1>
          <p className="page-subtitle">
            Real-time sales data from your actual transactions
          </p>
          <div className="data-info">
            <span className="data-badge">
              {performanceData?.totalTransactions || 0} Real Transactions
            </span>
            <span className="data-period">
              Period:{" "}
              {timeFilter === "today"
                ? "Today"
                : timeFilter === "week"
                ? "Last 7 Days"
                : "Last 30 Days"}
            </span>
          </div>
        </div>
        <div className="header-right">
          <div className="time-filter-buttons">
            <button
              className={`filter-btn ${timeFilter === "today" ? "active" : ""}`}
              onClick={() => setTimeFilter("today")}
            >
              Today
            </button>
            <button
              className={`filter-btn ${timeFilter === "week" ? "active" : ""}`}
              onClick={() => setTimeFilter("week")}
            >
              Last 7 Days
            </button>
            <button
              className={`filter-btn ${timeFilter === "month" ? "active" : ""}`}
              onClick={() => setTimeFilter("month")}
            >
              Last 30 Days
            </button>
          </div>
          <button className="refresh-btn" onClick={fetchSalesData}>
            🔄 Refresh Real Data
          </button>
        </div>
      </div>

      {/* KPI Cards - Now showing REAL data */}
      <div className="kpi-cards">
        <div className="kpi-card revenue">
          <div className="kpi-icon">💰</div>
          <div className="kpi-content">
            <h3>Total Revenue</h3>
            <p className="kpi-value">
              {performanceData
                ? formatCurrency(performanceData.totalRevenue)
                : "0 XAF"}
            </p>
            <p className="kpi-subtitle">
              From {performanceData?.totalTransactions || 0} real transactions
            </p>
          </div>
        </div>

        <div className="kpi-card transactions">
          <div className="kpi-icon">🛒</div>
          <div className="kpi-content">
            <h3>Transactions</h3>
            <p className="kpi-value">
              {performanceData?.totalTransactions || 0}
            </p>
            <p className="kpi-subtitle">
              Avg:{" "}
              {performanceData
                ? formatCurrency(performanceData.averageTransactionValue)
                : "0 XAF"}
            </p>
          </div>
        </div>

        <div className="kpi-card items">
          <div className="kpi-icon">📦</div>
          <div className="kpi-content">
            <h3>Items Sold</h3>
            <p className="kpi-value">
              {performanceData?.topProducts.reduce(
                (sum, p) => sum + p.quantity,
                0
              ) || 0}
            </p>
            <p className="kpi-subtitle">
              Across {performanceData?.topProducts.length || 0} products
            </p>
          </div>
        </div>

        <div className="kpi-card average">
          <div className="kpi-icon">📊</div>
          <div className="kpi-content">
            <h3>Avg. Basket Size</h3>
            <p className="kpi-value">
              {performanceData && performanceData.totalTransactions > 0
                ? (
                    performanceData.topProducts.reduce(
                      (sum, p) => sum + p.quantity,
                      0
                    ) / performanceData.totalTransactions
                  ).toFixed(1)
                : "0.0"}
            </p>
            <p className="kpi-subtitle">Items per transaction</p>
          </div>
        </div>
      </div>

      {/* Charts Grid - Now using REAL data */}
      <div className="charts-grid">
        {/* Daily Revenue Chart - REAL DATA */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Daily Revenue Trend</h3>
            <span className="chart-period">
              {timeFilter === "today"
                ? "Today"
                : timeFilter === "week"
                ? "Last 7 Days"
                : "Last 30 Days"}
            </span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              {performanceData?.dailyRevenueData &&
              performanceData.dailyRevenueData.length > 0 ? (
                <BarChart data={performanceData.dailyRevenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis
                    tickFormatter={(value: any) => formatCompactCurrency(value)}
                  />
                  <Tooltip
                    formatter={(value: any) => [
                      formatCurrency(Number(value)),
                      "Revenue",
                    ]}
                  />
                  <Legend />
                  <Bar dataKey="revenue" fill="#8884d8" name="Revenue (XAF)" />
                </BarChart>
              ) : (
                <div className="no-data-chart">
                  <p>No revenue data available for this period</p>
                  <small>Complete sales to see data here</small>
                </div>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Products Chart - REAL DATA */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Top Products by Revenue</h3>
            <span className="chart-period">Actual sales</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              {performanceData?.topProducts &&
              performanceData.topProducts.length > 0 ? (
                <BarChart
                  data={performanceData.topProducts}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    tickFormatter={(value: any) => formatCompactCurrency(value)}
                  />
                  <YAxis type="category" dataKey="name" width={90} />
                  <Tooltip
                    formatter={(value: any) => [
                      formatCurrency(Number(value)),
                      "Revenue",
                    ]}
                  />
                  <Legend />
                  <Bar dataKey="revenue" fill="#82ca9d" name="Revenue (XAF)" />
                </BarChart>
              ) : (
                <div className="no-data-chart">
                  <p>No product sales data available</p>
                  <small>Products will appear after sales</small>
                </div>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Methods Chart - REAL DATA */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Payment Methods</h3>
            <span className="chart-period">Actual usage</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              {performanceData?.paymentMethodBreakdown &&
              performanceData.paymentMethodBreakdown.length > 0 ? (
                <PieChart>
                  <Pie
                    data={performanceData.paymentMethodBreakdown}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ method, percent }) =>
                      `${method}: ${((percent || 0) * 100).toFixed(0)}%`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="count"
                    nameKey="method"
                  >
                    {performanceData.paymentMethodBreakdown.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: any, _name: any, props: any) => [
                      `${value} transactions (${formatCurrency(
                        props.payload.amount
                      )})`,
                      props.payload.method.toUpperCase(),
                    ]}
                  />
                  <Legend />
                </PieChart>
              ) : (
                <div className="no-data-chart">
                  <p>No payment method data</p>
                  <small>Complete sales with different payment methods</small>
                </div>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Hourly Sales Pattern - REAL DATA */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Hourly Sales Pattern</h3>
            <span className="chart-period">Today</span>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              {performanceData?.hourlyData &&
              performanceData.hourlyData.length > 0 ? (
                <LineChart data={performanceData.hourlyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="hour" />
                  <YAxis
                    tickFormatter={(value: any) => formatCompactCurrency(value)}
                  />
                  <Tooltip
                    formatter={(value: any, name: any) => {
                      if (name === "sales") {
                        return [formatCurrency(Number(value)), "Revenue"];
                      }
                      return [value, "Transactions"];
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="sales"
                    stroke="#8884d8"
                    name="Revenue (XAF)"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="transactions"
                    stroke="#82ca9d"
                    name="Transactions"
                    strokeWidth={2}
                  />
                </LineChart>
              ) : (
                <div className="no-data-chart">
                  <p>No hourly data available</p>
                  <small>Complete sales throughout the day</small>
                </div>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Transactions Table - REAL DATA */}
      <div className="recent-transactions">
        <div className="section-header">
          <h3>
            Recent Real Transactions ({performanceData?.dailySales.length || 0})
          </h3>
          <button
            className="view-all-btn"
            onClick={() => navigate("/transactions")}
          >
            View All →
          </button>
        </div>
        <div className="transactions-table">
          <table>
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Time</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Amount</th>
                <th>Payment</th>
              </tr>
            </thead>
            <tbody>
              {performanceData?.dailySales &&
              performanceData.dailySales.length > 0 ? (
                performanceData.dailySales
                  .sort(
                    (a, b) =>
                      new Date(b.createdAt).getTime() -
                      new Date(a.createdAt).getTime()
                  )
                  .slice(0, 5)
                  .map((transaction) => (
                    <tr key={transaction._id}>
                      <td className="receipt-cell">
                        {transaction.receiptNumber}
                      </td>
                      <td className="time-cell">
                        {new Date(transaction.createdAt).toLocaleTimeString(
                          [],
                          {
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </td>
                      <td className="customer-cell">
                        {transaction.customerName || "Walk-in"}
                      </td>
                      <td className="items-cell">
                        {transaction.items.reduce(
                          (sum, item) => sum + item.quantity,
                          0
                        )}{" "}
                        items
                      </td>
                      <td className="amount-cell">
                        {formatCurrency(transaction.total)}
                      </td>
                      <td className="payment-cell">
                        <span
                          className={`payment-badge ${transaction.paymentMethod}`}
                        >
                          {transaction.paymentMethod.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))
              ) : (
                <tr>
                  <td colSpan={6} className="no-data-row">
                    <div className="no-transactions">
                      <div className="no-data-icon">📄</div>
                      <p>No real transactions found for this period</p>
                      <small>Complete sales in your POS to see data here</small>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          ⚠️ {error}
          <button onClick={fetchSalesData} className="retry-btn">
            Try Again
          </button>
        </div>
      )}

      {/* Data Source Info */}
      <div className="data-source-info">
        <p>
          <strong>Data Source:</strong> Real sales data from your POS system
          database
          {performanceData?.totalTransactions === 0 &&
            " - No sales data available yet"}
        </p>
        <p>
          <small>
            Last updated: {new Date().toLocaleTimeString()} | Transactions
            loaded: {performanceData?.totalTransactions || 0} | Total revenue:{" "}
            {performanceData
              ? formatCurrency(performanceData.totalRevenue)
              : "0 XAF"}
          </small>
        </p>
      </div>
    </div>
  );
};

export default SalesPerformancePage;
