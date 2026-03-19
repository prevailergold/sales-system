// ViewReceiptsPage.tsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./ViewReceiptsPage.css";

interface ReceiptItem {
  _id: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  productId?: string;
}

interface Receipt {
  _id: string;
  receiptNumber: string;
  total: number;
  subtotal: number;
  discount: number;
  tax: number;
  amountPaid: number;
  change: number;
  paymentMethod: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  items: ReceiptItem[];
  createdAt: string;
  updatedAt: string;
  cashierName?: string;
  status: string;
}

const ViewReceiptsPage: React.FC = () => {
  const navigate = useNavigate();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [filteredReceipts, setFilteredReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState("today");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [totalStats, setTotalStats] = useState({
    totalAmount: 0,
    totalTransactions: 0,
    averageSale: 0,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const receiptsPerPage = 20;

  // Fetch all receipts from backend
  useEffect(() => {
    const fetchReceipts = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = localStorage.getItem("token");
        if (!token) {
          navigate("/login");
          return;
        }

        // Try different endpoints to get all receipts
        const endpoints = [
          "http://localhost:5000/api/sales/all",
          "http://localhost:5000/api/transactions/all",
          "http://localhost:5000/api/sales",
          "http://localhost:5000/api/transactions",
          "http://localhost:5000/api/sales/history",
        ];

        let receiptsData: any[] = [];

        for (const endpoint of endpoints) {
          try {
            const response = await fetch(endpoint, {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            });

            if (response.ok) {
              const data = await response.json();

              // Parse different response structures
              if (data.success) {
                if (data.data?.sales) {
                  receiptsData = data.data.sales;
                } else if (data.data) {
                  receiptsData = data.data;
                } else if (data.sales) {
                  receiptsData = data.sales;
                } else if (data.transactions) {
                  receiptsData = data.transactions;
                } else {
                  receiptsData = data;
                }
              } else if (Array.isArray(data)) {
                receiptsData = data;
              }

              if (receiptsData.length > 0) break;
            }
          } catch (err) {
            continue;
          }
        }

        if (receiptsData.length === 0) {
          setReceipts([]);
          setFilteredReceipts([]);
          setLoading(false);
          return;
        }

        // Transform data to ensure consistent structure
        const transformedReceipts: Receipt[] = receiptsData
          .map((receipt: any) => {
            try {
              return {
                _id: receipt._id || receipt.id || `receipt-${Date.now()}`,
                receiptNumber:
                  receipt.receiptNumber ||
                  `RCPT-${
                    receipt._id?.slice(-8)?.toUpperCase() ||
                    Date.now().toString().slice(-6)
                  }`,
                total: receipt.total || receipt.amount || 0,
                subtotal: receipt.subtotal || receipt.total || 0,
                discount: receipt.discount || 0,
                tax: receipt.tax || 0,
                amountPaid: receipt.amountPaid || receipt.total || 0,
                change: receipt.change || 0,
                paymentMethod: receipt.paymentMethod || "cash",
                customerName: receipt.customerName || "Walk-in Customer",
                customerPhone: receipt.customerPhone || "",
                customerEmail: receipt.customerEmail || "",
                items: Array.isArray(receipt.items)
                  ? receipt.items.map((item: any) => ({
                      _id: item._id || item.id || `item-${Date.now()}`,
                      name: item.name || item.productName || "Unknown Product",
                      price: item.price || 0,
                      quantity: item.quantity || 0,
                      total:
                        item.total || (item.price || 0) * (item.quantity || 0),
                      productId: item.productId || item.product?._id,
                    }))
                  : [],
                createdAt:
                  receipt.createdAt || receipt.date || new Date().toISOString(),
                updatedAt:
                  receipt.updatedAt ||
                  receipt.createdAt ||
                  new Date().toISOString(),
                cashierName: receipt.cashierName || receipt.cashier || "System",
                status: receipt.status || "completed",
              };
            } catch (err) {
              console.error("Error transforming receipt:", receipt, err);
              return null;
            }
          })
          .filter(Boolean) as Receipt[];

        // Sort by date (newest first)
        transformedReceipts.sort(
          (a: Receipt, b: Receipt) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

        setReceipts(transformedReceipts);
        setFilteredReceipts(transformedReceipts);
        calculateStats(transformedReceipts);
      } catch (err: any) {
        console.error("Error fetching receipts:", err);
        setError("Failed to load receipts. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchReceipts();
  }, [navigate]);

  // Apply filters whenever filters or search term change
  useEffect(() => {
    let filtered = [...receipts];

    // Apply search filter
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (receipt) =>
          receipt.receiptNumber.toLowerCase().includes(term) ||
          receipt.customerName.toLowerCase().includes(term) ||
          receipt.customerPhone?.toLowerCase().includes(term) ||
          receipt.items.some((item) => item.name.toLowerCase().includes(term))
      );
    }

    // Apply date filter
    if (dateFilter !== "all") {
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      filtered = filtered.filter((receipt) => {
        const receiptDate = new Date(receipt.createdAt);

        switch (dateFilter) {
          case "today":
            return receiptDate >= today;
          case "yesterday":
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            return receiptDate >= yesterday && receiptDate < today;
          case "week":
            const weekAgo = new Date(today);
            weekAgo.setDate(weekAgo.getDate() - 7);
            return receiptDate >= weekAgo;
          case "month":
            const monthAgo = new Date(today);
            monthAgo.setMonth(monthAgo.getMonth() - 1);
            return receiptDate >= monthAgo;
          default:
            return true;
        }
      });
    }

    // Apply payment method filter
    if (paymentFilter !== "all") {
      filtered = filtered.filter(
        (receipt) => receipt.paymentMethod === paymentFilter
      );
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((receipt) => receipt.status === statusFilter);
    }

    setFilteredReceipts(filtered);
    calculateStats(filtered);
    setCurrentPage(1);
  }, [searchTerm, dateFilter, paymentFilter, statusFilter, receipts]);

  const calculateStats = (receiptsList: Receipt[]) => {
    const totalAmount = receiptsList.reduce(
      (sum, receipt) => sum + receipt.total,
      0
    );
    const totalTransactions = receiptsList.length;
    const averageSale =
      totalTransactions > 0 ? totalAmount / totalTransactions : 0;

    setTotalStats({
      totalAmount,
      totalTransactions,
      averageSale,
    });
  };

  // Calculate pagination
  const indexOfLastReceipt = currentPage * receiptsPerPage;
  const indexOfFirstReceipt = indexOfLastReceipt - receiptsPerPage;
  const currentReceipts = filteredReceipts.slice(
    indexOfFirstReceipt,
    indexOfLastReceipt
  );
  const totalPages = Math.ceil(filteredReceipts.length / receiptsPerPage);

  const handleViewReceipt = (receiptId: string) => {
    navigate(`/receipt/${receiptId}`);
  };

  const handlePrintReceipt = (receiptId: string) => {
    navigate(`/receipt/${receiptId}?print=true`);
  };

  const handleExportCSV = () => {
    const headers = [
      "Receipt Number",
      "Date",
      "Time",
      "Customer",
      "Items Count",
      "Subtotal",
      "Discount",
      "Tax",
      "Total",
      "Amount Paid",
      "Change",
      "Payment Method",
      "Status",
    ];

    const csvData = filteredReceipts.map((receipt) => {
      const date = new Date(receipt.createdAt);
      return [
        receipt.receiptNumber,
        date.toLocaleDateString(),
        date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        receipt.customerName,
        receipt.items.length.toString(),
        receipt.subtotal.toLocaleString(),
        receipt.discount.toLocaleString(),
        receipt.tax.toLocaleString(),
        receipt.total.toLocaleString(),
        receipt.amountPaid.toLocaleString(),
        receipt.change.toLocaleString(),
        receipt.paymentMethod,
        receipt.status,
      ];
    });

    const csvContent = [
      headers.join(","),
      ...csvData.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipts-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleBackToDashboard = () => {
    navigate("/dashboard");
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US").format(amount) + " XAF";
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return (
      date.toLocaleDateString() +
      " " +
      date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    );
  };

  if (loading) {
    return (
      <div className="view-receipts-container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading receipts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="view-receipts-container">
      {/* Header */}
      <div className="receipts-header">
        <div className="header-left">
          <h1>📄 All Receipts</h1>
          <p className="subtitle">View and manage all transaction records</p>
        </div>
        <div className="header-right">
          <button className="back-btn" onClick={handleBackToDashboard}>
            ← Back to Dashboard
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="stats-summary">
        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-content">
            <h3>Total Revenue</h3>
            <p className="stat-value">
              {formatCurrency(totalStats.totalAmount)}
            </p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🛒</div>
          <div className="stat-content">
            <h3>Transactions</h3>
            <p className="stat-value">{totalStats.totalTransactions}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <h3>Average Sale</h3>
            <p className="stat-value">
              {formatCurrency(totalStats.averageSale)}
            </p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📅</div>
          <div className="stat-content">
            <h3>Date Range</h3>
            <p className="stat-value">
              {dateFilter === "today"
                ? "Today"
                : dateFilter === "yesterday"
                ? "Yesterday"
                : dateFilter === "week"
                ? "Last 7 Days"
                : dateFilter === "month"
                ? "Last 30 Days"
                : "All Time"}
            </p>
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="Search receipts by number, customer, or item..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <span className="search-icon">🔍</span>
        </div>

        <div className="filter-controls">
          <div className="filter-group">
            <label>Date:</label>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="filter-select"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="week">Last 7 Days</option>
              <option value="month">Last 30 Days</option>
              <option value="all">All Time</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Payment:</label>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Methods</option>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="mobile">Mobile Money</option>
              <option value="transfer">Bank Transfer</option>
            </select>
          </div>

          <div className="filter-group">
            <label>Status:</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>

          <button className="export-btn" onClick={handleExportCSV}>
            📥 Export CSV
          </button>
        </div>
      </div>

      {/* Receipts Table */}
      <div className="receipts-table-container">
        {error ? (
          <div className="error-message">
            <div className="error-icon">⚠️</div>
            <p>{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="retry-btn"
            >
              Retry
            </button>
          </div>
        ) : filteredReceipts.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📄</div>
            <h3>No receipts found</h3>
            <p>
              {searchTerm || dateFilter !== "all"
                ? "Try changing your search or filter criteria"
                : "No receipts have been recorded yet"}
            </p>
          </div>
        ) : (
          <>
            <table className="receipts-table">
              <thead>
                <tr>
                  <th>Receipt #</th>
                  <th>Date & Time</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentReceipts.map((receipt) => (
                  <tr key={receipt._id} className="receipt-row">
                    <td className="receipt-number-cell">
                      <div className="receipt-number">
                        {receipt.receiptNumber}
                      </div>
                    </td>
                    <td className="date-cell">
                      <div className="date-time">
                        {formatDate(receipt.createdAt)}
                      </div>
                    </td>
                    <td className="customer-cell">
                      <div className="customer-name">
                        {receipt.customerName}
                      </div>
                      {receipt.customerPhone && (
                        <div className="customer-phone">
                          {receipt.customerPhone}
                        </div>
                      )}
                    </td>
                    <td className="items-cell">
                      <div className="items-count">
                        {receipt.items.length} items
                      </div>
                      <div className="items-preview">
                        {receipt.items.slice(0, 2).map((item) => (
                          <span key={item._id} className="item-tag">
                            {item.name} × {item.quantity}
                          </span>
                        ))}
                        {receipt.items.length > 2 && (
                          <span className="more-items">
                            +{receipt.items.length - 2} more
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="total-cell">
                      <div className="total-amount">
                        {formatCurrency(receipt.total)}
                      </div>
                    </td>
                    <td className="payment-cell">
                      <span
                        className={`payment-badge ${receipt.paymentMethod}`}
                      >
                        {receipt.paymentMethod}
                      </span>
                    </td>
                    <td className="status-cell">
                      <span className={`status-badge ${receipt.status}`}>
                        {receipt.status}
                      </span>
                    </td>
                    <td className="actions-cell">
                      <button
                        className="action-btn view-btn"
                        onClick={() => handleViewReceipt(receipt._id)}
                      >
                        👁️ View
                      </button>
                      <button
                        className="action-btn print-btn"
                        onClick={() => handlePrintReceipt(receipt._id)}
                      >
                        🖨️ Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {totalPages > 1 && (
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
                <span className="page-info">
                  Page {currentPage} of {totalPages}
                </span>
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

            <div className="table-footer">
              Showing {indexOfFirstReceipt + 1}-
              {Math.min(indexOfLastReceipt, filteredReceipts.length)} of{" "}
              {filteredReceipts.length} receipts
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ViewReceiptsPage;
