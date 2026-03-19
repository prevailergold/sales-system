// Transactions.tsx - Updated with warnings fixed
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Transactions.css";

interface TransactionItem {
  id: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  discount: number;
  tax: number;
}

interface Transaction {
  _id: string;
  id: string;
  date: string;
  items: TransactionItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  change: number;
  paymentMethod: string;
  receiptNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  status: string;
  createdAt: string;
}

const Transactions = () => {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<
    Transaction[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<
    "today" | "week" | "month" | "all"
  >("week");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [exportLoading, setExportLoading] = useState(false);

  useEffect(() => {
    fetchTransactions();
  }, [timeFilter, statusFilter]);

  useEffect(() => {
    filterTransactions();
  }, [transactions, searchTerm]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      // Build query parameters
      const params = new URLSearchParams();

      if (statusFilter !== "all") {
        params.append("status", statusFilter);
      }

      // For time filter, we'll filter on frontend or backend depending on your API
      // Currently using backend's date filtering
      const endpoint = `http://localhost:5000/api/transactions?${params.toString()}`;

      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();

        // Filter by time on frontend if needed
        let filteredData = data;
        if (timeFilter !== "all") {
          filteredData = filterTransactionsByTime(data, timeFilter);
        }

        setTransactions(filteredData);
        setFilteredTransactions(filteredData);
      } else {
        console.error("Failed to fetch transactions:", response.status);
        // Fallback to API in server.js
        fetchFromLocalApi();
      }
    } catch (error) {
      console.error("Error fetching transactions:", error);
      fetchFromLocalApi();
    } finally {
      setLoading(false);
    }
  };

  const fetchFromLocalApi = async () => {
    try {
      // Removed unused token variable
      const response = await fetch("http://localhost:5000/api/transactions", {
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        let filteredData = data;
        if (timeFilter !== "all") {
          filteredData = filterTransactionsByTime(data, timeFilter);
        }
        setTransactions(filteredData);
        setFilteredTransactions(filteredData);
      }
    } catch (error) {
      console.error("Error fetching from local API:", error);
    }
  };

  const filterTransactionsByTime = (data: Transaction[], filter: string) => {
    const now = new Date();
    let startDate: Date;

    switch (filter) {
      case "today":
        startDate = new Date(now.setHours(0, 0, 0, 0));
        break;
      case "week":
        startDate = new Date(now.setDate(now.getDate() - 7));
        break;
      case "month":
        startDate = new Date(now.setMonth(now.getMonth() - 1));
        break;
      default:
        return data;
    }

    return data.filter((transaction) => {
      const transactionDate = new Date(
        transaction.date || transaction.createdAt
      );
      return transactionDate >= startDate;
    });
  };

  const filterTransactions = () => {
    let filtered = [...transactions];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.receiptNumber?.toLowerCase().includes(term) ||
          t.customerName?.toLowerCase().includes(term) ||
          t.customerPhone?.toLowerCase().includes(term) ||
          t.customerEmail?.toLowerCase().includes(term) ||
          t.items?.some((item) => item.name.toLowerCase().includes(term))
      );
    }

    setFilteredTransactions(filtered);
    setCurrentPage(1);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US").format(amount) + " XAF";
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";

    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (error) {
      return "Invalid Date";
    }
  };

  const getTransactionStats = () => {
    const total = filteredTransactions.reduce((sum, t) => sum + t.total, 0);
    const avgTransaction =
      filteredTransactions.length > 0 ? total / filteredTransactions.length : 0;

    const paymentMethods = filteredTransactions.reduce((acc, t) => {
      const method = t.paymentMethod || "Unknown";
      acc[method] = (acc[method] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const busiestHour = filteredTransactions.reduce((acc, t) => {
      try {
        const date = new Date(t.date || t.createdAt);
        const hour = date.getHours();
        acc[hour] = (acc[hour] || 0) + 1;
      } catch (error) {
        // Skip invalid dates
      }
      return acc;
    }, {} as Record<number, number>);

    const peakHour = Object.entries(busiestHour).reduce(
      (max, [hour, count]) =>
        count > max.count ? { hour: parseInt(hour), count } : max,
      { hour: 0, count: 0 }
    );

    // Get total items sold
    const totalItems = filteredTransactions.reduce((sum, t) => {
      return (
        sum + t.items.reduce((itemSum, item) => itemSum + item.quantity, 0)
      );
    }, 0);

    return { total, avgTransaction, paymentMethods, peakHour, totalItems };
  };

  const stats = getTransactionStats();

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredTransactions.slice(
    indexOfFirstItem,
    indexOfLastItem
  );
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);

  const handlePrint = (receiptNumber: string) => {
    // Implement print functionality
    // Create a print-friendly receipt in a new window
    const receiptWindow = window.open("", "_blank");
    if (receiptWindow) {
      receiptWindow.document.write(`
        <html>
          <head>
            <title>Receipt ${receiptNumber}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              .receipt { max-width: 400px; margin: 0 auto; }
              .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; }
              .item { display: flex; justify-content: space-between; margin: 5px 0; }
              .total { border-top: 2px solid #000; padding-top: 10px; margin-top: 10px; }
              .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
              @media print { body { margin: 0; padding: 0; } }
            </style>
          </head>
          <body>
            <div class="receipt">
              <div class="header">
                <h2>JoDi Bites POS</h2>
                <p>Receipt: ${receiptNumber}</p>
                <p>Date: ${new Date().toLocaleDateString()}</p>
              </div>
              <p>Please collect your receipt from the counter.</p>
              <p>Thank you for your purchase!</p>
              <div class="footer">
                <p>Powered by JoDi Bites POS System</p>
              </div>
            </div>
          </body>
        </html>
      `);
      receiptWindow.document.close();
      receiptWindow.focus();
      receiptWindow.print();
    }
  };

  const handleView = (transactionId: string) => {
    navigate(`/receipt/${transactionId}`);
  };

  const handleExport = async () => {
    try {
      setExportLoading(true);
      // Removed unused token variable

      // Build export URL with current filters
      const params = new URLSearchParams();
      if (statusFilter !== "all") {
        params.append("status", statusFilter);
      }

      // For now, we'll export the current filtered data
      const headers = [
        "Receipt #",
        "Customer",
        "Phone",
        "Email",
        "Items",
        "Total Amount",
        "Payment Method",
        "Date",
        "Status",
      ];
      const csvRows = [];

      // Add headers
      csvRows.push(headers.join(","));

      // Add data rows
      filteredTransactions.forEach((transaction) => {
        const itemsList = transaction.items
          .map(
            (item) =>
              `${item.name} (${item.quantity} × ${formatCurrency(item.price)})`
          )
          .join("; ");

        csvRows.push(
          [
            `"${transaction.receiptNumber}"`,
            `"${transaction.customerName || "Walk-in Customer"}"`,
            `"${transaction.customerPhone || "N/A"}"`,
            `"${transaction.customerEmail || "N/A"}"`,
            `"${itemsList}"`,
            transaction.total,
            transaction.paymentMethod,
            formatDate(transaction.date || transaction.createdAt),
            transaction.status,
          ].join(",")
        );
      });

      const csv = csvRows.join("\n");
      const blob = new Blob([csv], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `transactions-export-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error exporting transactions:", error);
      alert("Failed to export transactions. Please try again.");
    } finally {
      setExportLoading(false);
    }
  };

  const refreshTransactions = () => {
    fetchTransactions();
  };

  return (
    <div className="transactions-wrapper">
      {/* Header */}
      <div className="transactions-header">
        <button className="back-btn" onClick={() => navigate("/dashboard")}>
          ← Back to Dashboard
        </button>
        <div className="header-content">
          <h1>Transactions History</h1>
          <p>View and manage all sales transactions</p>
        </div>
        <div className="header-stats">
          <div className="stat-badge">
            <span className="stat-label">Total Transactions</span>
            <span className="stat-value">{filteredTransactions.length}</span>
          </div>
          <div className="stat-badge">
            <span className="stat-label">Total Revenue</span>
            <span className="stat-value">{formatCurrency(stats.total)}</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="controls-section">
        <div className="filter-row">
          <div className="time-filter">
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
              This Week
            </button>
            <button
              className={`filter-btn ${timeFilter === "month" ? "active" : ""}`}
              onClick={() => setTimeFilter("month")}
            >
              This Month
            </button>
            <button
              className={`filter-btn ${timeFilter === "all" ? "active" : ""}`}
              onClick={() => setTimeFilter("all")}
            >
              All Time
            </button>
          </div>

          <div className="status-filter">
            <select
              className="status-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="search-section">
          <div className="search-container">
            <input
              type="text"
              className="search-input"
              placeholder="Search by receipt #, customer, phone, email, or item..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <span className="search-icon">🔍</span>
          </div>
          <div className="action-buttons">
            <button
              className="refresh-btn"
              onClick={refreshTransactions}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "🔄 Refresh"}
            </button>
            <button
              className="export-btn"
              onClick={handleExport}
              disabled={exportLoading || filteredTransactions.length === 0}
            >
              {exportLoading ? "Exporting..." : "📊 Export Data"}
            </button>
          </div>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="stats-summary">
        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-details">
            <h3>Average Transaction</h3>
            <p className="stat-value">{formatCurrency(stats.avgTransaction)}</p>
            <p className="stat-subtitle">Per transaction</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🛒</div>
          <div className="stat-details">
            <h3>Total Items Sold</h3>
            <p className="stat-value">{stats.totalItems.toLocaleString()}</p>
            <p className="stat-subtitle">Across all transactions</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">💳</div>
          <div className="stat-details">
            <h3>Payment Methods</h3>
            <div className="payment-methods">
              {Object.entries(stats.paymentMethods).map(([method, count]) => (
                <span key={method} className="payment-method">
                  {method}: {count}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">⏰</div>
          <div className="stat-details">
            <h3>Peak Hour</h3>
            <p className="stat-value">
              {stats.peakHour.hour}:00 ({stats.peakHour.count} transactions)
            </p>
            <p className="stat-subtitle">Most active time</p>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="transactions-table-section">
        <div className="table-header">
          <h2>Transaction Details</h2>
          <div className="table-info">
            Showing {indexOfFirstItem + 1}-
            {Math.min(indexOfLastItem, filteredTransactions.length)} of{" "}
            {filteredTransactions.length} transactions
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Loading transactions...</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="transactions-table">
                <thead>
                  <tr>
                    <th>Receipt #</th>
                    <th>Customer</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Date & Time</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="no-data">
                        <div className="empty-state">
                          <div className="empty-icon">📄</div>
                          <h3>No transactions found</h3>
                          <p>Try adjusting your search or filter</p>
                          <button
                            className="retry-btn"
                            onClick={fetchTransactions}
                          >
                            Retry Loading
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    currentItems.map((transaction) => (
                      <tr
                        key={transaction._id || transaction.id}
                        className="transaction-row"
                      >
                        <td className="receipt-number">
                          <div className="receipt-badge">
                            {transaction.receiptNumber ||
                              `TXN-${transaction.id?.slice(-6)}`}
                          </div>
                        </td>
                        <td className="customer">
                          <div className="customer-info">
                            <div className="customer-name">
                              {transaction.customerName || "Walk-in Customer"}
                            </div>
                            {transaction.customerPhone && (
                              <div className="customer-phone">
                                📞 {transaction.customerPhone}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="items">
                          <div className="items-list">
                            {transaction.items
                              .slice(0, 2)
                              .map((item, index) => (
                                <span key={index} className="item-tag">
                                  {item.name} ×{item.quantity}
                                </span>
                              ))}
                            {transaction.items.length > 2 && (
                              <span className="more-items">
                                +{transaction.items.length - 2} more
                              </span>
                            )}
                            {transaction.items.length === 0 && (
                              <span className="no-items">No items</span>
                            )}
                          </div>
                        </td>
                        <td className="amount">
                          <div className="amount-details">
                            <div className="amount-badge">
                              {formatCurrency(transaction.total)}
                            </div>
                            {transaction.discount > 0 && (
                              <div className="discount-badge">
                                -{formatCurrency(transaction.discount)}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="date-time">
                          {formatDate(
                            transaction.date || transaction.createdAt
                          )}
                        </td>
                        <td className="payment-method">
                          <span
                            className={`payment-badge ${
                              transaction.paymentMethod?.toLowerCase() ||
                              "unknown"
                            }`}
                          >
                            {transaction.paymentMethod || "Unknown"}
                          </span>
                        </td>
                        <td className="status">
                          <span
                            className={`status-badge ${transaction.status}`}
                          >
                            {transaction.status || "Unknown"}
                          </span>
                        </td>
                        <td className="actions">
                          <button
                            className="view-btn"
                            onClick={() =>
                              handleView(transaction._id || transaction.id)
                            }
                            title="View Details"
                          >
                            👁️
                          </button>
                          <button
                            className="print-btn"
                            onClick={() =>
                              handlePrint(transaction.receiptNumber)
                            }
                            title="Print Receipt"
                          >
                            🖨️
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filteredTransactions.length > itemsPerPage && (
              <div className="pagination">
                <button
                  className="page-btn"
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={currentPage === 1}
                >
                  ← Previous
                </button>
                <div className="page-numbers">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    return (
                      <button
                        key={pageNum}
                        className={`page-number ${
                          currentPage === pageNum ? "active" : ""
                        }`}
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>
                <button
                  className="page-btn"
                  onClick={() =>
                    setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                  }
                  disabled={currentPage === totalPages}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Transactions;
