import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Dashboard.css";

interface SaleItem {
  name: string;
  price: number;
  quantity: number;
  total: number;
}

interface SaleReceipt {
  _id: string;
  receiptNumber: string;
  total: number;
  subtotal: number;
  discount: number;
  tax: number;
  amountPaid: number;
  balance: number;
  change: number;
  paymentMethod: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  items: SaleItem[];
  createdAt: string;
  date?: string;
  cashierName?: string;
  status: string;
  paymentStatus: string;
}

interface DashboardStats {
  userTotal: number;
  generalTotal: number;
  userProfit: number;
  generalProfit: number;
  userItems: number;
  generalItems: number;
  userTransactions: number;
  generalTransactions: number;
  pendingCount: number;
  pendingTotal: number;
}

type UserRole = "salesperson" | "admin" | "manager";

// Define User interface
interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: UserRole;
}

const Dashboard = () => {
  // Get user from localStorage
  const getUserFromStorage = (): User | null => {
    try {
      const userString = localStorage.getItem("user");
      if (userString) {
        const user = JSON.parse(userString);
        return {
          name: user.name || user.username || "User",
          email: user.email || "",
          role: user.role || "salesperson",
        };
      }
    } catch (error) {
      console.error("Error parsing user from localStorage:", error);
    }
    return null;
  };

  const [user, setUser] = useState<User | null>(getUserFromStorage());
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats>({
    userTotal: 0,
    generalTotal: 0,
    userProfit: 0,
    generalProfit: 0,
    userItems: 0,
    generalItems: 0,
    userTransactions: 0,
    generalTransactions: 0,
    pendingCount: 0,
    pendingTotal: 0,
  });

  const [salesReceipts, setSalesReceipts] = useState<SaleReceipt[]>([]);
  const [greeting, setGreeting] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [performanceRating, setPerformanceRating] = useState("");
  const [dailyStats, setDailyStats] = useState({
    totalSales: 0,
    totalTransactions: 0,
    averageSale: 0,
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  useEffect(() => {
    setGreeting(getGreeting());
    const interval = setInterval(() => setGreeting(getGreeting()), 60000);
    return () => clearInterval(interval);
  }, []);

  // Get user from localStorage on component mount
  useEffect(() => {
    const storedUser = getUserFromStorage();
    if (storedUser) {
      setUser(storedUser);
    } else {
      navigate("/login");
    }
  }, []);

  // CRITICAL FUNCTION: Filter transactions to show only today's sales
  const filterTodaySalesOnly = (transactions: SaleReceipt[]): SaleReceipt[] => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return transactions.filter((sale) => {
      const saleDate = new Date(sale.createdAt || sale.date || new Date());
      return saleDate >= today && saleDate < tomorrow;
    });
  };

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      // Fetch today's sales only
      let salesData: any[] = [];
      const todayRes = await fetch("http://localhost:5000/api/sales/today", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (todayRes.ok) {
        const todayData = await todayRes.json();

        if (todayData.success) {
          if (todayData.data?.sales) salesData = todayData.data.sales;
          else if (todayData.sales) salesData = todayData.sales;
          else if (todayData.data) salesData = todayData.data;
        } else if (Array.isArray(todayData)) {
          salesData = todayData;
        }
      }

      // If no data from today endpoint, try general sales endpoint
      if (salesData.length === 0) {
        try {
          const salesRes = await fetch("http://localhost:5000/api/sales", {
            headers: { Authorization: `Bearer ${token}` },
          });

          if (salesRes.ok) {
            const salesResponse = await salesRes.json();

            if (salesResponse.success) {
              if (salesResponse.data?.sales)
                salesData = salesResponse.data.sales;
              else if (salesResponse.sales) salesData = salesResponse.sales;
              else if (salesResponse.data) salesData = salesResponse.data;
            } else if (Array.isArray(salesResponse)) {
              salesData = salesResponse;
            }
          }
        } catch (err) {
          console.log("General sales endpoint failed:", err);
        }
      }

      // Transform data to our structure
      const allSales: SaleReceipt[] = salesData
        .filter((sale: any) => {
          if (!sale) return false;
          return true;
        })
        .map((sale: any) => {
          try {
            const items = Array.isArray(sale.items)
              ? sale.items.map((item: any) => ({
                  name: item.name || item.productName || "Unknown Product",
                  price: item.price || 0,
                  quantity: item.quantity || 0,
                  total: item.total || (item.price || 0) * (item.quantity || 0),
                }))
              : [];

            return {
              _id: sale._id || sale.id || `sale-${Date.now()}`,
              receiptNumber:
                sale.receiptNumber ||
                `RCPT-${
                  sale._id?.slice(-8)?.toUpperCase() ||
                  Math.random().toString(36).substr(2, 9).toUpperCase()
                }`,
              total: sale.total || sale.amount || 0,
              subtotal: sale.subtotal || sale.total || 0,
              discount: sale.discount || 0,
              tax: sale.tax || 0,
              amountPaid: sale.amountPaid || 0,
              balance:
                sale.balance || (sale.total || 0) - (sale.amountPaid || 0),
              change: sale.change || 0,
              paymentMethod: sale.paymentMethod || "cash",
              customerName: sale.customerName || "Walk-in Customer",
              customerPhone: sale.customerPhone || "",
              customerEmail: sale.customerEmail || "",
              items: items,
              createdAt:
                sale.createdAt || sale.date || new Date().toISOString(),
              date: sale.date || sale.createdAt || new Date().toISOString(),
              cashierName: sale.cashierName || sale.cashier || "System",
              status: sale.status || "completed",
              paymentStatus: sale.paymentStatus || "paid",
            };
          } catch (err) {
            console.error("Error transforming sale:", sale, err);
            return null;
          }
        })
        .filter(Boolean) as SaleReceipt[];

      // CRITICAL: For salesperson, show ONLY today's sales
      let filteredSales = allSales;
      if (user?.role === "salesperson") {
        filteredSales = filterTodaySalesOnly(allSales);
      }

      // Sort by date (newest first)
      filteredSales.sort(
        (a: SaleReceipt, b: SaleReceipt) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      setSalesReceipts(filteredSales);

      // Calculate daily stats
      const completedSales = filteredSales.filter(
        (sale) => sale.status === "completed"
      );
      const totalSales = completedSales.reduce(
        (sum, sale) => sum + sale.total,
        0
      );
      const totalTransactions = completedSales.length;
      const averageSale =
        totalTransactions > 0 ? totalSales / totalTransactions : 0;

      setDailyStats({
        totalSales,
        totalTransactions,
        averageSale,
      });

      // Update stats
      setStats((prev) => ({
        ...prev,
        userTotal: totalSales,
        userItems: completedSales.reduce(
          (sum, sale) =>
            sum +
            sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
          0
        ),
        userTransactions: totalTransactions,
      }));
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
    }
  };

  useEffect(() => {
    fetchDashboardData();

    // Refresh every 30 seconds
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, [navigate, user?.role]); // Add user.role to dependencies

  // Calculate performance rating
  useEffect(() => {
    const avgTransactions = 10; // Baseline average
    const rating =
      dailyStats.totalTransactions >= avgTransactions * 1.5
        ? "Excellent"
        : dailyStats.totalTransactions >= avgTransactions
        ? "Good"
        : dailyStats.totalTransactions >= avgTransactions * 0.5
        ? "Average"
        : "Needs Improvement";
    setPerformanceRating(rating);
  }, [dailyStats.totalTransactions]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    window.location.href = "/login";
  };

  const canSeeInventory = user?.role !== "salesperson";

  const handleSalesPerformanceClick = () => {
    navigate("/sales-performance");
  };

  const handleTransactionsClick = () => {
    navigate("/transactions");
  };

  const handleItemsSoldClick = () => {
    navigate("/items-sold");
  };

  const handleViewReceipt = (sale: SaleReceipt) => {
    navigate(`/receipt/${sale._id}`);
  };

  const handlePrintReceipt = (sale: SaleReceipt) => {
    navigate(`/receipt/${sale._id}?print=true`);
  };

  const handleCompletePendingSale = async (saleId: string) => {
    if (window.confirm("Complete this pending sale?")) {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(
          `http://localhost:5000/api/sales/${saleId}/complete`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (res.ok) {
          alert("Sale completed successfully!");
          fetchDashboardData();
        }
      } catch (err) {
        console.error("Error completing sale:", err);
        alert("Failed to complete sale");
      }
    }
  };

  // Filter receipts by search term
  const filteredReceipts = salesReceipts.filter((sale) => {
    if (!searchTerm.trim()) return true;

    const term = searchTerm.toLowerCase();
    return (
      sale.receiptNumber.toLowerCase().includes(term) ||
      sale.customerName.toLowerCase().includes(term) ||
      sale.customerPhone?.toLowerCase().includes(term) ||
      sale.items.some((item) => item.name.toLowerCase().includes(term))
    );
  });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US").format(amount) + " FCFA";
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-US").format(num);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Get first name from full name
  const getFirstName = (fullName: string) => {
    return fullName.split(" ")[0];
  };

  // Check if transaction is from today
  const isFromToday = (dateString: string) => {
    const saleDate = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    return saleDate >= today && saleDate < tomorrow;
  };

  return (
    <div className="dashboard-wrapper">
      {/* Header Section */}
      <div className="dashboard-header">
        <div className="header-left">
          <h1 className="greeting">
            {greeting}, {user ? getFirstName(user.name) : "User"}!
          </h1>
          <p className="date-display">{currentDate}</p>
          <div className="user-role-badge">
            <span className={`role-tag ${user?.role || "salesperson"}`}>
              {user?.role
                ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
                : "Salesperson"}
            </span>
          </div>
        </div>
        <div className="header-right">
          <div className="user-info-header">
            <span className="user-name-display">{user?.name || "User"}</span>
            <button className="logout-btn" onClick={handleLogout}>
              <i className="logout-icon">↩</i>
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Quick Stats Cards */}
      <div className="stats-grid">
        <div
          className="stat-card performance clickable"
          onClick={handleSalesPerformanceClick}
        >
          <div className="stat-icon">💰</div>
          <div className="stat-content">
            <h3 className="stat-title">Today's Revenue</h3>
            <p className="stat-value">{formatCurrency(stats.userTotal)}</p>
            <div className="stat-subtitle">Today's completed sales</div>
          </div>
          <div className="stat-arrow">→</div>
        </div>

        <div
          className="stat-card transactions clickable"
          onClick={handleTransactionsClick}
        >
          <div className="stat-icon">🛒</div>
          <div className="stat-content">
            <h3 className="stat-title">Today's Transactions</h3>
            <p className="stat-value">{formatNumber(stats.userTransactions)}</p>
          </div>
          <div className="stat-arrow">→</div>
        </div>

        <div className="stat-card pending-sales">
          <div className="stat-icon">⏸️</div>
          <div className="stat-content">
            <h3 className="stat-title">Pending Sales</h3>
            <p className="stat-value">{formatNumber(stats.pendingCount)}</p>
            <div className="stat-subtitle">
              {formatCurrency(stats.pendingTotal)} due
            </div>
          </div>
          <Link to="/pending-sales" className="stat-link">
            View All →
          </Link>
        </div>

        <div
          className="stat-card items clickable"
          onClick={handleItemsSoldClick}
        >
          <div className="stat-icon">📦</div>
          <div className="stat-content">
            <h3 className="stat-title">Today's Average Sale</h3>
            <p className="stat-value">
              {formatCurrency(dailyStats.averageSale)}
            </p>
            <div className="stat-subtitle">
              From {salesReceipts.length} sales today
            </div>
          </div>
          <div className="stat-arrow">→</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <h2 className="section-title">Quick Actions</h2>
        <div className="actions-grid">
          <Link to="/make-sale" className="action-card primary">
            <div className="action-icon">💵</div>
            <div className="action-content">
              <h3>Make a Sale</h3>
              <p>Process new customer purchases</p>
            </div>
            <div className="action-arrow">→</div>
          </Link>

          <Link to="/receipts" className="action-card secondary">
            <div className="action-icon">🧾</div>
            <div className="action-content">
              <h3>View Today's Receipts</h3>
              <p>Browse today's transaction records</p>
            </div>
            <div className="action-arrow">→</div>
          </Link>

          <Link
            to="/pending-sales"
            className="action-card tertiary pending-action"
          >
            <div className="action-icon">⏸️</div>
            <div className="action-content">
              <h3>Pending Sales</h3>
              <p>Complete unpaid transactions</p>
              {stats.pendingCount > 0 && (
                <div className="pending-badge">
                  {stats.pendingCount} pending
                </div>
              )}
            </div>
            <div className="action-arrow">→</div>
          </Link>

          {/* Only show Inventory for users who can see it */}
          {canSeeInventory && (
            <Link to="/products" className="action-card success">
              <div className="action-icon">📦</div>
              <div className="action-content">
                <h3>Inventory</h3>
                <p>Manage products and stock</p>
              </div>
              <div className="action-arrow">→</div>
            </Link>
          )}
        </div>
      </div>

      {/* Today's Transactions */}
      <div className="recent-transactions">
        <div className="transactions-header">
          <h2 className="section-title">Today's Sales Transactions</h2>
          <div className="transactions-controls">
            <div className="search-container">
              <input
                type="text"
                className="search-input"
                placeholder="Search today's receipts, customers, or items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <span className="search-icon">🔍</span>
            </div>
          </div>
        </div>

        {filteredReceipts.length === 0 ? (
          <div className="no-data">
            <div className="empty-state">
              <div className="empty-icon">📄</div>
              <h3>No sales transactions today</h3>
              <p>
                {searchTerm
                  ? "No today's sales match your search criteria"
                  : "No sales made today yet. Start by making your first sale!"}
              </p>
              {!searchTerm && (
                <button
                  className="make-first-sale-btn"
                  onClick={() => navigate("/make-sale")}
                >
                  Make Your First Sale Today
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="transactions-table-container">
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th className="column-receipt">Receipt #</th>
                    <th className="column-customer">Customer</th>
                    <th className="column-items">Items</th>
                    <th className="column-total">Total</th>
                    <th className="column-time">Time</th>
                    <th className="column-payment">Payment</th>
                    <th className="column-status">Status</th>
                    <th className="column-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReceipts.slice(0, 10).map((sale) => (
                    <tr
                      key={sale._id}
                      className={`transaction-row status-${sale.status}`}
                    >
                      <td className="column-receipt">
                        <div className="receipt-info">
                          <div className="receipt-number">
                            {sale.receiptNumber}
                          </div>
                          {sale.status === "pending" && (
                            <div className="pending-indicator">PENDING</div>
                          )}
                          {/* Show if transaction is from today */}
                          {isFromToday(sale.createdAt) && (
                            <div className="today-indicator">TODAY</div>
                          )}
                        </div>
                      </td>
                      <td className="column-customer">
                        <div className="customer-info">
                          <div className="customer-name">
                            {sale.customerName}
                          </div>
                          {sale.customerPhone && (
                            <div className="customer-phone">
                              {sale.customerPhone}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="column-items">
                        <div className="items-summary">
                          <div className="items-count">
                            {sale.items.length} item
                            {sale.items.length !== 1 ? "s" : ""}
                          </div>
                          {sale.items.length > 0 && (
                            <div className="items-list">
                              {sale.items.slice(0, 2).map((item, index) => (
                                <div key={index} className="item-row">
                                  <span className="item-name">{item.name}</span>
                                  <span className="item-quantity">
                                    × {item.quantity}
                                  </span>
                                </div>
                              ))}
                              {sale.items.length > 2 && (
                                <div className="more-items">
                                  +{sale.items.length - 2} more items
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="column-total">
                        <div className="amount-info">
                          <div className="amount-total">
                            {formatCurrency(sale.total)}
                          </div>
                          {sale.status === "pending" && sale.balance > 0 && (
                            <div className="balance-due">
                              Due: {formatCurrency(sale.balance)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="column-time">
                        <div className="time-info">
                          <div className="time-primary">
                            {formatTime(sale.createdAt)}
                          </div>
                          <div className="time-secondary">
                            {formatDate(sale.createdAt)}
                          </div>
                        </div>
                      </td>
                      <td className="column-payment">
                        <div className="payment-info">
                          <span
                            className={`payment-method ${sale.paymentMethod}`}
                          >
                            {sale.paymentMethod.toUpperCase()}
                          </span>
                          {sale.status === "pending" && (
                            <div className="payment-progress">
                              Paid: {formatCurrency(sale.amountPaid)}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="column-status">
                        <span className={`status-indicator ${sale.status}`}>
                          {sale.status === "pending"
                            ? sale.paymentStatus.toUpperCase().replace("_", " ")
                            : sale.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="column-actions">
                        {sale.status === "pending" ? (
                          <div className="pending-actions">
                            <button
                              className="action-btn complete-btn"
                              onClick={() =>
                                handleCompletePendingSale(sale._id)
                              }
                            >
                              Complete
                            </button>
                            <button
                              className="action-btn view-btn"
                              onClick={() => handleViewReceipt(sale)}
                            >
                              View
                            </button>
                          </div>
                        ) : (
                          <div className="completed-actions">
                            <button
                              className="action-btn view-btn"
                              onClick={() => handleViewReceipt(sale)}
                            >
                              View
                            </button>
                            <button
                              className="action-btn print-btn"
                              onClick={() => handlePrintReceipt(sale)}
                            >
                              Print
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredReceipts.length > 10 && (
              <div className="table-footer">
                <div className="footer-info">
                  Showing 10 of {filteredReceipts.length} today's transactions
                </div>
                <button
                  className="view-all-transactions-btn"
                  onClick={() => navigate("/receipts")}
                >
                  View All Today's Sales →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer Summary */}
      <div className="footer-summary">
        <div className="summary-card">
          <div className="summary-icon">🏪</div>
          <div className="summary-content">
            <h3>JoDi Bites POS</h3>
            <p>Point of Sale System</p>
            <div className="user-info">
              <span className="user-name">{user?.name || "User"}</span>
              <span className={`user-role ${user?.role || "salesperson"}`}>
                {user?.role
                  ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
                  : "Salesperson"}
              </span>
            </div>
          </div>
          <div className="summary-stats">
            <div className="stat-item">
              <span className="stat-label">Sales Today</span>
              <span className="stat-value">
                {formatNumber(stats.userTransactions)}
              </span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Revenue Today</span>
              <span className="stat-value">
                {formatCurrency(stats.userTotal)}
              </span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Pending Sales</span>
              <span className="stat-value pending">
                {stats.pendingCount} ({formatCurrency(stats.pendingTotal)})
              </span>
            </div>
            <div className="stat-item">
              <span className="stat-label">Performance Today</span>
              <span
                className={`stat-value ${performanceRating
                  .toLowerCase()
                  .replace(" ", "-")}`}
              >
                {performanceRating}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
