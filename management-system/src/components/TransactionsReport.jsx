// TransactionsReport.jsx
import React, { useState, useEffect } from "react";
import "./TransactionsReport.css";

const TransactionsReport = () => {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({});
  const [paymentDistribution, setPaymentDistribution] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    minAmount: "",
    maxAmount: "",
    paymentMethod: "",
    soldBy: "",
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 50,
    total: 0,
    pages: 1,
  });
  const [users, setUsers] = useState([]);

  const fetchTransactionsReport = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({
        ...filters,
        page: pagination.page,
        limit: pagination.limit,
      }).toString();

      const response = await fetch(
        `http://localhost:5000/api/reports/transactions?${params}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (data.success) {
        setTransactions(data.data);
        setSummary(data.summary);
        setPaymentDistribution(data.paymentDistribution);
        setPagination(data.pagination);
      }
    } catch (error) {
      console.error("Error fetching transactions report:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:5000/api/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setUsers(data.data || data.users || []);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleApplyFilters = () => {
    setPagination((prev) => ({ ...prev, page: 1 }));
    fetchTransactionsReport();
  };

  const handleResetFilters = () => {
    setFilters({
      startDate: "",
      endDate: "",
      minAmount: "",
      maxAmount: "",
      paymentMethod: "",
      soldBy: "",
    });
    setPagination((prev) => ({ ...prev, page: 1 }));
    fetchTransactionsReport();
  };

  const handlePageChange = (newPage) => {
    setPagination((prev) => ({ ...prev, page: newPage }));
  };

  const exportToCSV = async () => {
    try {
      const token = localStorage.getItem("token");
      const params = new URLSearchParams({
        startDate: filters.startDate,
        endDate: filters.endDate,
        format: "csv",
      }).toString();

      const response = await fetch(
        `http://localhost:5000/api/reports/export/transactions?${params}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `transactions-report-${
        new Date().toISOString().split("T")[0]
      }.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error exporting CSV:", error);
    }
  };

  const viewTransactionDetails = (transaction) => {
    const details = `
Transaction ID: ${transaction.saleId}
Date: ${new Date(transaction.createdAt).toLocaleString()}
Customer: ${transaction.customer?.name || "Walk-in"}
Total Amount: ${formatCurrency(transaction.totalAmount)}
Profit: ${formatCurrency(transaction.profit)}
Payment Method: ${transaction.paymentMethod}
Sold By: ${transaction.soldBy?.name}

Products:
${transaction.products
  .map(
    (p) =>
      `  • ${p.productId?.name || "Unknown"}: ${p.quantity} x ${formatCurrency(
        p.price
      )} = ${formatCurrency(p.total)}`
  )
  .join("\n")}
    `;

    alert(details);
  };

  useEffect(() => {
    fetchTransactionsReport();
    fetchUsers();
  }, [pagination.page]);

  return (
    <div className="transactions-report">
      <div className="report-header">
        <h3>Transactions Report</h3>
        <div className="report-actions">
          <button className="btn-export" onClick={exportToCSV}>
            📥 Export CSV
          </button>
          <button className="btn-print" onClick={() => window.print()}>
            🖨️ Print
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filter-row">
          <div className="filter-group">
            <label>Start Date</label>
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleFilterChange}
            />
          </div>
          <div className="filter-group">
            <label>End Date</label>
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleFilterChange}
            />
          </div>
          <div className="filter-group">
            <label>Min Amount</label>
            <input
              type="number"
              name="minAmount"
              value={filters.minAmount}
              onChange={handleFilterChange}
              placeholder="0"
            />
          </div>
          <div className="filter-group">
            <label>Max Amount</label>
            <input
              type="number"
              name="maxAmount"
              value={filters.maxAmount}
              onChange={handleFilterChange}
              placeholder="Any"
            />
          </div>
        </div>
        <div className="filter-row">
          <div className="filter-group">
            <label>Payment Method</label>
            <select
              name="paymentMethod"
              value={filters.paymentMethod}
              onChange={handleFilterChange}
            >
              <option value="">All Methods</option>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="mobile_money">Mobile Money</option>
              <option value="credit">Credit</option>
            </select>
          </div>
          <div className="filter-group">
            <label>Sold By</label>
            <select
              name="soldBy"
              value={filters.soldBy}
              onChange={handleFilterChange}
            >
              <option value="">All Users</option>
              {users.map((user) => (
                <option key={user._id} value={user._id}>
                  {user.name} ({user.role})
                </option>
              ))}
            </select>
          </div>
          <div className="filter-actions">
            <button className="btn-apply" onClick={handleApplyFilters}>
              🔍 Apply Filters
            </button>
            <button className="btn-reset" onClick={handleResetFilters}>
              🔄 Reset
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading transactions...</div>
      ) : (
        <>
          <div className="summary-cards">
            <div className="summary-card">
              <div className="summary-icon">💰</div>
              <div className="summary-content">
                <h4>Total Revenue</h4>
                <p className="summary-value">
                  {formatCurrency(summary.totalRevenue || 0)}
                </p>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">📈</div>
              <div className="summary-content">
                <h4>Total Profit</h4>
                <p className="summary-value">
                  {formatCurrency(summary.totalProfit || 0)}
                </p>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">📊</div>
              <div className="summary-content">
                <h4>Average Sale</h4>
                <p className="summary-value">
                  {formatCurrency(summary.averageSale || 0)}
                </p>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">🧾</div>
              <div className="summary-content">
                <h4>Total Transactions</h4>
                <p className="summary-value">{summary.count || 0}</p>
              </div>
            </div>
          </div>

          <div className="payment-distribution">
            <h4>Payment Method Distribution</h4>
            <div className="distribution-grid">
              {paymentDistribution.map((item, index) => (
                <div key={index} className="distribution-item">
                  <div className="distribution-header">
                    <span className="method-name">{item._id}</span>
                    <span className="method-count">
                      {item.count} transactions
                    </span>
                  </div>
                  <div className="distribution-bar">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${
                          (item.totalAmount / (summary.totalRevenue || 1)) * 100
                        }%`,
                        backgroundColor: paymentColors[item._id] || "#8884d8",
                      }}
                    ></div>
                  </div>
                  <div className="distribution-footer">
                    <span className="method-amount">
                      {formatCurrency(item.totalAmount)}
                    </span>
                    <span className="method-percentage">
                      {(
                        (item.totalAmount / (summary.totalRevenue || 1)) *
                        100
                      ).toFixed(1)}
                      %
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="data-table">
            <h4>Transactions List</h4>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Transaction ID</th>
                    <th>Date & Time</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Profit</th>
                    <th>Payment Method</th>
                    <th>Products</th>
                    <th>Sold By</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr key={transaction._id}>
                      <td>
                        <span className="transaction-id">
                          #{transaction.saleId || transaction._id.slice(-6)}
                        </span>
                      </td>
                      <td>
                        {new Date(transaction.createdAt).toLocaleDateString()}
                        <br />
                        <small>
                          {new Date(transaction.createdAt).toLocaleTimeString()}
                        </small>
                      </td>
                      <td>{transaction.customer?.name || "Walk-in"}</td>
                      <td className="amount">
                        {formatCurrency(transaction.totalAmount)}
                      </td>
                      <td className="profit">
                        {formatCurrency(transaction.profit)}
                      </td>
                      <td>
                        <span
                          className={`payment-badge ${transaction.paymentMethod}`}
                        >
                          {transaction.paymentMethod}
                        </span>
                      </td>
                      <td>
                        <div className="products-list">
                          {transaction.products.slice(0, 2).map((p, idx) => (
                            <div key={idx} className="product-item">
                              {p.productId?.name || "Unknown"} x{p.quantity}
                            </div>
                          ))}
                          {transaction.products.length > 2 && (
                            <div className="more-items">
                              +{transaction.products.length - 2} more
                            </div>
                          )}
                        </div>
                      </td>
                      <td>{transaction.soldBy?.name}</td>
                      <td>
                        <button
                          className="btn-view"
                          onClick={() => viewTransactionDetails(transaction)}
                        >
                          👁️ View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <button
                className="btn-prev"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page <= 1}
              >
                ← Previous
              </button>
              <span className="page-info">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                className="btn-next"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page >= pagination.pages}
              >
                Next →
              </button>
              <span className="total-info">
                Total: {pagination.total} transactions
              </span>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default TransactionsReport;
