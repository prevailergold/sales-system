import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ItemSold.css";

interface ItemSale {
  _id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  category: string;
  saleDate: string;
  receiptNumber: string;
  soldBy: string;
}

interface CategoryStats {
  category: string;
  quantity: number;
  totalAmount: number;
  percentage: number;
}

interface DailySales {
  date: string;
  items: number;
  revenue: number;
}

interface TimeSlotPerformance {
  timeSlot: string;
  itemsSold: number;
  percentage: number;
}

interface ItemStats {
  totalItemsSold: number;
  totalRevenue: number;
  avgPricePerItem: number;
  bestSellingItem: string;
  bestSellingCategory: string;
}

const ItemsSold = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<ItemSale[]>([]);
  const [filteredItems, setFilteredItems] = useState<ItemSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<
    "today" | "week" | "month" | "all"
  >("week");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(15);

  // Analytics states
  const [categoryStats, setCategoryStats] = useState<CategoryStats[]>([]);
  const [dailySales, setDailySales] = useState<DailySales[]>([]);
  const [timeSlotPerformance, setTimeSlotPerformance] = useState<
    TimeSlotPerformance[]
  >([]);
  const [topSellingItems, setTopSellingItems] = useState<ItemSale[]>([]);
  const [itemStats, setItemStats] = useState<ItemStats>({
    totalItemsSold: 0,
    totalRevenue: 0,
    avgPricePerItem: 0,
    bestSellingItem: "",
    bestSellingCategory: "",
  });

  useEffect(() => {
    fetchItems();
  }, [timeFilter]);

  useEffect(() => {
    filterItems();
  }, [items, searchTerm, categoryFilter]);

  useEffect(() => {
    calculateAnalytics();
  }, [filteredItems]);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");

      // Fetch from your backend API
      const endpoint = `http://localhost:5000/api/items/sold?filter=${timeFilter}`;
      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setItems(data.items || []);
        } else {
          console.error("API Error:", data.message);
          alert("Failed to fetch items. Please try again.");
        }
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    } catch (error) {
      console.error("Error fetching items:", error);
      // You can show a user-friendly error message here
      alert("Unable to connect to server. Please check your connection.");
    } finally {
      setLoading(false);
    }
  };

  const filterItems = () => {
    let filtered = [...items];

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.name.toLowerCase().includes(term) ||
          item.category.toLowerCase().includes(term) ||
          item.receiptNumber.toLowerCase().includes(term)
      );
    }

    // Category filter
    if (categoryFilter !== "all") {
      filtered = filtered.filter((item) => item.category === categoryFilter);
    }

    setFilteredItems(filtered);
    setCurrentPage(1);
  };

  const calculateAnalytics = () => {
    if (filteredItems.length === 0) {
      // Reset analytics if no items
      setCategoryStats([]);
      setDailySales([]);
      setTimeSlotPerformance([]);
      setTopSellingItems([]);
      setItemStats({
        totalItemsSold: 0,
        totalRevenue: 0,
        avgPricePerItem: 0,
        bestSellingItem: "",
        bestSellingCategory: "",
      });
      return;
    }

    // Calculate total items and revenue
    const totalItemsSold = filteredItems.reduce(
      (sum, item) => sum + item.quantity,
      0
    );
    const totalRevenue = filteredItems.reduce(
      (sum, item) => sum + item.totalAmount,
      0
    );

    // Calculate average price per item
    const avgPricePerItem = totalRevenue / totalItemsSold;

    // Find best selling item
    const itemMap = new Map<string, number>();
    filteredItems.forEach((item) => {
      const current = itemMap.get(item.name) || 0;
      itemMap.set(item.name, current + item.quantity);
    });

    let bestSellingItem = "";
    let maxQuantity = 0;
    itemMap.forEach((quantity, name) => {
      if (quantity > maxQuantity) {
        maxQuantity = quantity;
        bestSellingItem = name;
      }
    });

    // Find best selling category
    const categoryMap = new Map<string, number>();
    filteredItems.forEach((item) => {
      const current = categoryMap.get(item.category) || 0;
      categoryMap.set(item.category, current + item.quantity);
    });

    let bestSellingCategory = "";
    let maxCategoryQuantity = 0;
    categoryMap.forEach((quantity, category) => {
      if (quantity > maxCategoryQuantity) {
        maxCategoryQuantity = quantity;
        bestSellingCategory = category;
      }
    });

    setItemStats({
      totalItemsSold,
      totalRevenue,
      avgPricePerItem,
      bestSellingItem,
      bestSellingCategory,
    });

    // Calculate category statistics
    const categories: CategoryStats[] = [];
    categoryMap.forEach((quantity, category) => {
      const categoryItems = filteredItems.filter(
        (item) => item.category === category
      );
      const categoryRevenue = categoryItems.reduce(
        (sum, item) => sum + item.totalAmount,
        0
      );
      const percentage = (quantity / totalItemsSold) * 100;

      categories.push({
        category,
        quantity,
        totalAmount: categoryRevenue,
        percentage: parseFloat(percentage.toFixed(2)),
      });
    });

    categories.sort((a, b) => b.quantity - a.quantity);
    setCategoryStats(categories);

    // Calculate daily sales
    const dailyMap = new Map<string, { items: number; revenue: number }>();
    filteredItems.forEach((item) => {
      const date = new Date(item.saleDate).toLocaleDateString();
      const current = dailyMap.get(date) || { items: 0, revenue: 0 };
      dailyMap.set(date, {
        items: current.items + item.quantity,
        revenue: current.revenue + item.totalAmount,
      });
    });

    const daily: DailySales[] = Array.from(dailyMap.entries()).map(
      ([date, data]) => ({
        date,
        items: data.items,
        revenue: data.revenue,
      })
    );

    daily.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    setDailySales(daily.slice(0, 7)); // Last 7 days

    // Calculate time slot performance
    const timeSlots: Record<string, number> = {
      "Morning (8AM-12PM)": 0,
      "Afternoon (12PM-4PM)": 0,
      "Evening (4PM-8PM)": 0,
      "Night (8PM-12AM)": 0,
    };

    filteredItems.forEach((item) => {
      const hour = new Date(item.saleDate).getHours();
      if (hour >= 8 && hour < 12)
        timeSlots["Morning (8AM-12PM)"] += item.quantity;
      else if (hour >= 12 && hour < 16)
        timeSlots["Afternoon (12PM-4PM)"] += item.quantity;
      else if (hour >= 16 && hour < 20)
        timeSlots["Evening (4PM-8PM)"] += item.quantity;
      else timeSlots["Night (8PM-12AM)"] += item.quantity;
    });

    const timePerformance: TimeSlotPerformance[] = Object.entries(timeSlots)
      .map(([timeSlot, itemsSold]) => ({
        timeSlot,
        itemsSold,
        percentage:
          totalItemsSold > 0
            ? parseFloat(((itemsSold / totalItemsSold) * 100).toFixed(2))
            : 0,
      }))
      .sort((a, b) => b.itemsSold - a.itemsSold);

    setTimeSlotPerformance(timePerformance);

    // Find top selling items
    const aggregatedItems: Map<string, ItemSale> = new Map();
    filteredItems.forEach((item) => {
      if (aggregatedItems.has(item.name)) {
        const existing = aggregatedItems.get(item.name)!;
        existing.quantity += item.quantity;
        existing.totalAmount += item.totalAmount;
      } else {
        aggregatedItems.set(item.name, { ...item });
      }
    });

    const topItems = Array.from(aggregatedItems.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);

    setTopSellingItems(topItems);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US").format(amount) + " XAF";
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getCategories = () => {
    const categories = new Set(items.map((item) => item.category));
    return Array.from(categories).sort();
  };

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredItems.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);

  const handleExport = () => {
    // Simple CSV export
    const headers = [
      "Name",
      "Category",
      "Quantity",
      "Unit Price",
      "Total Amount",
      "Sale Date",
      "Receipt #",
    ];
    const csvContent = [
      headers.join(","),
      ...filteredItems.map((item) =>
        [
          `"${item.name}"`,
          `"${item.category}"`,
          item.quantity,
          item.unitPrice,
          item.totalAmount,
          `"${formatDate(item.saleDate)}"`,
          `"${item.receiptNumber}"`,
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `items-sold-${timeFilter}-${
      new Date().toISOString().split("T")[0]
    }.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleViewReceipt = (receiptNumber: string) => {
    navigate(`/receipts/${receiptNumber}`);
  };

  return (
    <div className="items-sold-wrapper">
      {/* Header */}
      <div className="items-sold-header">
        <button className="back-btn" onClick={() => navigate("/dashboard")}>
          ← Back to Dashboard
        </button>
        <div className="header-content">
          <h1>Items Sold Analysis</h1>
          <p>Track product performance and sales patterns</p>
        </div>
        <div className="header-stats">
          <div className="stat-badge">
            <span className="stat-label">Total Items Sold</span>
            <span className="stat-value">
              {itemStats.totalItemsSold.toLocaleString()}
            </span>
          </div>
          <div className="stat-badge">
            <span className="stat-label">Total Revenue</span>
            <span className="stat-value">
              {formatCurrency(itemStats.totalRevenue)}
            </span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="controls-section">
        <div className="controls-row">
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

          <div className="category-filter">
            <select
              className="category-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              {getCategories().map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="search-section">
          <div className="search-container">
            <input
              type="text"
              className="search-input"
              placeholder="Search by item name, category, or receipt #..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <span className="search-icon">🔍</span>
          </div>
          <button className="export-btn" onClick={handleExport}>
            📊 Export Data
          </button>
          <button
            className="refresh-btn"
            onClick={fetchItems}
            disabled={loading}
          >
            🔄 {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="stats-summary">
        <div className="stat-card">
          <div className="stat-icon">📦</div>
          <div className="stat-details">
            <h3>Average Price Per Item</h3>
            <p className="stat-value">
              {formatCurrency(itemStats.avgPricePerItem)}
            </p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">🏆</div>
          <div className="stat-details">
            <h3>Best Selling Item</h3>
            <p className="stat-value">{itemStats.bestSellingItem || "N/A"}</p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-details">
            <h3>Best Category</h3>
            <p className="stat-value">
              {itemStats.bestSellingCategory || "N/A"}
            </p>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">📈</div>
          <div className="stat-details">
            <h3>Average Items/Day</h3>
            <p className="stat-value">
              {dailySales.length > 0
                ? Math.round(
                    dailySales.reduce((sum, day) => sum + day.items, 0) /
                      dailySales.length
                  )
                : 0}
            </p>
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="analytics-section">
        <div className="analytics-row">
          {/* Category Breakdown */}
          <div className="analytics-card">
            <h3>Category Breakdown</h3>
            <div className="category-chart">
              {categoryStats.length === 0 ? (
                <div className="no-data">No category data available</div>
              ) : (
                categoryStats.map((stat) => (
                  <div key={stat.category} className="category-item">
                    <div className="category-header">
                      <span className="category-name">{stat.category}</span>
                      <span className="category-percentage">
                        {stat.percentage}%
                      </span>
                    </div>
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{ width: `${stat.percentage}%` }}
                      ></div>
                    </div>
                    <div className="category-details">
                      <span>{stat.quantity.toLocaleString()} items</span>
                      <span>{formatCurrency(stat.totalAmount)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Time Slot Performance */}
          <div className="analytics-card">
            <h3>Best Time to Sell</h3>
            <div className="time-slots">
              {timeSlotPerformance.map((slot) => (
                <div key={slot.timeSlot} className="time-slot">
                  <div className="time-slot-header">
                    <span className="time-label">{slot.timeSlot}</span>
                    <span className="time-percentage">{slot.percentage}%</span>
                  </div>
                  <div className="time-bar">
                    <div
                      className="time-fill"
                      style={{ width: `${slot.percentage}%` }}
                    ></div>
                  </div>
                  <div className="time-items">
                    {slot.itemsSold.toLocaleString()} items
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top Selling Items */}
        <div className="analytics-card full-width">
          <h3>Top Selling Items</h3>
          <div className="top-items-table">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  <th>Quantity Sold</th>
                  <th>Total Revenue</th>
                  <th>Avg Price</th>
                </tr>
              </thead>
              <tbody>
                {topSellingItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="no-data">
                      No items found
                    </td>
                  </tr>
                ) : (
                  topSellingItems.map((item, index) => (
                    <tr key={index}>
                      <td className="item-name">{item.name}</td>
                      <td className="item-category">{item.category}</td>
                      <td className="item-quantity">
                        {item.quantity.toLocaleString()}
                      </td>
                      <td className="item-revenue">
                        {formatCurrency(item.totalAmount)}
                      </td>
                      <td className="item-avg-price">
                        {formatCurrency(item.totalAmount / item.quantity)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="items-table-section">
        <div className="table-header">
          <h2>All Sold Items ({filteredItems.length})</h2>
          <div className="table-info">
            Showing {indexOfFirstItem + 1}-
            {Math.min(indexOfLastItem, filteredItems.length)} of{" "}
            {filteredItems.length} items
          </div>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Loading items...</p>
          </div>
        ) : (
          <>
            <div className="table-container">
              <table className="items-table">
                <thead>
                  <tr>
                    <th>Item Name</th>
                    <th>Category</th>
                    <th>Quantity</th>
                    <th>Unit Price</th>
                    <th>Total Amount</th>
                    <th>Sale Date</th>
                    <th>Receipt #</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="no-data">
                        <div className="empty-state">
                          <div className="empty-icon">📦</div>
                          <h3>No items found</h3>
                          <p>Try adjusting your filters or search</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    currentItems.map((item) => (
                      <tr key={item._id} className="item-row">
                        <td className="item-name">{item.name}</td>
                        <td className="item-category">
                          <span className="category-badge">
                            {item.category}
                          </span>
                        </td>
                        <td className="item-quantity">{item.quantity}</td>
                        <td className="item-unit-price">
                          {formatCurrency(item.unitPrice)}
                        </td>
                        <td className="item-total">
                          <div className="amount-badge">
                            {formatCurrency(item.totalAmount)}
                          </div>
                        </td>
                        <td className="item-date">
                          {formatDate(item.saleDate)}
                        </td>
                        <td className="item-receipt">
                          <div className="receipt-badge">
                            {item.receiptNumber}
                          </div>
                        </td>
                        <td className="actions">
                          <button
                            className="view-btn"
                            onClick={() =>
                              handleViewReceipt(item.receiptNumber)
                            }
                          >
                            View Receipt
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filteredItems.length > itemsPerPage && (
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

export default ItemsSold;
