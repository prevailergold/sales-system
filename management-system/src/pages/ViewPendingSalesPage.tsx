import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Dashboard.css";
import "./ViewPendingSalesPage.css"; // We'll create this

interface SaleItem {
  _id: string;
  product: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  profit: number;
}

interface Sale {
  _id: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  balance: number;
  change: number;
  paymentMethod: string;
  transactionId?: string;
  paymentStatus: "pending" | "paid" | "partially_paid" | "refunded";
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  receiptNumber: string;
  status:
    | "pending"
    | "completed"
    | "cancelled"
    | "refunded"
    | "partially_refunded";
  profit: number;
  notes?: string;
  soldBy: string;
  recordedBy: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  dueDate?: string;
  stockDeducted: boolean;
}

const ViewPendingSalePage = () => {
  const navigate = useNavigate();
  const [pendingSales, setPendingSales] = useState<Sale[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [entriesToShow, setEntriesToShow] = useState(10);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [transactionId, setTransactionId] = useState("");

  useEffect(() => {
    fetchPendingSales();
  }, []);

  const fetchPendingSales = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      const res = await fetch("http://localhost:5000/api/sales/pending", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        throw new Error("Failed to fetch pending sales");
      }

      const data = await res.json();
      setPendingSales(data.pendingSales || []);
      setError("");
    } catch (err: any) {
      setError(err.message || "An error occurred");
      console.error("Error fetching pending sales:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteSale = async (saleId: string) => {
    if (
      !window.confirm(
        "Mark this sale as completed? This will deduct stock and generate a receipt."
      )
    ) {
      return;
    }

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
          body: JSON.stringify({
            paymentMethod: "cash", // Default, you can modify this
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to complete sale");
      }

      // Refresh the list after completion
      fetchPendingSales();
      alert("Sale marked as completed and stock deducted!");
    } catch (err: any) {
      console.error("Error completing sale:", err);
      alert(err.message || "Failed to complete sale");
    }
  };

  const handleCancelSale = async (saleId: string, reason: string = "") => {
    const cancelReason = prompt("Please enter cancellation reason:", reason);
    if (cancelReason === null) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `http://localhost:5000/api/sales/${saleId}/cancel`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reason: cancelReason }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to cancel sale");
      }

      // Refresh the list after cancellation
      fetchPendingSales();
      alert("Sale cancelled successfully!");
    } catch (err: any) {
      console.error("Error cancelling sale:", err);
      alert(err.message || "Failed to cancel sale");
    }
  };

  const handleAddPayment = (sale: Sale) => {
    setSelectedSale(sale);
    setPaymentAmount(sale.balance);
    setShowPaymentModal(true);
  };

  const processPayment = async () => {
    if (!selectedSale || paymentAmount <= 0) return;

    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `http://localhost:5000/api/sales/${selectedSale._id}/payment`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: paymentAmount,
            paymentMethod,
            transactionId,
          }),
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to process payment");
      }

      // Refresh the list after payment
      fetchPendingSales();
      setShowPaymentModal(false);
      setSelectedSale(null);
      alert("Payment processed successfully!");
    } catch (err: any) {
      console.error("Error processing payment:", err);
      alert(err.message || "Failed to process payment");
    }
  };

  const handleViewReceipt = (sale: Sale) => {
    // Navigate to receipt view or open modal
    window.open(`/receipt/${sale._id}`, "_blank");
  };

  const filteredSales = pendingSales.filter(
    (sale) =>
      sale.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.customerPhone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sale.items.some((item) =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase())
      )
  );

  const displayedSales = filteredSales.slice(0, entriesToShow);

  const totalPendingAmount = pendingSales.reduce(
    (sum, sale) => sum + sale.total,
    0
  );

  const totalAmountPaid = pendingSales.reduce(
    (sum, sale) => sum + sale.amountPaid,
    0
  );

  const totalBalance = pendingSales.reduce(
    (sum, sale) => sum + sale.balance,
    0
  );

  if (loading) {
    return (
      <div className="dashboard-wrapper">
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading pending sales...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      {/* Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">📋 Pending Sales</h2>
          <p className="page-subtitle">
            Manage sales awaiting payment completion
          </p>
        </div>
        <Link to="/dashboard" className="back-link">
          ← Back to Dashboard
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="summary-grid">
        <div className="summary-card total-pending">
          <div className="summary-icon">💰</div>
          <div className="summary-content">
            <h3>Total Pending</h3>
            <p className="summary-amount">
              {totalPendingAmount.toLocaleString()} FCFA
            </p>
            <p className="summary-count">{pendingSales.length} sale(s)</p>
          </div>
        </div>

        <div className="summary-card total-paid">
          <div className="summary-icon">💳</div>
          <div className="summary-content">
            <h3>Amount Paid</h3>
            <p className="summary-amount">
              {totalAmountPaid.toLocaleString()} FCFA
            </p>
            <p className="summary-count">Partial payments</p>
          </div>
        </div>

        <div className="summary-card total-balance">
          <div className="summary-icon">⚖️</div>
          <div className="summary-content">
            <h3>Balance Due</h3>
            <p className="summary-amount">
              {totalBalance.toLocaleString()} FCFA
            </p>
            <p className="summary-count">Remaining to collect</p>
          </div>
        </div>

        <button
          className="summary-card refresh-btn"
          onClick={fetchPendingSales}
        >
          <div className="summary-icon">🔄</div>
          <div className="summary-content">
            <h3>Refresh</h3>
            <p>Update list</p>
          </div>
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          ⚠️ {error}
          <button onClick={fetchPendingSales} className="retry-btn">
            Retry
          </button>
        </div>
      )}

      {/* Table Section */}
      <div className="table-section">
        <div className="table-controls">
          <div className="controls-left">
            <div className="entries-selector">
              Show
              <select
                className="table-select"
                value={entriesToShow}
                onChange={(e) => setEntriesToShow(Number(e.target.value))}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              entries
            </div>

            <button
              className="btn-export"
              onClick={() => alert("Export functionality coming soon!")}
            >
              📄 Export
            </button>
          </div>

          <div className="controls-right">
            <input
              type="text"
              className="search-box"
              placeholder="Search by receipt, customer, or product..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="table-container">
          <table className="receipt-table pending-table">
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total Amount</th>
                <th>Paid/Balance</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {displayedSales.length === 0 ? (
                <tr>
                  <td colSpan={8} className="no-data">
                    {searchTerm
                      ? "No pending sales match your search."
                      : "No pending sales found."}
                  </td>
                </tr>
              ) : (
                displayedSales.map((sale) => (
                  <tr
                    key={sale._id}
                    className={`sale-row status-${sale.paymentStatus}`}
                  >
                    <td>
                      <div className="receipt-number">
                        <strong>{sale.receiptNumber}</strong>
                        {sale.dueDate &&
                          new Date(sale.dueDate) < new Date() && (
                            <span className="overdue-badge">OVERDUE</span>
                          )}
                      </div>
                    </td>
                    <td>
                      <div className="customer-info">
                        <strong>{sale.customerName}</strong>
                        {sale.customerPhone && (
                          <div className="customer-phone">
                            {sale.customerPhone}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="items-list">
                        {sale.items.slice(0, 2).map((item, index) => (
                          <div key={index} className="item-name">
                            {item.name} × {item.quantity}
                          </div>
                        ))}
                        {sale.items.length > 2 && (
                          <div className="more-items">
                            +{sale.items.length - 2} more items
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="amount-cell">
                        <strong>{sale.total.toLocaleString()} FCFA</strong>
                        <div className="sub-amount">
                          Sub: {sale.subtotal.toLocaleString()} FCFA
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="payment-status-cell">
                        <div className="payment-progress">
                          <div className="progress-bar">
                            <div
                              className="progress-fill"
                              style={{
                                width: `${
                                  (sale.amountPaid / sale.total) * 100
                                }%`,
                              }}
                            ></div>
                          </div>
                          <div className="payment-amounts">
                            <span className="paid-amount">
                              Paid: {sale.amountPaid.toLocaleString()} FCFA
                            </span>
                            <span className="balance-amount">
                              Balance: {sale.balance.toLocaleString()} FCFA
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="date-cell">
                        {new Date(sale.createdAt).toLocaleDateString()}
                        <div className="time">
                          {new Date(sale.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div
                        className={`status-badge status-${sale.paymentStatus}`}
                      >
                        {sale.paymentStatus.replace("_", " ").toUpperCase()}
                      </div>
                    </td>
                    <td>
                      <div className="action-buttons">
                        {sale.balance > 0 && (
                          <button
                            className="btn-payment"
                            onClick={() => handleAddPayment(sale)}
                            title="Add payment"
                          >
                            💰 Add Payment
                          </button>
                        )}

                        {sale.balance === 0 && (
                          <button
                            className="btn-complete"
                            onClick={() => handleCompleteSale(sale._id)}
                            title="Mark as completed"
                          >
                            ✓ Complete
                          </button>
                        )}

                        <button
                          className="btn-view"
                          onClick={() => handleViewReceipt(sale)}
                          title="View details"
                        >
                          👁️ View
                        </button>

                        <button
                          className="btn-cancel"
                          onClick={() => handleCancelSale(sale._id, sale.notes)}
                          title="Cancel sale"
                        >
                          ✗ Cancel
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <div className="footer-left">
            Showing {Math.min(displayedSales.length, entriesToShow)} of{" "}
            {filteredSales.length} entries
            {searchTerm && ` (filtered from ${pendingSales.length} total)`}
          </div>
          <div className="footer-right">
            <button
              className="btn-prev"
              onClick={() =>
                setEntriesToShow((prev) => Math.max(10, prev - 10))
              }
              disabled={entriesToShow <= 10}
            >
              Previous
            </button>
            <button
              className="btn-next"
              onClick={() => setEntriesToShow((prev) => prev + 10)}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && selectedSale && (
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-header">
              <h3>Process Payment</h3>
              <button
                className="modal-close"
                onClick={() => setShowPaymentModal(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-body">
              <div className="payment-details">
                <div className="payment-info">
                  <p>
                    <strong>Receipt:</strong> {selectedSale.receiptNumber}
                  </p>
                  <p>
                    <strong>Customer:</strong> {selectedSale.customerName}
                  </p>
                  <p>
                    <strong>Total Amount:</strong>{" "}
                    {selectedSale.total.toLocaleString()} FCFA
                  </p>
                  <p>
                    <strong>Already Paid:</strong>{" "}
                    {selectedSale.amountPaid.toLocaleString()} FCFA
                  </p>
                  <p>
                    <strong>Balance Due:</strong>{" "}
                    {selectedSale.balance.toLocaleString()} FCFA
                  </p>
                </div>

                <div className="payment-form">
                  <div className="form-group">
                    <label>Payment Amount (FCFA)</label>
                    <input
                      type="number"
                      value={paymentAmount}
                      onChange={(e) => setPaymentAmount(Number(e.target.value))}
                      min="0"
                      max={selectedSale.balance}
                      step="100"
                    />
                  </div>

                  <div className="form-group">
                    <label>Payment Method</label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                      <option value="mobile_money">Mobile Money</option>
                      <option value="transfer">Bank Transfer</option>
                      <option value="credit">Credit</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Transaction ID (Optional)</label>
                    <input
                      type="text"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="e.g., MTN123456"
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button
                className="btn-cancel"
                onClick={() => setShowPaymentModal(false)}
              >
                Cancel
              </button>
              <button
                className="btn-confirm"
                onClick={processPayment}
                disabled={
                  paymentAmount <= 0 || paymentAmount > selectedSale.balance
                }
              >
                Process Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ViewPendingSalePage;
