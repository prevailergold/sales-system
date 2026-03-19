import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";

interface Sale {
  _id: string;
  saleId: string;
  products: Array<{
    productId: string;
    name: string;
    quantity: number;
    price: number;
    total: number;
  }>;
  totalAmount: number;
  profit: number;
  paymentMethod: string;
  customer?: {
    name: string;
    phone?: string;
  };
  soldBy: {
    _id: string;
    name: string;
    role: string;
  };
  createdAt: string;
  updatedAt: string;
}

const SalesTransactionPage = () => {
  const navigate = useNavigate();
  const [sales, setSales] = useState<Sale[]>([]);
  const [filteredSales, setFilteredSales] = useState<Sale[]>([]);
  const [error, setError] = useState("");
  const [timeRange, setTimeRange] = useState("all");
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortConfig, setSortConfig] = useState<{
    key: string;
    direction: "ascending" | "descending";
  }>({ key: "createdAt", direction: "descending" });

  useEffect(() => {
    fetchSalesData();
  }, []);

  useEffect(() => {
    if (sales.length > 0) {
      setFilteredSales(sales);
    }
  }, [sales]);

  const fetchSalesData = async () => {
    try {
      setError("");
      const token = localStorage.getItem("token");
      const userString = localStorage.getItem("user");

      if (!token || !userString) {
        setError("Please login to access this page.");
        navigate("/login");
        return;
      }

      // Parse user but don't assign to variable since it's not used
      try {
        JSON.parse(userString);
      } catch (parseError) {
        console.error("Error parsing user data:", parseError);
        setError("Session data corrupted. Please login again.");
        localStorage.clear();
        navigate("/login");
        return;
      }

      console.log("Fetching sales from backend...");

      // Fetch all sales from your backend
      const response = await fetch("http://localhost:5000/api/sales", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      console.log("Response status:", response.status);

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          setError("Session expired. Please login again.");
          localStorage.clear();
          navigate("/login");
          return;
        }

        // Try to get error message from response
        let errorMessage = `Failed to load sales data (Status: ${response.status})`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (e) {
          // If response is not JSON, use status text
          errorMessage = response.statusText || errorMessage;
        }
        throw new Error(errorMessage);
      }

      const data = await response.json();
      console.log("Backend response data:", data);

      // Check if data is an array or has a specific structure
      let salesData: Sale[] = [];

      if (Array.isArray(data)) {
        // If the API returns an array directly
        salesData = data;
      } else if (data && typeof data === "object") {
        // Check for common response structures
        if (Array.isArray(data.sales)) {
          salesData = data.sales;
        } else if (Array.isArray(data.data)) {
          salesData = data.data;
        } else if (Array.isArray(data.transactions)) {
          salesData = data.transactions;
        } else if (Array.isArray(data.orders)) {
          salesData = data.orders;
        } else {
          // If it's an object but not in expected format
          console.error("Unexpected response format:", data);
          throw new Error("Unexpected data format from server");
        }
      } else {
        throw new Error("Invalid data received from server");
      }

      console.log("Extracted sales data:", salesData);

      // Validate and clean the data
      const validatedSales = salesData
        .filter((sale: any) => {
          if (!sale || typeof sale !== "object") {
            console.warn("Invalid sale object:", sale);
            return false;
          }
          return true;
        })
        .map((sale: any) => {
          // Ensure all required fields exist with defaults
          return {
            _id: sale._id || sale.id || `temp_${Date.now()}_${Math.random()}`,
            saleId:
              sale.saleId ||
              sale.sale_id ||
              sale.invoiceNumber ||
              `SALE_${Date.now()}`,
            products: Array.isArray(sale.products)
              ? sale.products.map((product: any) => ({
                  productId:
                    product.productId ||
                    product.product_id ||
                    product._id ||
                    "",
                  name:
                    product.name || product.productName || "Unknown Product",
                  quantity:
                    Number(product.quantity) || Number(product.qty) || 0,
                  price:
                    Number(product.price) || Number(product.unitPrice) || 0,
                  total: Number(product.total) || Number(product.subtotal) || 0,
                }))
              : [],
            totalAmount:
              Number(sale.totalAmount) ||
              Number(sale.total) ||
              Number(sale.grandTotal) ||
              0,
            profit: Number(sale.profit) || 0,
            paymentMethod:
              sale.paymentMethod ||
              sale.payment_method ||
              sale.paymentType ||
              "Cash",
            customer: sale.customer
              ? {
                  name: sale.customer.name || sale.customer.customerName || "",
                  phone: sale.customer.phone || sale.customer.phoneNumber || "",
                }
              : undefined,
            soldBy: sale.soldBy ||
              sale.sold_by ||
              sale.user || {
                _id: "unknown",
                name: "Unknown Staff",
                role: "Staff",
              },
            createdAt:
              sale.createdAt ||
              sale.created_at ||
              sale.date ||
              new Date().toISOString(),
            updatedAt:
              sale.updatedAt ||
              sale.updated_at ||
              sale.modified ||
              new Date().toISOString(),
          };
        });

      console.log("Validated sales:", validatedSales);

      setSales(validatedSales);
      setFilteredSales(validatedSales);
    } catch (err: any) {
      console.error("Error fetching sales data:", err);
      setError(`Failed to load sales data: ${err.message || "Unknown error"}`);
      setSales([]);
      setFilteredSales([]);
    } finally {
    }
  };

  const filterSalesByTimeRange = (range: string) => {
    setTimeRange(range);
    setSearchTerm("");

    if (range === "all") {
      setFilteredSales(sales);
      return;
    }

    const startDate = new Date();

    switch (range) {
      case "today":
        startDate.setHours(0, 0, 0, 0);
        break;
      case "week":
        startDate.setDate(startDate.getDate() - 7);
        break;
      case "month":
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case "year":
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        setFilteredSales(sales);
        return;
    }

    const filtered = sales.filter((sale) => {
      const saleDate = new Date(sale.createdAt);
      return saleDate >= startDate;
    });

    setFilteredSales(filtered);
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value.toLowerCase();
    setSearchTerm(term);

    if (!term.trim()) {
      filterSalesByTimeRange(timeRange);
      return;
    }

    const filtered = sales.filter((sale) => {
      return (
        (sale.saleId?.toLowerCase() || "").includes(term) ||
        (sale.customer?.name?.toLowerCase() || "").includes(term) ||
        (sale.soldBy?.name?.toLowerCase() || "").includes(term) ||
        (sale.paymentMethod?.toLowerCase() || "").includes(term) ||
        (sale.products || []).some((product) =>
          (product.name?.toLowerCase() || "").includes(term)
        ) ||
        (sale.totalAmount?.toString() || "").includes(term)
      );
    });

    setFilteredSales(filtered);
  };

  const handleSort = (key: string) => {
    let direction: "ascending" | "descending" = "ascending";
    if (sortConfig.key === key && sortConfig.direction === "ascending") {
      direction = "descending";
    }

    setSortConfig({ key, direction });

    const sortedSales = [...filteredSales].sort((a, b) => {
      let aValue: any, bValue: any;

      switch (key) {
        case "totalAmount":
          aValue = a.totalAmount || 0;
          bValue = b.totalAmount || 0;
          break;
        case "profit":
          aValue = a.profit || 0;
          bValue = b.profit || 0;
          break;
        case "createdAt":
          aValue = new Date(a.createdAt || 0).getTime();
          bValue = new Date(b.createdAt || 0).getTime();
          break;
        case "customer":
          aValue = a.customer?.name || "Walk-in Customer";
          bValue = b.customer?.name || "Walk-in Customer";
          break;
        default:
          aValue = a[key as keyof Sale] || "";
          bValue = b[key as keyof Sale] || "";
      }

      if (direction === "ascending") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    setFilteredSales(sortedSales);
  };

  const handleViewSaleDetails = (sale: Sale) => {
    setSelectedSale(sale);
  };

  const handlePrintReceipt = (sale: Sale) => {
    const saleId = sale.saleId || (sale._id ? sale._id.slice(-6) : "N/A");
    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Receipt #${saleId}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; max-width: 400px; margin: 0 auto; }
              .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
              .store-name { font-size: 24px; font-weight: bold; }
              .receipt-info { margin-bottom: 20px; }
              .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
              .items-table th, .items-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              .total-section { border-top: 2px solid #000; padding-top: 10px; margin-top: 20px; }
              .total-row { display: flex; justify-content: space-between; margin: 5px 0; }
              .thank-you { text-align: center; margin-top: 30px; font-style: italic; }
              @media print { button { display: none; } }
            </style>
          </head>
          <body>
            <div class="header">
              <div class="store-name">YOUR STORE NAME</div>
              <div>Sales Receipt</div>
            </div>
            
            <div class="receipt-info">
              <div><strong>Receipt #:</strong> ${saleId}</div>
              <div><strong>Date:</strong> ${new Date(
                sale.createdAt
              ).toLocaleDateString()}</div>
              <div><strong>Time:</strong> ${new Date(
                sale.createdAt
              ).toLocaleTimeString()}</div>
              <div><strong>Customer:</strong> ${
                sale.customer?.name || "Walk-in Customer"
              }</div>
              <div><strong>Sold By:</strong> ${
                sale.soldBy?.name || "Unknown"
              }</div>
              <div><strong>Payment:</strong> ${
                sale.paymentMethod || "Cash"
              }</div>
            </div>
            
            <table class="items-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                ${(sale.products || [])
                  .map(
                    (product) => `
                  <tr>
                    <td>${product.name || "Unknown Product"}</td>
                    <td>${product.quantity || 0}</td>
                    <td>${formatCurrency(product.price || 0)}</td>
                    <td>${formatCurrency(product.total || 0)}</td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
            
            <div class="total-section">
              <div class="total-row">
                <span>Subtotal:</span>
                <span>${formatCurrency(sale.totalAmount || 0)}</span>
              </div>
              <div class="total-row">
                <span>Profit:</span>
                <span>${formatCurrency(sale.profit || 0)}</span>
              </div>
              <div class="total-row" style="font-weight: bold; font-size: 18px;">
                <span>TOTAL:</span>
                <span>${formatCurrency(sale.totalAmount || 0)}</span>
              </div>
            </div>
            
            <div class="thank-you">
              <p>Thank you for your purchase!</p>
              <p>Please come again</p>
            </div>
            
            <div style="text-align: center; margin-top: 20px;">
              <button onclick="window.print()" style="padding: 10px 20px; background: #007bff; color: white; border: none; cursor: pointer;">
                Print Receipt
              </button>
              <button onclick="window.close()" style="padding: 10px 20px; background: #6c757d; color: white; border: none; cursor: pointer; margin-left: 10px;">
                Close
              </button>
            </div>
            
            <script>
              window.onload = function() {
                window.print();
              }
            </script>
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  const handleExportData = () => {
    let csvContent =
      "Sale ID,Date,Time,Customer,Products,Quantity,Total Amount,Profit,Payment Method,Sold By\n";

    filteredSales.forEach((sale) => {
      const date = new Date(sale.createdAt);
      (sale.products || []).forEach((product) => {
        const saleId = sale.saleId || (sale._id ? sale._id.slice(-6) : "N/A");
        csvContent += `"${saleId}","${date.toLocaleDateString()}","${date.toLocaleTimeString()}","${
          sale.customer?.name || "Walk-in"
        }","${product.name || "Unknown"}",${product.quantity || 0},${
          product.total || 0
        },${sale.profit || 0},"${sale.paymentMethod || "Cash"}","${
          sale.soldBy?.name || "Unknown"
        }"\n`;
      });
    });

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sales-data-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    alert("Sales data exported successfully!");
  };

  const formatCurrency = (amount: number) => {
    return (
      new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount) + " FCFA"
    );
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch (e) {
      return "Invalid Date";
    }
  };

  const getSalesSummary = () => {
    const totalRevenue = filteredSales.reduce(
      (sum, sale) => sum + (sale.totalAmount || 0),
      0
    );
    const totalProfit = filteredSales.reduce(
      (sum, sale) => sum + (sale.profit || 0),
      0
    );
    const averageSale =
      filteredSales.length > 0 ? totalRevenue / filteredSales.length : 0;
    const todaySales = filteredSales.filter((sale) => {
      try {
        const saleDate = new Date(sale.createdAt);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return saleDate >= today;
      } catch (e) {
        return false;
      }
    });

    return {
      totalRevenue,
      totalProfit,
      totalSales: filteredSales.length,
      averageSale,
      todaySales: todaySales.length,
      todayRevenue: todaySales.reduce(
        (sum, sale) => sum + (sale.totalAmount || 0),
        0
      ),
      todayProfit: todaySales.reduce(
        (sum, sale) => sum + (sale.profit || 0),
        0
      ),
    };
  };

  const summary = getSalesSummary();

  if (error) {
    return (
      <div className="admin-dashboard-wrapper">
        <div className="error-message">
          <h2>⚠️ Error</h2>
          <p>{error}</p>
          <p style={{ fontSize: "14px", color: "#666", marginTop: "10px" }}>
            Make sure your backend server is running at http://localhost:5000
          </p>
          <button className="btn-primary" onClick={fetchSalesData}>
            Try Again
          </button>
          <button className="btn-secondary" onClick={() => navigate("/admin")}>
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard-wrapper">
      {/* Header */}
      <div className="admin-header">
        <div className="header-left">
          <button className="btn-back" onClick={() => navigate("/admin")}>
            ← Back to Dashboard
          </button>
          <h1 className="admin-title">🧾 Sales Transactions</h1>
          <p className="admin-subtitle">View and manage all sales records</p>
        </div>
        <div className="header-right">
          <button className="btn-primary" onClick={handleExportData}>
            📥 Export to CSV
          </button>
          <button
            className="btn-refresh"
            onClick={fetchSalesData}
            title="Refresh Data"
          >
            🔄 Refresh
          </button>
          <button
            className="btn-secondary"
            onClick={() => navigate("/make-sale")}
          >
            💰 Make New Sale
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="sales-summary-cards">
        <div className="summary-card">
          <h4>Total Sales</h4>
          <p className="summary-value">{summary.totalSales}</p>
          <p className="summary-subtitle">Transactions</p>
        </div>
        <div className="summary-card">
          <h4>Total Revenue</h4>
          <p className="summary-value revenue">
            {formatCurrency(summary.totalRevenue)}
          </p>
          <p className="summary-subtitle">All time</p>
        </div>
        <div className="summary-card">
          <h4>Total Profit</h4>
          <p className="summary-value profit">
            {formatCurrency(summary.totalProfit)}
          </p>
          <p className="summary-subtitle">All time</p>
        </div>
        <div className="summary-card">
          <h4>Today's Sales</h4>
          <p className="summary-value">{summary.todaySales}</p>
          <p className="summary-subtitle">
            {formatCurrency(summary.todayRevenue)} revenue
          </p>
        </div>
        <div className="summary-card">
          <h4>Average Sale</h4>
          <p className="summary-value">{formatCurrency(summary.averageSale)}</p>
          <p className="summary-subtitle">Per transaction</p>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="filters-section">
        <div className="time-filter">
          <button
            className={`filter-btn ${timeRange === "today" ? "active" : ""}`}
            onClick={() => filterSalesByTimeRange("today")}
          >
            Today
          </button>
          <button
            className={`filter-btn ${timeRange === "week" ? "active" : ""}`}
            onClick={() => filterSalesByTimeRange("week")}
          >
            This Week
          </button>
          <button
            className={`filter-btn ${timeRange === "month" ? "active" : ""}`}
            onClick={() => filterSalesByTimeRange("month")}
          >
            This Month
          </button>
          <button
            className={`filter-btn ${timeRange === "year" ? "active" : ""}`}
            onClick={() => filterSalesByTimeRange("year")}
          >
            This Year
          </button>
          <button
            className={`filter-btn ${timeRange === "all" ? "active" : ""}`}
            onClick={() => filterSalesByTimeRange("all")}
          >
            All Time
          </button>
        </div>

        <div className="search-box">
          <input
            type="text"
            placeholder="Search by Sale ID, Customer, Product, or Amount..."
            value={searchTerm}
            onChange={handleSearch}
            className="search-input"
          />
          <span className="search-icon">🔍</span>
        </div>
      </div>

      {/* Sales Table */}
      <div className="sales-table-container">
        {filteredSales.length === 0 ? (
          <div className="no-data-message">
            <p>No sales data available for the selected period.</p>
            <button className="btn-primary" onClick={fetchSalesData}>
              Refresh Data
            </button>
          </div>
        ) : (
          <>
            <div className="table-info">
              <span>Showing {filteredSales.length} sales records</span>
              <span>Last updated: {new Date().toLocaleTimeString()}</span>
            </div>

            <table className="sales-table">
              <thead>
                <tr>
                  <th onClick={() => handleSort("saleId")}>
                    Sale ID{" "}
                    {sortConfig.key === "saleId" &&
                      (sortConfig.direction === "ascending" ? "↑" : "↓")}
                  </th>
                  <th onClick={() => handleSort("createdAt")}>
                    Date & Time{" "}
                    {sortConfig.key === "createdAt" &&
                      (sortConfig.direction === "ascending" ? "↑" : "↓")}
                  </th>
                  <th onClick={() => handleSort("customer")}>
                    Customer{" "}
                    {sortConfig.key === "customer" &&
                      (sortConfig.direction === "ascending" ? "↑" : "↓")}
                  </th>
                  <th>Products</th>
                  <th onClick={() => handleSort("totalAmount")}>
                    Amount{" "}
                    {sortConfig.key === "totalAmount" &&
                      (sortConfig.direction === "ascending" ? "↑" : "↓")}
                  </th>
                  <th onClick={() => handleSort("profit")}>
                    Profit{" "}
                    {sortConfig.key === "profit" &&
                      (sortConfig.direction === "ascending" ? "↑" : "↓")}
                  </th>
                  <th>Payment</th>
                  <th>Sold By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales
                  .filter((sale) => sale && typeof sale === "object")
                  .map((sale) => {
                    const saleId =
                      sale.saleId || (sale._id ? sale._id.slice(-6) : "N/A");
                    return (
                      <tr key={sale._id || `sale-${Math.random()}`}>
                        <td className="sale-id">#{saleId}</td>
                        <td>
                          {sale.createdAt ? formatDate(sale.createdAt) : "N/A"}
                        </td>
                        <td>{sale.customer?.name || "Walk-in Customer"}</td>
                        <td>
                          <div className="products-list">
                            {(sale.products || [])
                              .slice(0, 2)
                              .map((product, idx) => (
                                <span key={idx} className="product-chip">
                                  {product.name || "Unknown"} ×
                                  {product.quantity || 0}
                                </span>
                              ))}
                            {sale.products && sale.products.length > 2 && (
                              <span className="more-products">
                                +{sale.products.length - 2} more
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="amount">
                          {formatCurrency(sale.totalAmount || 0)}
                        </td>
                        <td className="profit">
                          {formatCurrency(sale.profit || 0)}
                        </td>
                        <td>
                          <span
                            className={`payment-method ${
                              sale.paymentMethod || "Cash"
                            }`}
                          >
                            {sale.paymentMethod || "Cash"}
                          </span>
                        </td>
                        <td>
                          <div className="sold-by">
                            <span className="seller-name">
                              {sale.soldBy?.name || "Unknown"}
                            </span>
                            <span className="seller-role">
                              {sale.soldBy?.role || "Staff"}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <button
                              className="btn-view-details"
                              onClick={() =>
                                sale && handleViewSaleDetails(sale)
                              }
                              disabled={!sale}
                            >
                              👁️ View
                            </button>
                            <button
                              className="btn-print"
                              onClick={() => sale && handlePrintReceipt(sale)}
                              disabled={!sale}
                            >
                              🖨️ Print
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </>
        )}
      </div>

      {/* Sale Details Modal */}
      {selectedSale && (
        <div className="modal-overlay" onClick={() => setSelectedSale(null)}>
          <div
            className="modal sale-details-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>
                Sale Details #
                {selectedSale.saleId ||
                  (selectedSale._id ? selectedSale._id.slice(-6) : "N/A")}
              </h3>
              <button
                className="modal-close"
                onClick={() => setSelectedSale(null)}
              >
                ×
              </button>
            </div>
            <div className="sale-details-content">
              <div className="sale-info-grid">
                <div className="info-item">
                  <label>Sale ID:</label>
                  <span>
                    #
                    {selectedSale.saleId ||
                      (selectedSale._id ? selectedSale._id.slice(-6) : "N/A")}
                  </span>
                </div>
                <div className="info-item">
                  <label>Date & Time:</label>
                  <span>
                    {selectedSale.createdAt
                      ? formatDate(selectedSale.createdAt)
                      : "N/A"}
                  </span>
                </div>
                <div className="info-item">
                  <label>Customer:</label>
                  <span>
                    {selectedSale.customer?.name || "Walk-in Customer"}
                  </span>
                </div>
                <div className="info-item">
                  <label>Customer Phone:</label>
                  <span>{selectedSale.customer?.phone || "N/A"}</span>
                </div>
                <div className="info-item">
                  <label>Sold By:</label>
                  <span>
                    {selectedSale.soldBy?.name || "Unknown"} (
                    {selectedSale.soldBy?.role || "Staff"})
                  </span>
                </div>
                <div className="info-item">
                  <label>Payment Method:</label>
                  <span
                    className={`payment-method ${
                      selectedSale.paymentMethod || "Cash"
                    }`}
                  >
                    {selectedSale.paymentMethod || "Cash"}
                  </span>
                </div>
              </div>

              <div className="products-details">
                <h4>Products Sold ({(selectedSale.products || []).length})</h4>
                <table className="products-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Quantity</th>
                      <th>Unit Price</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedSale.products || []).map((product, idx) => (
                      <tr key={idx}>
                        <td>{product.name || "Unknown"}</td>
                        <td>{product.quantity || 0}</td>
                        <td>{formatCurrency(product.price || 0)}</td>
                        <td>{formatCurrency(product.total || 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="sale-totals">
                <div className="total-row">
                  <span>Subtotal:</span>
                  <span>{formatCurrency(selectedSale.totalAmount || 0)}</span>
                </div>
                <div className="total-row profit">
                  <span>Profit:</span>
                  <span>{formatCurrency(selectedSale.profit || 0)}</span>
                </div>
                <div className="total-row grand-total">
                  <span>Total Amount:</span>
                  <span>{formatCurrency(selectedSale.totalAmount || 0)}</span>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  className="btn-secondary"
                  onClick={() => setSelectedSale(null)}
                >
                  Close
                </button>
                <button
                  className="btn-primary"
                  onClick={() =>
                    selectedSale && handlePrintReceipt(selectedSale)
                  }
                >
                  🖨️ Print Receipt
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesTransactionPage;
