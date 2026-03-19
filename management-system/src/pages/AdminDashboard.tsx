import React, { useEffect, useState, Component, useMemo } from "react";
import type { ErrorInfo } from "react";
import { useNavigate } from "react-router-dom";
import "./AdminDashboard.css";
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
  AreaChart,
  Area,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ScatterChart,
  Scatter,
  Treemap,
} from "recharts";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error("Error in AdminDashboard:", error);
    console.error("Error Info:", errorInfo);
    this.setState({ errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            padding: "20px",
            margin: "20px",
            border: "2px solid red",
            borderRadius: "10px",
            backgroundColor: "#fff0f0",
          }}
        >
          <h2 style={{ color: "red" }}>
            ⚠️ Something went wrong in AdminDashboard
          </h2>
          <p>
            <strong>Error:</strong> {this.state.error?.toString()}
          </p>
          {this.state.errorInfo && (
            <details style={{ whiteSpace: "pre-wrap", marginTop: "10px" }}>
              <summary>Stack Trace</summary>
              {this.state.errorInfo.componentStack}
            </details>
          )}
          <button
            style={{
              marginTop: "15px",
              padding: "8px 16px",
              backgroundColor: "#007bff",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
            onClick={() => window.location.reload()}
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

interface Product {
  _id: string;
  name: string;
  category: string;
  price: number;
  costPrice: number;
  stock: number;
  minStock: number;
  sku: string;
  barcode: string;
  expiryDate?: string;
  supplier: string;
  status: "active" | "inactive" | "low_stock" | "expired";
  createdAt: string;
  updatedAt: string;
  description?: string;
  unit?: string;
  imageUrl?: string;
}

interface ProductSalesReport {
  date: string;
  products: Array<{
    name: string;
    quantity: number;
    price: number;
    total: number;
    saleId: string;
    time: string;
    customer?: string;
    paymentMethod: string;
    soldBy: string;
  }>;
  totalSales: number;
  totalRevenue: number;
  totalQuantity: number;
}

interface Sale {
  _id: string;
  saleId: string;
  products: Array<{
    productId: string;
    name: string;
    quantity: number;
    price: number;
    total: number;
    costPrice?: number;
    profit?: number;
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

interface DailyProfit {
  date: string;
  profit: number;
  revenue: number;
  salesCount: number;
}

interface ProductPerformance {
  productId: string;
  name: string;
  sales: number;
  revenue: number;
  profit: number;
  stockLeft: number;
  [key: string]: any;
}

interface DashboardStats {
  totalRevenue: number;
  totalProfit: number;
  totalProducts: number;
  lowStockProducts: number;
  expiredProducts: number;
  todayRevenue: number;
  todayProfit: number;
  totalSalesToday: number;
  averageSaleValue: number;
  totalCustomers: number;
  totalOrders: number;
  totalSales: number;
  monthlyRevenue: number;
  monthlyProfit: number;
  topProducts: Array<{ name: string; sales: number; revenue: number }>;
  totalInventoryValue?: number;
  outOfStockProducts?: number;
  activeUsers?: number;
  profitMargin?: number;
}

interface User {
  _id: string;
  name: string;
  email: string;
  role: "admin" | "superadmin" | "salesperson";
  isActive: boolean;
  createdAt: string;
}

const CHART_COLORS = {
  revenue: "#8884d8",
  profit: "#82ca9d",
  sales: "#ffc658",
  customers: "#0088FE",
  products: "#00C49F",
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("overview");
  const [stats, setStats] = useState<DashboardStats>({
    totalRevenue: 0,
    totalProfit: 0,
    totalProducts: 0,
    lowStockProducts: 0,
    expiredProducts: 0,
    todayRevenue: 0,
    todayProfit: 0,
    totalSalesToday: 0,
    averageSaleValue: 0,
    totalCustomers: 0,
    totalOrders: 0,
    totalSales: 0,
    monthlyRevenue: 0,
    monthlyProfit: 0,
    topProducts: [],
    totalInventoryValue: 0,
    outOfStockProducts: 0,
    activeUsers: 0,
    profitMargin: 0,
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [filteredSales, setFilteredSales] = useState<Sale[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [dailyProfits, setDailyProfits] = useState<DailyProfit[]>([]);
  const [productPerformance] = useState<ProductPerformance[]>([]);
  const [showProductSalesReport, setShowProductSalesReport] = useState(false);
  const [productSalesData, setProductSalesData] = useState<
    ProductSalesReport[]
  >([]);
  const [selectedReportDate, setSelectedReportDate] = useState<string>("");
  const [productSalesReport, setProductSalesReport] = useState<any[]>([]);
  const [reportStats, setReportStats] = useState<any>(null);
  const [reportPagination, setReportPagination] = useState<any>(null);
  const [reportPage, setReportPage] = useState(1);
  const [reportStartDate, setReportStartDate] = useState("");
  const [reportEndDate, setReportEndDate] = useState("");
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [timeRange, setTimeRange] = useState("all");
  const [showAddUser, setShowAddUser] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showUploadImage, setShowUploadImage] = useState(false);
  const [selectedProductForImage, setSelectedProductForImage] = useState<
    string | null
  >(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    role: "salesperson" as "admin" | "superadmin" | "salesperson",
    isActive: true,
  });

  const [newProduct, setNewProduct] = useState({
    name: "",
    category: "",
    price: 0,
    costPrice: 0,
    stock: 0,
    minStock: 10,
    sku: "",
    barcode: "",
    expiryDate: "",
    supplier: "",
    description: "",
    unit: "piece",
    imageUrl: "",
  });

  const [showCategoryReport, setShowCategoryReport] = useState(false);
  const [categoryReportData, setCategoryReportData] = useState<
    Array<{
      date: string;
      dateDisplay: string;
      totalAmount: number;
      salesCount: number;
      categories: Array<{
        category: string;
        total: number;
        quantity: number;
        products: Array<{
          name: string;
          quantity: number;
          price: number;
          total: number;
        }>;
      }>;
    }>
  >([]);

  // FIXED: Helper function to calculate sale totals from products
  const calculateSaleTotals = (sale: Sale) => {
    let calculatedTotalAmount = sale.totalAmount || 0;
    let calculatedProfit = sale.profit || 0;

    // FIX: Always calculate from products if available, regardless of existing values
    if (
      sale.products &&
      Array.isArray(sale.products) &&
      sale.products.length > 0
    ) {
      // Recalculate from products to ensure accuracy
      calculatedTotalAmount = sale.products.reduce((sum, product) => {
        // FIX: Use product.total if available, otherwise calculate price * quantity
        const productTotal =
          product.total || (product.price || 0) * (product.quantity || 1);
        return sum + (productTotal || 0);
      }, 0);

      calculatedProfit = sale.products.reduce((sum, product) => {
        const productTotal =
          product.total || (product.price || 0) * (product.quantity || 1);
        const productCost = (product.costPrice || 0) * (product.quantity || 1);
        const productProfit = productTotal - productCost;
        return sum + productProfit;
      }, 0);
    }

    // FIX: If still 0, use the original values
    if (calculatedTotalAmount === 0 && sale.totalAmount > 0) {
      calculatedTotalAmount = sale.totalAmount;
    }

    if (calculatedProfit === 0 && sale.profit > 0) {
      calculatedProfit = sale.profit;
    }

    return { calculatedTotalAmount, calculatedProfit };
  };

  const uploadProductImage = async (
    productId: string,
    image: File,
    token: string,
  ) => {
    const formData = new FormData();
    formData.append("image", image);

    const response = await fetch(
      `http://localhost:5000/api/products/${productId}/image`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Upload failed");
    }

    return response.json();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImageFile(e.target.files[0]);
    }
  };

  const handleImageUpload = async () => {
    if (!imageFile || !selectedProductForImage) {
      setUploadMessage("Please select an image");
      return;
    }

    try {
      setUploadLoading(true);
      setUploadMessage("");

      const token = localStorage.getItem("token");
      if (!token) {
        setUploadMessage("Not authenticated");
        return;
      }

      // Upload the image
      const result = await uploadProductImage(
        selectedProductForImage,
        imageFile,
        token,
      );

      if (result && result.product) {
        // Update the specific product in state
        setProducts((prevProducts) =>
          prevProducts.map((p) =>
            p._id === selectedProductForImage
              ? { ...p, imageUrl: result.product.imageUrl }
              : p,
          ),
        );

        setUploadMessage("✅ Image uploaded successfully! Product updated.");
      } else {
        // Fallback: Refresh all data
        fetchAdminData();
        setUploadMessage("✅ Image uploaded successfully! Refreshing...");
      }

      // Close modal
      setTimeout(() => {
        setShowUploadImage(false);
        setSelectedProductForImage(null);
        setImageFile(null);
        setUploadMessage("");
      }, 2000);
    } catch (error: any) {
      setUploadMessage(error?.message || "Image upload failed");
    } finally {
      setUploadLoading(false);
    }
  };
  const handleTabChange = (tabName: string) => {
    try {
      setActiveTab(tabName);
      window.scrollTo(0, 0);
    } catch (error) {
      console.error("Error changing tab:", error);
    }
  };

  const getCurrentUser = () => {
    try {
      const userString = localStorage.getItem("user");
      return userString ? JSON.parse(userString) : null;
    } catch (error) {
      console.error("Error parsing user from localStorage:", error);
      return null;
    }
  };

  const navigateBasedOnRole = () => {
    const user = getCurrentUser();
    if (!user) {
      navigate("/login");
      return;
    }

    if (user.role === "superadmin" || user.role === "admin") {
      navigate("/admin-dashboard");
    } else {
      navigate("/dashboard");
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  useEffect(() => {
    if (sales.length > 0) {
      setFilteredSales(sales);
    }
  }, [sales]);

  const calculateDailyProfits = (
    salesData: Sale[],
    days: number = 7,
  ): DailyProfit[] => {
    if (!salesData || salesData.length === 0) {
      return generateMockDailyProfits(days);
    }

    const profits = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateString = date.toISOString().split("T")[0];

      const salesOnDate = salesData.filter((sale) => {
        const saleDate = new Date(sale.createdAt);
        const saleDateString = saleDate.toISOString().split("T")[0];
        return saleDateString === dateString;
      });

      const profit = salesOnDate.reduce((sum, sale) => {
        const { calculatedProfit } = calculateSaleTotals(sale);
        return sum + calculatedProfit;
      }, 0);
      const revenue = salesOnDate.reduce((sum, sale) => {
        const { calculatedTotalAmount } = calculateSaleTotals(sale);
        return sum + calculatedTotalAmount;
      }, 0);
      const salesCount = salesOnDate.length;

      profits.push({
        date: dateString,
        profit,
        revenue,
        salesCount,
      });
    }

    return profits;
  };

  const prepareProductSalesReportData = (
    timeRange: "today" | "week" | "month" | "all" = "today",
  ): ProductSalesReport[] => {
    try {
      if (!sales || sales.length === 0) {
        return [];
      }

      let filteredData = [...sales];
      const now = new Date();

      if (timeRange === "today") {
        const startOfDay = new Date(now.setHours(0, 0, 0, 0));
        filteredData = sales.filter((sale) => {
          const saleDate = new Date(sale.createdAt);
          return saleDate >= startOfDay;
        });
      } else if (timeRange === "week") {
        const startOfWeek = new Date(now.setDate(now.getDate() - 7));
        filteredData = sales.filter((sale) => {
          const saleDate = new Date(sale.createdAt);
          return saleDate >= startOfWeek;
        });
      } else if (timeRange === "month") {
        const startOfMonth = new Date(now.setMonth(now.getMonth() - 1));
        filteredData = sales.filter((sale) => {
          const saleDate = new Date(sale.createdAt);
          return saleDate >= startOfMonth;
        });
      }

      if (filteredData.length === 0) {
        return [];
      }

      const salesByDate = new Map<string, Sale[]>();

      filteredData.forEach((sale) => {
        const saleDate = new Date(sale.createdAt);
        const dateKey = saleDate.toLocaleDateString("en-US", {
          year: "numeric",
          month: "short",
          day: "numeric",
        });

        if (!salesByDate.has(dateKey)) {
          salesByDate.set(dateKey, []);
        }
        salesByDate.get(dateKey)!.push(sale);
      });

      const reportData: ProductSalesReport[] = [];

      salesByDate.forEach((salesForDate, date) => {
        const productsList: Array<{
          name: string;
          quantity: number;
          price: number;
          total: number;
          saleId: string;
          time: string;
          customer?: string;
          paymentMethod: string;
          soldBy: string;
        }> = [];

        let totalSales = 0;
        let totalRevenue = 0;
        let totalQuantity = 0;

        salesForDate.forEach((sale) => {
          totalSales++;
          const { calculatedTotalAmount } = calculateSaleTotals(sale);
          totalRevenue += calculatedTotalAmount;

          if (sale.products && Array.isArray(sale.products)) {
            sale.products.forEach((productItem) => {
              const productName = productItem.name || "Unknown Product";
              const quantity = productItem.quantity || 0;
              const price = productItem.price || 0;
              const total = productItem.total || price * quantity;

              const saleTime = new Date(sale.createdAt).toLocaleTimeString(
                "en-US",
                {
                  hour: "2-digit",
                  minute: "2-digit",
                },
              );

              productsList.push({
                name: productName,
                quantity: quantity,
                price: price,
                total: total,
                saleId: sale.saleId || sale._id.slice(-6),
                time: saleTime,
                customer: sale.customer?.name || "Walk-in",
                paymentMethod: sale.paymentMethod || "Unknown",
                soldBy: sale.soldBy?.name || "Unknown",
              });

              totalQuantity += quantity;
            });
          }
        });

        productsList.sort((a, b) => {
          const timeA = new Date(`1970-01-01T${a.time}`).getTime();
          const timeB = new Date(`1970-01-01T${b.time}`).getTime();
          return timeB - timeA;
        });

        reportData.push({
          date,
          products: productsList,
          totalSales,
          totalRevenue,
          totalQuantity,
        });
      });

      reportData.sort((a, b) => {
        const dateA = new Date(a.date);
        const dateB = new Date(b.date);
        return dateB.getTime() - dateA.getTime();
      });

      return reportData;
    } catch (error) {
      console.error("Error in prepareProductSalesReportData:", error);
      return [];
    }
  };

  const debugProductImages = () => {
    console.log("=== DEBUG PRODUCT IMAGES ===");
    console.log("Total products:", products.length);

    products.forEach((product, index) => {
      console.log(`Product ${index + 1}: "${product.name}"`, {
        _id: product._id,
        hasImageUrl: !!product.imageUrl,
        imageUrl: product.imageUrl,
        hasImageField: !!(product as any).image,
        image: (product as any).image,
        allFields: Object.keys(product),
        fullProduct: product,
      });
    });

    console.log("=== END DEBUG ===");
  };

  const showProductSalesReportModal = () => {
    if (sales.length === 0) {
      alert("❌ No sales data available. Please make some sales first.");
      return;
    }

    const reportData = prepareProductSalesReportData("all");

    if (reportData.length === 0) {
      alert("❌ No sales found in the database.");
      return;
    }

    setProductSalesData(reportData);

    if (reportData.length > 0) {
      setSelectedReportDate(reportData[0].date);
    }

    setShowProductSalesReport(true);
  };

  const generateProductSalesCSV = () => {
    try {
      if (!productSalesData || productSalesData.length === 0) {
        alert("No report data available!");
        return;
      }

      let csvContent = "Product Sales Report\n\n";
      csvContent += "SUMMARY\n";
      csvContent += `Total Days: ${productSalesData.length}\n`;
      csvContent += `Total Transactions: ${productSalesData.reduce(
        (sum, day) => sum + day.totalSales,
        0,
      )}\n`;
      csvContent += `Total Products Sold: ${productSalesData.reduce(
        (sum, day) => sum + day.totalQuantity,
        0,
      )}\n`;
      csvContent += `Total Revenue: ${formatCurrency(
        productSalesData.reduce((sum, day) => sum + day.totalRevenue, 0),
      )}\n`;
      csvContent += `Report Generated: ${new Date().toLocaleString()}\n\n`;

      productSalesData.forEach((dayData) => {
        csvContent += `Date: ${dayData.date}\n`;
        csvContent += `Total Sales: ${dayData.totalSales} transactions\n`;
        csvContent += `Total Revenue: ${formatCurrency(
          dayData.totalRevenue,
        )}\n`;
        csvContent += `Total Products Sold: ${dayData.totalQuantity}\n\n`;

        csvContent +=
          "Sale ID,Time,Customer,Product,Quantity,Price,Total,Payment Method,Sold By\n";

        dayData.products.forEach((product) => {
          csvContent += `${product.saleId},${product.time},${
            product.customer || "Walk-in"
          },${product.name},${product.quantity},${formatCurrency(
            product.price,
          )},${formatCurrency(product.total)},${product.paymentMethod},${
            product.soldBy
          }\n`;
        });

        csvContent += "\n" + "=".repeat(50) + "\n\n";
      });

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);

      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `product-sales-report-${new Date().getTime()}.csv`,
      );

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      alert(
        `✅ CSV downloaded successfully!\n\nFile: product-sales-report.csv\nTotal Days: ${productSalesData.length}`,
      );
    } catch (error) {
      console.error("Error in generateProductSalesCSV:", error);
      alert(
        `❌ Error generating CSV: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  };

  const calculateRealProductPerformance = (
    salesData: Sale[],
    productsData: Product[],
  ): ProductPerformance[] => {
    if (
      !salesData ||
      !Array.isArray(salesData) ||
      salesData.length === 0 ||
      !productsData ||
      !Array.isArray(productsData) ||
      productsData.length === 0
    ) {
      return [];
    }

    const productMap = new Map<
      string,
      {
        name: string;
        sales: number;
        revenue: number;
        profit: number;
        stockLeft: number;
      }
    >();

    productsData.forEach((product) => {
      if (product && product._id) {
        productMap.set(product._id, {
          name: product.name || "Unknown",
          sales: 0,
          revenue: 0,
          profit: 0,
          stockLeft: product.stock || 0,
        });
      }
    });

    salesData.forEach((sale) => {
      if (sale && sale.products && Array.isArray(sale.products)) {
        sale.products.forEach((item) => {
          if (item && item.productId && productMap.has(item.productId)) {
            const current = productMap.get(item.productId)!;
            const product = productsData.find(
              (p) => p && p._id === item.productId,
            );
            const costPrice = product?.costPrice || 0;
            const quantity = item.quantity || 0;
            const price = item.price || 0;
            const total = item.total || price * quantity;
            const profit = (price - costPrice) * quantity;

            productMap.set(item.productId, {
              ...current,
              sales: current.sales + quantity,
              revenue: current.revenue + total,
              profit: current.profit + profit,
            });
          }
        });
      }
    });

    const performanceArray = Array.from(productMap.entries()).map(
      ([productId, data]) => ({
        productId,
        ...data,
      }),
    );

    return performanceArray
      .sort((first, second) => second.revenue - first.revenue)
      .slice(0, 10);
  };

  const calculateRealStats = () => {
    if (!sales || sales.length === 0 || !products || products.length === 0)
      return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(today);
    todayEnd.setHours(23, 59, 59, 999);

    const todaySales = sales.filter((sale) => {
      const saleDate = new Date(sale.createdAt);
      return saleDate >= today && saleDate <= todayEnd;
    });

    const totalRevenue = sales.reduce((sum, sale) => {
      const { calculatedTotalAmount } = calculateSaleTotals(sale);
      return sum + calculatedTotalAmount;
    }, 0);
    const totalProfit = sales.reduce((sum, sale) => {
      const { calculatedProfit } = calculateSaleTotals(sale);
      return sum + calculatedProfit;
    }, 0);
    const todayRevenue = todaySales.reduce((sum, sale) => {
      const { calculatedTotalAmount } = calculateSaleTotals(sale);
      return sum + calculatedTotalAmount;
    }, 0);
    const todayProfit = todaySales.reduce((sum, sale) => {
      const { calculatedProfit } = calculateSaleTotals(sale);
      return sum + calculatedProfit;
    }, 0);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const monthlySales = sales.filter((sale) => {
      const saleDate = new Date(sale.createdAt);
      return saleDate >= thirtyDaysAgo;
    });
    const monthlyRevenue = monthlySales.reduce((sum, sale) => {
      const { calculatedTotalAmount } = calculateSaleTotals(sale);
      return sum + calculatedTotalAmount;
    }, 0);
    const monthlyProfit = monthlySales.reduce((sum, sale) => {
      const { calculatedProfit } = calculateSaleTotals(sale);
      return sum + calculatedProfit;
    }, 0);

    const uniqueCustomers = new Set(
      sales
        .map((sale) => sale.customer?.name)
        .filter((name) => name && name.trim() !== ""),
    ).size;

    const totalInventoryValue = products.reduce(
      (sum, p) => sum + (p.costPrice || 0) * (p.stock || 0),
      0,
    );
    const outOfStockProducts = getOutOfStockProducts().length;
    const activeUsers = users.filter((u) => u.isActive).length;
    const profitMargin =
      totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    setStats((prev) => ({
      ...prev,
      totalRevenue,
      totalProfit,
      totalProducts: products.length,
      lowStockProducts: getLowStockProducts().length,
      outOfStockProducts,
      expiredProducts: getExpiredProducts().length,
      todayRevenue,
      todayProfit,
      totalSalesToday: todaySales.length,
      averageSaleValue: sales.length > 0 ? totalRevenue / sales.length : 0,
      totalCustomers: uniqueCustomers,
      totalOrders: sales.length,
      totalSales: sales.length,
      monthlyRevenue,
      monthlyProfit,
      totalInventoryValue,
      activeUsers,
      profitMargin,
      topProducts: calculateRealProductPerformance(sales, products)
        .slice(0, 5)
        .map((p) => ({
          name: p.name,
          sales: p.sales,
          revenue: p.revenue,
        })),
    }));
  };

  const fetchAdminData = async () => {
    console.log("Starting fetchAdminData");
    try {
      setError("");
      const token = localStorage.getItem("token");
      const user = getCurrentUser();

      if (!user || (user.role !== "superadmin" && user.role !== "admin")) {
        setError("Access denied. Admin or Superadmin only.");
        setTimeout(() => navigateBasedOnRole(), 1000);
        return;
      }

      if (!token) {
        setError("No authentication token found. Please log in again.");
        setTimeout(() => navigate("/login"), 1000);
        return;
      }

      const [dashboardRes, salesRes, usersRes, productsRes] = await Promise.all(
        [
          fetch("http://localhost:5000/api/admin/dashboard", {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
          fetch("http://localhost:5000/api/sales", {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
          fetch("http://localhost:5000/api/users", {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
          fetch("http://localhost:5000/api/products", {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }),
        ],
      );

      if (dashboardRes.ok) {
        const statsData = await dashboardRes.json();
        console.log("Dashboard stats data:", statsData);

        if (statsData.success) {
          setStats((prev) => ({
            ...prev,
            ...statsData.data,
            totalRevenue: statsData.data.totalRevenue || 0,
            totalProfit: statsData.data.totalProfit || 0,
            totalProducts: statsData.data.totalProducts || 0,
            lowStockProducts: statsData.data.lowStockProducts || 0,
            expiredProducts: statsData.data.expiredProducts || 0,
            todayRevenue: statsData.data.todayRevenue || 0,
            todayProfit: statsData.data.todayProfit || 0,
            totalSalesToday: statsData.data.totalSalesToday || 0,
            averageSaleValue: statsData.data.averageSaleValue || 0,
            totalCustomers: statsData.data.totalCustomers || 0,
            totalOrders: statsData.data.totalOrders || 0,
            totalSales: statsData.data.totalSales || 0,
            monthlyRevenue: statsData.data.monthlyRevenue || 0,
            monthlyProfit: statsData.data.monthlyProfit || 0,
            topProducts: statsData.data.topProducts || [],
          }));
        }
      }

      if (salesRes.ok) {
        const salesData = await salesRes.json();
        console.log("Raw sales data:", salesData);

        let salesArray: Sale[] = [];
        if (salesData.sales && Array.isArray(salesData.sales)) {
          salesArray = salesData.sales;
        } else if (salesData.data && Array.isArray(salesData.data)) {
          salesArray = salesData.data;
        } else if (Array.isArray(salesData)) {
          salesArray = salesData;
        }

        // FIX: Debug sales data to see structure
        console.log("Processed sales array:", salesArray.length);
        if (salesArray.length > 0) {
          console.log("Sample sale:", {
            id: salesArray[0]._id,
            totalAmount: salesArray[0].totalAmount,
            profit: salesArray[0].profit,
            products: salesArray[0].products,
          });
        }

        setSales(salesArray);
        setDailyProfits(calculateDailyProfits(salesArray));
      }

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        console.log("Raw users data:", usersData);

        let usersArray: User[] = [];
        if (usersData.users && Array.isArray(usersData.users)) {
          usersArray = usersData.users;
        } else if (usersData.data && Array.isArray(usersData.data)) {
          usersArray = usersData.data;
        } else if (Array.isArray(usersData)) {
          usersArray = usersData;
        }

        console.log("Processed users array:", usersArray.length);
        setUsers(usersArray);
      }

      if (productsRes.ok) {
        const productsData = await productsRes.json();
        console.log("Raw products data:", productsData);

        let productsArray: Product[] = [];
        if (productsData.products && Array.isArray(productsData.products)) {
          productsArray = productsData.products;
        } else if (productsData.data && Array.isArray(productsData.data)) {
          productsArray = productsData.data;
        } else if (Array.isArray(productsData)) {
          productsArray = productsData;
        }

        // Transform products to ensure imageUrl is properly set
        const transformedProducts = productsArray.map((product: any) => ({
          _id: product._id,
          name: product.name,
          category: product.category,
          price: product.price,
          costPrice: product.costPrice,
          stock: product.stock,
          minStock: product.minStock || 10,
          sku: product.sku || "",
          barcode: product.barcode || "",
          expiryDate: product.expiryDate || "",
          supplier: product.supplier || "",
          status: product.status || "active",
          createdAt: product.createdAt,
          updatedAt: product.updatedAt,
          description: product.description || "",
          unit: product.unit || "piece",
          // Ensure imageUrl is always set, check multiple possible fields
          imageUrl: product.imageUrl || product.image || "",
        }));

        console.log("Processed products array:", transformedProducts.length);
        console.log("Sample product image:", transformedProducts[0]?.imageUrl);
        setProducts(transformedProducts);
      }

      calculateRealStats();
    } catch (error) {
      console.error("Error fetching admin data:", error);
      setError(
        `Failed to load admin data: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  };
  const fetchProductSalesReport = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Please login first");
        navigate("/login");
        return;
      }

      console.log("Fetching ALL sales data for report...");

      const response = await fetch(
        "http://localhost:5000/api/sales?limit=1000",
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      console.log("Sales data structure:", data);

      let salesArray = [];

      if (data.sales && Array.isArray(data.sales)) {
        salesArray = data.sales;
      } else if (data.data && Array.isArray(data.data)) {
        salesArray = data.data;
      } else if (Array.isArray(data)) {
        salesArray = data;
      }

      console.log(`Fetched ${salesArray.length} sales`);

      const productSalesData: any[] = [];

      salesArray.forEach((sale: any) => {
        const saleId = sale.saleId || `SALE-${sale._id.slice(-6)}`;
        const saleDate = sale.createdAt || new Date().toISOString();
        const customer = sale.customer?.name || "Walk-in";
        const soldBy = sale.soldBy?.name || "Unknown";
        const paymentMethod = sale.paymentMethod || "Cash";

        if (sale.products && Array.isArray(sale.products)) {
          sale.products.forEach((product: any) => {
            const costPrice = product.costPrice || 0;
            const price = product.price || 0;
            const quantity = product.quantity || 1;
            const total = product.total || price * quantity;
            const profit = product.profit || (price - costPrice) * quantity;

            productSalesData.push({
              _id:
                sale._id +
                "-" +
                (product.productId || product._id || Math.random()),
              saleId: saleId,
              saleDate: saleDate,
              customer: customer,
              soldBy: soldBy,
              productId: product.productId || product._id,
              productName: product.name || "Unknown Product",
              category: product.category || "Uncategorized",
              quantity: quantity,
              unitPrice: price,
              total: total,
              profit: profit,
              sku: product.sku || "N/A",
              paymentMethod: paymentMethod,
            });
          });
        } else {
          console.log("Sale has no products array:", sale);
        }
      });

      console.log(`Generated ${productSalesData.length} product sales records`);

      if (productSalesData.length > 0) {
        let filteredData = productSalesData;

        if (reportStartDate) {
          const start = new Date(reportStartDate);
          start.setHours(0, 0, 0, 0);
          filteredData = filteredData.filter(
            (item) => new Date(item.saleDate) >= start,
          );
        }

        if (reportEndDate) {
          const end = new Date(reportEndDate);
          end.setHours(23, 59, 59, 999);
          filteredData = filteredData.filter(
            (item) => new Date(item.saleDate) <= end,
          );
        }

        filteredData.sort(
          (a, b) =>
            new Date(b.saleDate).getTime() - new Date(a.saleDate).getTime(),
        );

        const startIndex = (reportPage - 1) * 50;
        const endIndex = startIndex + 50;
        const paginatedData = filteredData.slice(startIndex, endIndex);

        setProductSalesReport(paginatedData);

        const uniqueSaleIds = new Set(filteredData.map((s) => s.saleId));
        const totalSales = uniqueSaleIds.size;
        const totalProductsSold = filteredData.reduce(
          (sum, item) => sum + (item.quantity || 0),
          0,
        );
        const totalRevenue = filteredData.reduce(
          (sum, item) => sum + (item.total || 0),
          0,
        );
        const totalProfit = filteredData.reduce(
          (sum, item) => sum + (item.profit || 0),
          0,
        );

        setReportStats({
          totalSales,
          totalProductsSold,
          totalRevenue,
          totalProfit,
        });

        const totalItems = filteredData.length;
        const limit = 50;
        const totalPages = Math.ceil(totalItems / limit);

        setReportPagination({
          totalItems,
          limit,
          totalPages,
          currentPage: reportPage,
        });

        console.log("Report generated successfully:", {
          totalSales,
          totalProductsSold,
          totalRevenue,
          totalProfit,
          totalPages,
          currentPage: reportPage,
        });
      } else {
        console.log("No product sales data found");
        setProductSalesReport([]);
        setReportStats({
          totalSales: 0,
          totalProductsSold: 0,
          totalRevenue: 0,
          totalProfit: 0,
        });
        setReportPagination(null);
      }
    } catch (error) {
      console.error("Error in fetchProductSalesReport:", error);
      alert(
        `Error loading report: ${
          error instanceof Error ? error.message : "Check console for details"
        }`,
      );

      setProductSalesReport([]);
      setReportStats(null);
      setReportPagination(null);
    }
  };

  const exportProductSalesReport = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Please login first");
        return;
      }

      const params = new URLSearchParams({
        format: "csv",
      });

      if (reportStartDate) params.append("startDate", reportStartDate);
      if (reportEndDate) params.append("endDate", reportEndDate);

      const response = await fetch(
        `http://localhost:5000/api/reports/export?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `product-sales-report-${
        new Date().toISOString().split("T")[0]
      }.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      alert("Report exported successfully!");
    } catch (error) {
      console.error("Error exporting report:", error);
      alert("Failed to export report");
    }
  };

  useEffect(() => {
    if (activeTab === "product-report") {
      fetchProductSalesReport();
    }
  }, [reportPage, activeTab, reportStartDate, reportEndDate]);

  const generateMockDailyProfits = (days: number) => {
    const profits = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const profit = Math.floor(Math.random() * 50000) + 10000;
      const revenue = profit + Math.floor(Math.random() * 100000);
      const salesCount = Math.floor(Math.random() * 50) + 5;

      profits.push({
        date: date.toISOString().split("T")[0],
        profit,
        revenue,
        salesCount,
      });
    }
    return profits;
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("🚀 EDIT PRODUCT STARTED");

    const token = localStorage.getItem("token");
    if (!token) {
      alert("❌ You are not logged in. Please login again.");
      navigate("/login");
      return;
    }

    if (!newProduct.name || !newProduct.category || newProduct.price <= 0) {
      alert("Please fill in all required fields: Name, Category, and Price");
      return;
    }

    const productData: any = {
      name: newProduct.name.trim(),
      category: newProduct.category.trim(),
      price: Number(newProduct.price),
      costPrice: Number(newProduct.costPrice),
      stock: Number(newProduct.stock),
      minStock: Number(newProduct.minStock) || 10,
      sku: newProduct.sku.trim(),
      barcode: newProduct.barcode.trim(),
      supplier: newProduct.supplier.trim(),
      unit: newProduct.unit || "piece",
      description: newProduct.description.trim(),
    };

    if (newProduct.expiryDate && newProduct.expiryDate.trim() !== "") {
      productData.expiryDate = newProduct.expiryDate;
    } else {
      productData.expiryDate = null;
    }

    console.log(
      "📤 SENDING TO BACKEND - COMPLETE DATA:",
      JSON.stringify(productData, null, 2),
    );
    console.log("Product ID:", editingProduct?._id);

    try {
      if (editingProduct) {
        console.log(
          `📡 Sending PUT request to: http://localhost:5000/api/products/${editingProduct._id}`,
        );

        const response = await fetch(
          `http://localhost:5000/api/products/${editingProduct._id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(productData),
          },
        );

        console.log("📥 Response status:", response.status);

        const responseText = await response.text();
        console.log("📥 Response text:", responseText);

        let responseData;
        try {
          responseData = JSON.parse(responseText);
          console.log("📥 Parsed response data:", responseData);
        } catch (e) {
          console.error("❌ Failed to parse response as JSON:", e);
          responseData = { message: responseText };
        }

        if (response.ok) {
          console.log("✅ SUCCESS!", responseData);

          // If there's a new image file, upload it
          if (imageFile) {
            console.log("📸 Uploading new image...");
            try {
              const formData = new FormData();
              formData.append("image", imageFile);

              const imageResponse = await fetch(
                `http://localhost:5000/api/products/${editingProduct._id}/image`,
                {
                  method: "PUT",
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                  body: formData,
                },
              );

              if (imageResponse.ok) {
                const imageResult = await imageResponse.json();
                console.log("✅ Image uploaded:", imageResult);
                alert(`✅ Product and image updated successfully!`);

                // Update with image data
                const updatedProduct = imageResult.product ||
                  imageResult.data || {
                    ...editingProduct,
                    ...productData,
                    imageUrl: URL.createObjectURL(imageFile), // Temporary URL for preview
                  };

                setProducts((prevProducts) =>
                  prevProducts.map((p) =>
                    p._id === editingProduct._id
                      ? {
                          ...p,
                          ...updatedProduct,
                          _id: editingProduct._id,
                        }
                      : p,
                  ),
                );
              } else {
                console.error("❌ Image upload failed");
                alert(
                  "✅ Product updated, but image upload failed. Please try uploading the image separately.",
                );
              }
            } catch (imageError) {
              console.error("❌ Error uploading image:", imageError);
              alert(
                "✅ Product updated, but image upload failed. Please try uploading the image separately.",
              );
            }
          } else {
            alert(`✅ Product updated successfully!`);
          }

          const updatedProduct = responseData.product ||
            responseData.data || {
              ...editingProduct,
              ...productData,
            };

          console.log("🔄 Updating local state with:", updatedProduct);

          setProducts((prevProducts) =>
            prevProducts.map((p) =>
              p._id === editingProduct._id
                ? {
                    ...p,
                    ...updatedProduct,
                    _id: editingProduct._id,
                  }
                : p,
            ),
          );

          setTimeout(() => {
            calculateRealStats();
          }, 100);

          setShowAddProduct(false);
          setEditingProduct(null);

          // Refresh data from server
          setTimeout(() => {
            fetch(`http://localhost:5000/api/products/${editingProduct._id}`, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            })
              .then((res) => res.json())
              .then((verifiedData) => {
                console.log(
                  "🔍 Verified product data from backend:",
                  verifiedData,
                );
                if (verifiedData.product) {
                  setProducts((prevProducts) =>
                    prevProducts.map((p) =>
                      p._id === editingProduct._id ? verifiedData.product : p,
                    ),
                  );
                }
              })
              .catch((err) => console.error("Error verifying update:", err));
          }, 1000);

          setNewProduct({
            name: "",
            category: "",
            price: 0,
            costPrice: 0,
            stock: 0,
            minStock: 10,
            sku: "",
            barcode: "",
            expiryDate: "",
            supplier: "",
            description: "",
            unit: "piece",
            imageUrl: "",
          });
          setImageFile(null);
        } else {
          console.error("❌ BACKEND ERROR:", responseData);
          alert(
            `❌ Error ${response.status}: ${
              responseData.message || responseData.error || "Update failed"
            }`,
          );
        }
      } else {
        // For new product
        console.log("➕ Adding new product...");
        const response = await fetch("http://localhost:5000/api/products", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(productData),
        });

        const data = await response.json();
        console.log("Add response:", data);

        if (response.ok) {
          const newProductId = data.product?._id || data.data?._id;

          // If there's an image file and we have a product ID, upload the image
          if (imageFile && newProductId) {
            console.log("📸 Uploading image for new product...");
            try {
              const formData = new FormData();
              formData.append("image", imageFile);

              const imageResponse = await fetch(
                `http://localhost:5000/api/products/${newProductId}/image`,
                {
                  method: "PUT",
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                  body: formData,
                },
              );

              if (imageResponse.ok) {
                const imageResult = await imageResponse.json();
                console.log("✅ Image uploaded for new product:", imageResult);
                alert("✅ Product added with image successfully!");
              } else {
                console.error("❌ Image upload failed for new product");
                alert(
                  "✅ Product added, but image upload failed. Please try uploading the image separately.",
                );
              }
            } catch (imageError) {
              console.error(
                "❌ Error uploading image for new product:",
                imageError,
              );
              alert(
                "✅ Product added, but image upload failed. Please try uploading the image separately.",
              );
            }
          } else {
            alert("Product added successfully!");
          }

          setShowAddProduct(false);
          setNewProduct({
            name: "",
            category: "",
            price: 0,
            costPrice: 0,
            stock: 0,
            minStock: 10,
            sku: "",
            barcode: "",
            expiryDate: "",
            supplier: "",
            description: "",
            unit: "piece",
            imageUrl: "",
          });
          setImageFile(null);
          fetchAdminData(); // Refresh all data
        } else {
          alert(data.message || "Failed to add product");
        }
      }
    } catch (error: any) {
      console.error("🔥 NETWORK ERROR:", error);
      alert(`🔥 Network error: ${error.message}. Check backend server.`);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        alert("No authentication token found. Please log in again.");
        navigate("/login");
        return;
      }

      if (!newUser.name || !newUser.email || !newUser.password) {
        alert("Please fill in all required fields: Name, Email, and Password");
        return;
      }

      if (newUser.password.length < 6) {
        alert("Password must be at least 6 characters long");
        return;
      }

      console.log("Sending user data:", newUser);

      if (editingUser) {
        const userData = {
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          isActive: newUser.isActive,
        };

        if (newUser.password.trim() !== "") {
          Object.assign(userData, { password: newUser.password });
        }

        const res = await fetch(
          `http://localhost:5000/api/users/${editingUser._id}`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(userData),
          },
        );

        const data = await res.json();
        console.log("Update user response:", data);

        if (res.ok) {
          alert("User updated successfully!");
          fetchAdminData();
          setShowAddUser(false);
          setEditingUser(null);
          setNewUser({
            name: "",
            email: "",
            password: "",
            role: "salesperson",
            isActive: true,
          });
        } else {
          alert(data.message || "Failed to update user");
        }
      } else {
        const res = await fetch("http://localhost:5000/api/users/register", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(newUser),
        });

        const data = await res.json();
        console.log("User creation response:", data);

        if (res.ok) {
          alert("User created successfully!");
          fetchAdminData();
          setShowAddUser(false);
          setNewUser({
            name: "",
            email: "",
            password: "",
            role: "salesperson",
            isActive: true,
          });
        } else {
          alert(data.message || "Failed to create user");
        }
      }
    } catch (error) {
      console.error("Error creating/updating user:", error);
      alert("Failed to save user. Check console for details.");
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setNewUser({
      name: user.name,
      email: user.email,
      password: "",
      role: user.role,
      isActive: user.isActive,
    });
    setShowAddUser(true);
  };

  const handleToggleUserStatus = async (
    userId: string,
    currentStatus: boolean,
  ) => {
    if (
      !window.confirm(
        `Are you sure you want to ${
          currentStatus ? "deactivate" : "activate"
        } this user?`,
      )
    )
      return;

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        alert("No authentication token found. Please log in again.");
        navigate("/login");
        return;
      }

      console.log("Toggling user status:", userId, !currentStatus);

      const res = await fetch(
        `http://localhost:5000/api/users/${userId}/status`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ isActive: !currentStatus }),
        },
      );

      const data = await res.json();
      console.log("Toggle status response:", data);

      if (res.ok) {
        alert("User status updated successfully!");
        fetchAdminData();
      } else {
        alert(data.message || "Failed to update user status");
      }
    } catch (error) {
      console.error("Error updating user status:", error);
      alert("Failed to update user status");
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this user? This action cannot be undone.",
      )
    )
      return;

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        alert("No authentication token found. Please log in again.");
        navigate("/login");
        return;
      }

      console.log("Deleting user:", userId);

      const res = await fetch(`http://localhost:5000/api/users/${userId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await res.json();
      console.log("Delete user response:", data);

      if (res.ok) {
        alert("User deleted successfully!");
        fetchAdminData();
      } else {
        alert(data.message || "Failed to delete user");
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      alert("Failed to delete user");
    }
  };

  const handleEditProduct = (product: Product) => {
    console.log("EDIT PRODUCT CLICKED", product);
    setEditingProduct(product);
    setNewProduct({
      name: product.name,
      category: product.category,
      price: product.price,
      costPrice: product.costPrice,
      stock: product.stock,
      minStock: product.minStock || 10,
      sku: product.sku || "",
      barcode: product.barcode || "",
      expiryDate: product.expiryDate || "",
      supplier: product.supplier || "",
      description: (product as any).description || "",
      unit: (product as any).unit || "piece",
      imageUrl: product.imageUrl || "",
    });
    setShowAddProduct(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!window.confirm("Are you sure you want to delete this product?"))
      return;

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        alert("No authentication token found. Please log in again.");
        navigate("/login");
        return;
      }

      console.log("Deleting product:", productId);

      const res = await fetch(
        `http://localhost:5000/api/products/${productId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await res.json();
      console.log("Delete product response:", data);

      if (res.ok) {
        alert("Product deleted successfully!");
        fetchAdminData();
      } else {
        alert(data.message || "Failed to delete product");
      }
    } catch (error) {
      console.error("Error deleting product:", error);
      alert("Failed to delete product");
    }
  };

  const handleRestockProduct = async (productId: string, addStock: number) => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        alert("No authentication token found. Please log in again.");
        navigate("/login");
        return;
      }

      const product = products.find((p) => p._id === productId);
      if (!product) {
        alert("Product not found");
        return;
      }

      const newStock = product.stock + addStock;

      console.log("Restocking product:", productId, "New stock:", newStock);

      const res = await fetch(
        `http://localhost:5000/api/products/${productId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ stock: newStock }),
        },
      );

      const data = await res.json();
      console.log("Restock response:", data);

      if (res.ok) {
        alert("Stock updated successfully!");
        fetchAdminData();
      } else {
        alert(data.message || "Failed to update stock");
      }
    } catch (error) {
      console.error("Error restocking product:", error);
      alert("Failed to update stock");
    }
  };

  const handleViewSaleDetails = (sale: Sale) => {
    // Calculate totals using helper function
    const { calculatedTotalAmount, calculatedProfit } =
      calculateSaleTotals(sale);

    console.log("Sale details debug:", {
      saleId: sale.saleId || sale._id.slice(-6),
      originalTotal: sale.totalAmount,
      calculatedTotal: calculatedTotalAmount,
      originalProfit: sale.profit,
      calculatedProfit: calculatedProfit,
      productCount: sale.products?.length || 0,
    });

    let saleDetails = `Sale ID: ${sale.saleId || sale._id.slice(-6)}\n`;
    saleDetails += `Date: ${new Date(sale.createdAt).toLocaleString()}\n`;
    saleDetails += `Customer: ${sale.customer?.name || "Walk-in Customer"}\n`;
    saleDetails += `Total Amount: ${formatCurrency(calculatedTotalAmount)}\n`;
    saleDetails += `Profit: ${formatCurrency(calculatedProfit)}\n`;
    saleDetails += `Payment Method: ${sale.paymentMethod || "Cash"}\n`;
    saleDetails += `Sold By: ${sale.soldBy?.name || "Unknown"} (${sale.soldBy?.role || "Unknown"})\n\n`;
    saleDetails += `Products:\n`;

    if (
      sale.products &&
      Array.isArray(sale.products) &&
      sale.products.length > 0
    ) {
      sale.products.forEach((product, index) => {
        const productTotal =
          product.total || (product.price || 0) * (product.quantity || 0);
        const productCost = (product.costPrice || 0) * (product.quantity || 0);
        const productProfit = productTotal - productCost;

        saleDetails += `  ${index + 1}. ${product.name}\n`;
        saleDetails += `     Quantity: ${product.quantity || 0}\n`;
        saleDetails += `     Price: ${formatCurrency(product.price || 0)}\n`;
        saleDetails += `     Total: ${formatCurrency(productTotal)}\n`;
        saleDetails += `     Cost: ${formatCurrency(productCost)}\n`;
        saleDetails += `     Profit: ${formatCurrency(productProfit)}\n\n`;
      });

      // Add summary
      saleDetails += `\nSummary:\n`;
      saleDetails += `Total Products: ${sale.products.length}\n`;
      saleDetails += `Total Quantity: ${sale.products.reduce((sum, p) => sum + (p.quantity || 0), 0)}\n`;
      saleDetails += `Profit Margin: ${calculatedTotalAmount > 0 ? ((calculatedProfit / calculatedTotalAmount) * 100).toFixed(2) : 0}%\n`;
    } else {
      saleDetails += "  No products found\n";
    }

    alert(saleDetails);
  };

  const filterSalesByTimeRange = (range: string) => {
    setTimeRange(range);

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

  const prepareCategoryReportData = () => {
    try {
      if (!filteredSales || filteredSales.length === 0) {
        console.log("No sales data available for report");
        return null;
      }

      const salesByDate = new Map<
        string,
        {
          date: string;
          dateDisplay: string;
          totalAmount: number;
          salesCount: number;
          categories: Map<
            string,
            {
              category: string;
              total: number;
              quantity: number;
              products: Map<
                string,
                {
                  name: string;
                  quantity: number;
                  price: number;
                  total: number;
                }
              >;
            }
          >;
        }
      >();

      filteredSales.forEach((sale) => {
        const saleDate = new Date(sale.createdAt);
        const dateKey = saleDate.toISOString().split("T")[0];
        const dateDisplay = saleDate.toLocaleDateString("en-US", {
          weekday: "short",
          year: "numeric",
          month: "short",
          day: "numeric",
        });

        if (!salesByDate.has(dateKey)) {
          salesByDate.set(dateKey, {
            date: dateKey,
            dateDisplay: dateDisplay,
            totalAmount: 0,
            salesCount: 0,
            categories: new Map(),
          });
        }

        const dateData = salesByDate.get(dateKey)!;
        const { calculatedTotalAmount } = calculateSaleTotals(sale);
        dateData.totalAmount += calculatedTotalAmount;
        dateData.salesCount += 1;

        if (sale.products && Array.isArray(sale.products)) {
          sale.products.forEach((productItem) => {
            if (!productItem.name) return;

            let category = "Uncategorized";

            if (productItem.productId) {
              const product = products.find(
                (p) => p._id === productItem.productId,
              );
              if (product && product.category) {
                category = product.category;
              }
            } else {
              const productByName = products.find(
                (p) => p.name.toLowerCase() === productItem.name.toLowerCase(),
              );
              if (productByName && productByName.category) {
                category = productByName.category;
              }
            }

            if (!dateData.categories.has(category)) {
              dateData.categories.set(category, {
                category: category,
                total: 0,
                quantity: 0,
                products: new Map(),
              });
            }

            const categoryData = dateData.categories.get(category)!;

            const productKey = productItem.name.toLowerCase();
            if (!categoryData.products.has(productKey)) {
              categoryData.products.set(productKey, {
                name: productItem.name,
                quantity: 0,
                price: productItem.price || 0,
                total: 0,
              });
            }

            const productData = categoryData.products.get(productKey)!;
            const quantity = productItem.quantity || 0;
            const total =
              productItem.total || (productItem.price || 0) * quantity;

            productData.quantity += quantity;
            productData.total += total;

            categoryData.total += total;
            categoryData.quantity += quantity;
          });
        }
      });

      const reportData = Array.from(salesByDate.values()).map((dateData) => {
        const categories = Array.from(dateData.categories.values()).map(
          (category) => ({
            category: category.category,
            total: category.total,
            quantity: category.quantity,
            products: Array.from(category.products.values()).sort(
              (a, b) => b.total - a.total,
            ),
          }),
        );

        return {
          date: dateData.date,
          dateDisplay: dateData.dateDisplay,
          totalAmount: dateData.totalAmount,
          salesCount: dateData.salesCount,
          categories: categories.sort((a, b) => b.total - a.total),
        };
      });

      reportData.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      );

      return reportData;
    } catch (error) {
      console.error("Error in prepareCategoryReportData:", error);
      return null;
    }
  };

  const showDailyCategoryReport = () => {
    const reportData = prepareCategoryReportData();

    if (reportData && reportData.length > 0) {
      setCategoryReportData(reportData);

      if (reportData.length > 0) {
        setSelectedReportDate(reportData[0].date);
      }

      setShowCategoryReport(true);
      setTimeout(() => {
        const modal = document.querySelector(".modal-overlay");
        if (modal) {
          modal.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    } else {
      alert(
        "❌ No sales data available to generate report. Please make some sales first.",
      );
    }
  };

  const generateDailySalesCSV = () => {
    try {
      if (!categoryReportData || categoryReportData.length === 0) {
        alert("No report data available!");
        return;
      }

      let csvContent = "Daily Sales by Category Report\n\n";
      csvContent += "SUMMARY\n";
      csvContent += `Total Days: ${categoryReportData.length}\n`;
      csvContent += `Total Sales Transactions: ${filteredSales.length}\n`;
      csvContent += `Total Revenue: ${formatCurrency(
        filteredSales.reduce((sum, sale) => {
          const { calculatedTotalAmount } = calculateSaleTotals(sale);
          return sum + calculatedTotalAmount;
        }, 0),
      )}\n`;
      csvContent += `Report Generated: ${new Date().toLocaleString()}\n`;
      csvContent += `Time Range: ${timeRange}\n\n`;

      categoryReportData.forEach((dateData) => {
        csvContent += `Date: ${dateData.dateDisplay}\n`;
        csvContent += `Total Sales: ${dateData.salesCount}\n`;
        csvContent += `Total Revenue: ${formatCurrency(
          dateData.totalAmount,
        )}\n\n`;

        csvContent += "Category Details:\n";
        csvContent += "Category,Total Sales,Quantity Sold,Products Sold\n";

        dateData.categories.forEach((category) => {
          const productList = category.products
            .map(
              (p) =>
                `${p.name} (Qty: ${p.quantity}, Price: ${formatCurrency(
                  p.price,
                )}, Total: ${formatCurrency(p.total)})`,
            )
            .join("; ");

          csvContent += `"${category.category}",${formatCurrency(
            category.total,
          )},${category.quantity},"${productList}"\n`;
        });

        csvContent += "\n" + "=".repeat(50) + "\n\n";
      });

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      const url = URL.createObjectURL(blob);

      link.setAttribute("href", url);
      link.setAttribute(
        "download",
        `daily-sales-category-report-${new Date().getTime()}.csv`,
      );

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      URL.revokeObjectURL(url);

      alert(
        `✅ CSV downloaded successfully!\n\nFile: daily-sales-category-report.csv\nTotal Days: ${categoryReportData.length}`,
      );
    } catch (error) {
      console.error("Error in generateDailySalesCSV:", error);
      alert(
        `❌ Error generating CSV: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    }
  };

  const handleGenerateReport = (reportType: string) => {
    switch (reportType) {
      case "daily-sales-category":
        showDailyCategoryReport();
        return;
      case "sales":
        let salesCsvContent =
          "Sale ID,Date,Customer,Amount,Profit,Payment Method\n";
        filteredSales.slice(0, 10).forEach((sale) => {
          const { calculatedTotalAmount, calculatedProfit } =
            calculateSaleTotals(sale);
          salesCsvContent += `${sale.saleId || sale._id.slice(-6)},${new Date(
            sale.createdAt,
          ).toLocaleDateString()},${sale.customer?.name || "Walk-in"},${
            calculatedTotalAmount
          },${calculatedProfit},${sale.paymentMethod}\n`;
        });
        downloadCSV(
          salesCsvContent,
          `sales-report-${new Date().toISOString().split("T")[0]}.csv`,
        );
        break;
      case "inventory":
        let inventoryCsvContent = "Product,Category,Stock,Price,Cost,Status\n";
        products.slice(0, 10).forEach((product) => {
          inventoryCsvContent += `${product.name},${product.category},${product.stock},${product.price},${product.costPrice},${product.status}\n`;
        });
        downloadCSV(
          inventoryCsvContent,
          `inventory-report-${new Date().toISOString().split("T")[0]}.csv`,
        );
        break;
      case "financial":
        let financialCsvContent = "Metric,Value,Period\n";
        financialCsvContent += `Total Revenue,${stats.totalRevenue},All Time\n`;
        financialCsvContent += `Total Profit,${stats.totalProfit},All Time\n`;
        financialCsvContent += `Monthly Revenue,${stats.monthlyRevenue},This Month\n`;
        financialCsvContent += `Monthly Profit,${stats.monthlyProfit},This Month\n`;
        financialCsvContent += `Today's Revenue,${stats.todayRevenue},Today\n`;
        financialCsvContent += `Today's Profit,${stats.todayProfit},Today\n`;
        financialCsvContent += `Profit Margin,${
          stats.profitMargin ? stats.profitMargin.toFixed(2) + "%" : "0%"
        },All Time\n`;
        downloadCSV(
          financialCsvContent,
          `financial-report-${new Date().toISOString().split("T")[0]}.csv`,
        );
        break;
      default:
        alert(
          `Generating ${reportType} report...\n\nThis would normally generate a PDF or Excel file.`,
        );
    }
  };

  const downloadCSV = (csvContent: string, filename: string) => {
    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
    alert(`${filename} downloaded successfully!`);
  };

  const handleExportData = (dataType: string) => {
    alert(`Exporting ${dataType} data...`);

    let csvContent = "";
    let filename = `${dataType}-export-${
      new Date().toISOString().split("T")[0]
    }.csv`;

    switch (dataType) {
      case "sales":
        csvContent =
          "Sale ID,Date,Time,Customer,Products,Quantity,Total Amount,Profit,Payment Method,Sold By\n";
        filteredSales.forEach((sale) => {
          const date = new Date(sale.createdAt);
          const { calculatedProfit } = calculateSaleTotals(sale);
          sale.products.forEach((product) => {
            csvContent += `${
              sale.saleId || sale._id.slice(-6)
            },${date.toLocaleDateString()},${date.toLocaleTimeString()},${
              sale.customer?.name || "Walk-in"
            },${product.name},${product.quantity},${product.total || product.price * product.quantity},${
              calculatedProfit
            },${sale.paymentMethod},${sale.soldBy.name}\n`;
          });
        });
        break;
      case "products":
        csvContent =
          "Name,Category,SKU,Barcode,Stock,Min Stock,Price,Cost Price,Supplier,Expiry Date,Status,Image\n";
        products.forEach((product) => {
          csvContent += `${product.name},${product.category},${product.sku},${
            product.barcode
          },${product.stock},${product.minStock},${product.price},${
            product.costPrice
          },${product.supplier},${product.expiryDate || "N/A"},${
            product.status
          },${product.imageUrl || "N/A"}\n`;
        });
        break;
      case "users":
        csvContent = "Name,Email,Role,Status,Created At\n";
        users.forEach((user) => {
          csvContent += `${user.name},${user.email},${user.role},${
            user.isActive ? "Active" : "Inactive"
          },${new Date(user.createdAt).toLocaleDateString()}\n`;
        });
        break;
    }

    downloadCSV(csvContent, filename);
    alert(`${dataType} data exported successfully!`);
  };

  const formatCurrency = (amount: number) => {
    if (isNaN(amount) || !isFinite(amount)) {
      console.warn("Invalid amount for formatting:", amount);
      return "0 FCFA";
    }
    return (
      new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(amount) + " FCFA"
    );
  };

  const formatNumber = (num: number) => {
    if (isNaN(num) || !isFinite(num)) {
      console.warn("Invalid number for formatting:", num);
      return "0";
    }
    return new Intl.NumberFormat("en-US").format(num);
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
    } catch (error) {
      console.error("Error formatting date:", dateString, error);
      return "Invalid Date";
    }
  };

  const getExpiringProducts = () => {
    const next30Days = new Date();
    next30Days.setDate(next30Days.getDate() + 30);
    return products.filter((p) => {
      if (!p.expiryDate) return false;
      try {
        const expiry = new Date(p.expiryDate);
        return expiry <= next30Days && expiry > new Date();
      } catch (error) {
        return false;
      }
    });
  };

  const getExpiredProducts = () => {
    return products.filter((p) => {
      if (!p.expiryDate) return false;
      try {
        return new Date(p.expiryDate) <= new Date();
      } catch (error) {
        return false;
      }
    });
  };

  const getLowStockProducts = () => {
    return products.filter((p) => p.stock <= p.minStock && p.stock > 0);
  };

  const getOutOfStockProducts = () => {
    return products.filter((p) => p.stock === 0);
  };

  const getRecentSales = () => {
    return [...filteredSales]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      .slice(0, 10);
  };

  const calculateRepeatRate = () => {
    if (!filteredSales || filteredSales.length === 0) return 0;

    const customerSales = new Map<string, number>();
    filteredSales.forEach((sale) => {
      const customer = sale.customer?.name || "Unknown";
      customerSales.set(customer, (customerSales.get(customer) || 0) + 1);
    });

    const repeatCustomers = Array.from(customerSales.values()).filter(
      (count) => count > 1,
    ).length;
    const totalCustomers = customerSales.size;

    return totalCustomers > 0
      ? Math.round((repeatCustomers / totalCustomers) * 100)
      : 0;
  };

  const getTopPerformer = () => {
    if (!filteredSales || filteredSales.length === 0) return "";

    const performerSales = new Map<string, number>();
    filteredSales.forEach((sale) => {
      const performer = sale.soldBy.name;
      const { calculatedTotalAmount } = calculateSaleTotals(sale);
      performerSales.set(
        performer,
        (performerSales.get(performer) || 0) + calculatedTotalAmount,
      );
    });

    const topPerformer = Array.from(performerSales.entries()).sort(
      (a, b) => b[1] - a[1],
    )[0];

    return topPerformer ? topPerformer[0] : "";
  };

  const calculateMonthlyGrowth = () => {
    if (dailyProfits.length < 2) return 0;

    const recentDays = dailyProfits.slice(-30);
    if (recentDays.length < 2) return 0;

    const firstWeekAvg =
      recentDays.slice(0, 7).reduce((sum, day) => sum + day.revenue, 0) / 7;
    const lastWeekAvg =
      recentDays.slice(-7).reduce((sum, day) => sum + day.revenue, 0) / 7;

    if (firstWeekAvg === 0) return 0;

    const growth = ((lastWeekAvg - firstWeekAvg) / firstWeekAvg) * 100;
    return Math.round(growth * 10) / 10;
  };

  const calculateConversionRate = () => {
    return 78;
  };

  const getOnlineOrdersCount = () => {
    if (!filteredSales || filteredSales.length === 0) return 0;
    return filteredSales.filter(
      (sale) =>
        sale.paymentMethod &&
        (sale.paymentMethod.toLowerCase().includes("online") ||
          sale.paymentMethod.toLowerCase().includes("card")),
    ).length;
  };

  const salesByPaymentMethod = useMemo(() => {
    if (!filteredSales || filteredSales.length === 0) return [];

    const methodMap = new Map<string, { amount: number; count: number }>();
    filteredSales.forEach((sale) => {
      const method = sale.paymentMethod || "Unknown";
      const current = methodMap.get(method) || { amount: 0, count: 0 };
      const { calculatedTotalAmount } = calculateSaleTotals(sale);
      methodMap.set(method, {
        amount: current.amount + calculatedTotalAmount,
        count: current.count + 1,
      });
    });

    const totalAmount = Array.from(methodMap.values()).reduce(
      (sum, data) => sum + data.amount,
      0,
    );

    return Array.from(methodMap.entries()).map(([method, data]) => ({
      method,
      ...data,
      percent: totalAmount > 0 ? (data.amount / totalAmount) * 100 : 0,
    }));
  }, [filteredSales]);

  const salesByHour = useMemo(() => {
    if (!filteredSales || filteredSales.length === 0) {
      return Array.from({ length: 24 }, (_, i) => ({
        hour: i,
        label: `${i}:00`,
        sales: 0,
        revenue: 0,
      }));
    }

    const hours = Array.from({ length: 24 }, (_, i) => ({
      hour: i,
      label: `${i}:00`,
      sales: 0,
      revenue: 0,
    }));

    filteredSales.forEach((sale) => {
      const hour = new Date(sale.createdAt).getHours();
      const { calculatedTotalAmount } = calculateSaleTotals(sale);
      hours[hour].sales += 1;
      hours[hour].revenue += calculatedTotalAmount;
    });

    return hours;
  }, [filteredSales]);

  const categoryPerformance = useMemo(() => {
    if (!products || products.length === 0) return [];

    const categoryMap = new Map<
      string,
      { revenue: number; profit: number; products: number }
    >();

    products.forEach((product) => {
      const category = product.category || "Uncategorized";
      const current = categoryMap.get(category) || {
        revenue: 0,
        profit: 0,
        products: 0,
      };
      categoryMap.set(category, {
        revenue: current.revenue + product.price * product.stock,
        profit:
          current.profit + (product.price - product.costPrice) * product.stock,
        products: current.products + 1,
      });
    });

    return Array.from(categoryMap.entries()).map(([category, data]) => ({
      category,
      ...data,
    }));
  }, [products]);

  const weeklySalesData = useMemo(() => {
    if (!filteredSales || filteredSales.length === 0) {
      return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => ({
        day,
        sales: 0,
        revenue: 0,
        profit: 0,
      }));
    }

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const weeklyData = days.map((day) => ({
      day,
      sales: 0,
      revenue: 0,
      profit: 0,
    }));

    filteredSales.forEach((sale) => {
      const dayIndex = new Date(sale.createdAt).getDay();
      const adjustedIndex = dayIndex === 0 ? 6 : dayIndex - 1;
      const { calculatedTotalAmount, calculatedProfit } =
        calculateSaleTotals(sale);
      weeklyData[adjustedIndex].sales += 1;
      weeklyData[adjustedIndex].revenue += calculatedTotalAmount;
      weeklyData[adjustedIndex].profit += calculatedProfit;
    });

    return weeklyData;
  }, [filteredSales]);

  const inventoryValueByCategory = useMemo(() => {
    if (!products || products.length === 0) return [];

    const categoryMap = new Map<string, { value: number; items: number }>();

    products.forEach((product) => {
      const category = product.category || "Uncategorized";
      const current = categoryMap.get(category) || { value: 0, items: 0 };
      categoryMap.set(category, {
        value: current.value + product.costPrice * product.stock,
        items: current.items + 1,
      });
    });

    return Array.from(categoryMap.entries()).map(([category, data]) => ({
      category,
      ...data,
    }));
  }, [products]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  console.log("Rendering AdminDashboard, error:", error);

  if (error && error.includes("Access denied")) {
    return (
      <div className="admin-dashboard-wrapper">
        <div className="error-message">
          <h2>⚠️ Access Denied</h2>
          <p>{error}</p>
          <button className="btn-primary" onClick={navigateBasedOnRole}>
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isDevelopment =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "";

  return (
    <ErrorBoundary>
      <div className="admin-dashboard-wrapper">
        {isDevelopment && (
          <div
            style={{
              position: "fixed",
              top: 0,
              right: 0,
              background: "#f0f0f0",
              padding: "5px 10px",
              fontSize: "12px",
              zIndex: 9999,
              opacity: 0.8,
            }}
          >
            Products: {products.length} | Sales: {sales.length} | Users:{" "}
            {users.length}
          </div>
        )}

        {showUploadImage && (
          <div className="modal-overlay">
            <div className="modal">
              <div className="modal-header">
                <h3>📷 Upload Product Image</h3>
                <button
                  className="modal-close"
                  onClick={() => {
                    setShowUploadImage(false);
                    setSelectedProductForImage(null);
                    setImageFile(null);
                    setUploadMessage("");
                  }}
                >
                  ×
                </button>
              </div>
              <div className="modal-body">
                <div className="form-group">
                  <label>Select Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    style={{
                      padding: "10px",
                      border: "1px solid #ddd",
                      borderRadius: "5px",
                      width: "100%",
                    }}
                  />
                </div>

                {imageFile && (
                  <div className="image-preview" style={{ margin: "15px 0" }}>
                    <img
                      src={URL.createObjectURL(imageFile)}
                      alt="Preview"
                      style={{
                        maxWidth: "200px",
                        maxHeight: "200px",
                        border: "1px solid #ddd",
                        borderRadius: "5px",
                      }}
                    />
                  </div>
                )}

                {uploadMessage && (
                  <div
                    className={`message ${uploadMessage.includes("successfully") ? "success" : "error"}`}
                    style={{
                      padding: "10px",
                      margin: "10px 0",
                      borderRadius: "5px",
                      backgroundColor: uploadMessage.includes("successfully")
                        ? "#d4edda"
                        : "#f8d7da",
                      color: uploadMessage.includes("successfully")
                        ? "#155724"
                        : "#721c24",
                      border: `1px solid ${uploadMessage.includes("successfully") ? "#c3e6cb" : "#f5c6cb"}`,
                    }}
                  >
                    {uploadMessage}
                  </div>
                )}

                <div className="form-actions">
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={() => {
                      setShowUploadImage(false);
                      setSelectedProductForImage(null);
                      setImageFile(null);
                      setUploadMessage("");
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-submit"
                    onClick={handleImageUpload}
                    disabled={uploadLoading || !imageFile}
                  >
                    {uploadLoading ? "Uploading..." : "Upload Image"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {showCategoryReport && (
          <div className="modal-overlay">
            <div
              className="modal"
              style={{ maxWidth: "900px", maxHeight: "80vh" }}
            >
              <div className="modal-header">
                <h3>📊 Daily Sales by Category Report</h3>
                <button
                  className="modal-close"
                  onClick={() => {
                    setShowCategoryReport(false);
                    setCategoryReportData([]);
                    setSelectedReportDate("");
                  }}
                >
                  ×
                </button>
              </div>

              <div
                className="modal-body"
                style={{ padding: "20px", overflow: "auto" }}
              >
                <div className="date-selector" style={{ marginBottom: "20px" }}>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "10px",
                      fontWeight: "bold",
                    }}
                  >
                    Select Date:
                  </label>
                  <div
                    style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}
                  >
                    {categoryReportData.map((dayData, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedReportDate(dayData.date)}
                        style={{
                          padding: "8px 15px",
                          background:
                            selectedReportDate === dayData.date
                              ? "#007bff"
                              : "#f0f0f0",
                          color:
                            selectedReportDate === dayData.date
                              ? "white"
                              : "#333",
                          border: "none",
                          borderRadius: "5px",
                          cursor: "pointer",
                          fontWeight:
                            selectedReportDate === dayData.date
                              ? "bold"
                              : "normal",
                        }}
                      >
                        {dayData.dateDisplay}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedReportDate &&
                  (() => {
                    const selectedDay = categoryReportData.find(
                      (d) => d.date === selectedReportDate,
                    );
                    if (!selectedDay) {
                      return <div>No data found for selected date</div>;
                    }

                    return (
                      <div className="report-content">
                        <div
                          style={{
                            background:
                              "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                            color: "white",
                            padding: "20px",
                            borderRadius: "10px",
                            marginBottom: "20px",
                          }}
                        >
                          <h4
                            style={{ margin: "0 0 10px 0", fontSize: "18px" }}
                          >
                            {selectedDay.dateDisplay}
                          </h4>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <div>
                              <div style={{ fontSize: "12px", opacity: 0.9 }}>
                                Total Sales
                              </div>
                              <div
                                style={{ fontSize: "24px", fontWeight: "bold" }}
                              >
                                {formatCurrency(selectedDay.totalAmount)}
                              </div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                              <div style={{ fontSize: "12px", opacity: 0.9 }}>
                                Transactions
                              </div>
                              <div
                                style={{ fontSize: "24px", fontWeight: "bold" }}
                              >
                                {selectedDay.salesCount}
                              </div>
                            </div>
                          </div>
                        </div>

                        <h4 style={{ marginBottom: "15px" }}>
                          📋 Category Breakdown
                        </h4>

                        {selectedDay.categories.length === 0 ? (
                          <div
                            style={{
                              padding: "20px",
                              textAlign: "center",
                              background: "#f8f9fa",
                              borderRadius: "8px",
                              color: "#666",
                            }}
                          >
                            No sales data for this date.
                          </div>
                        ) : (
                          selectedDay.categories.map((category, catIndex) => (
                            <div
                              key={catIndex}
                              style={{
                                background: "#f8f9fa",
                                padding: "15px",
                                borderRadius: "8px",
                                marginBottom: "15px",
                                border: "1px solid #e0e0e0",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  marginBottom: "10px",
                                  paddingBottom: "10px",
                                  borderBottom: "2px solid #007bff",
                                }}
                              >
                                <div
                                  style={{
                                    fontWeight: "bold",
                                    fontSize: "18px",
                                    color: "#333",
                                  }}
                                >
                                  {category.category}
                                </div>
                                <div
                                  style={{
                                    display: "flex",
                                    gap: "20px",
                                    alignItems: "center",
                                  }}
                                >
                                  <div
                                    style={{
                                      textAlign: "right",
                                    }}
                                  >
                                    <div
                                      style={{
                                        fontSize: "12px",
                                        color: "#666",
                                      }}
                                    >
                                      Total Category Sales
                                    </div>
                                    <div
                                      style={{
                                        fontSize: "18px",
                                        fontWeight: "bold",
                                        color: "#28a745",
                                      }}
                                    >
                                      {formatCurrency(category.total)}
                                    </div>
                                  </div>
                                  <div
                                    style={{
                                      textAlign: "right",
                                    }}
                                  >
                                    <div
                                      style={{
                                        fontSize: "12px",
                                        color: "#666",
                                      }}
                                    >
                                      Quantity Sold
                                    </div>
                                    <div
                                      style={{
                                        fontSize: "18px",
                                        fontWeight: "bold",
                                        color: "#007bff",
                                      }}
                                    >
                                      {category.quantity}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div
                                style={{
                                  marginTop: "10px",
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: "14px",
                                    fontWeight: "bold",
                                    marginBottom: "8px",
                                    color: "#555",
                                  }}
                                >
                                  Products Sold in this Category:
                                </div>

                                {category.products.length === 0 ? (
                                  <div
                                    style={{
                                      padding: "10px",
                                      textAlign: "center",
                                      background: "#fff",
                                      borderRadius: "6px",
                                      color: "#666",
                                      border: "1px dashed #ddd",
                                    }}
                                  >
                                    No products found for this category.
                                  </div>
                                ) : (
                                  <div
                                    style={{
                                      display: "grid",
                                      gridTemplateColumns:
                                        "repeat(auto-fill, minmax(250px, 1fr))",
                                      gap: "10px",
                                    }}
                                  >
                                    {category.products.map((product, idx) => (
                                      <div
                                        key={idx}
                                        style={{
                                          background: "#fff",
                                          border: "1px solid #ddd",
                                          padding: "12px",
                                          borderRadius: "6px",
                                          fontSize: "14px",
                                        }}
                                      >
                                        <div
                                          style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            alignItems: "flex-start",
                                            marginBottom: "8px",
                                          }}
                                        >
                                          <div
                                            style={{
                                              fontWeight: "bold",
                                              color: "#333",
                                              fontSize: "15px",
                                            }}
                                          >
                                            {product.name}
                                          </div>
                                          <div
                                            style={{
                                              background: "#007bff",
                                              color: "white",
                                              padding: "2px 8px",
                                              borderRadius: "10px",
                                              fontSize: "12px",
                                              fontWeight: "bold",
                                            }}
                                          >
                                            Qty: {product.quantity}
                                          </div>
                                        </div>

                                        <div
                                          style={{
                                            display: "flex",
                                            justifyContent: "space-between",
                                            marginTop: "5px",
                                          }}
                                        >
                                          <div>
                                            <div
                                              style={{
                                                fontSize: "12px",
                                                color: "#666",
                                              }}
                                            >
                                              Price Each
                                            </div>
                                            <div
                                              style={{
                                                fontSize: "14px",
                                                fontWeight: "bold",
                                              }}
                                            >
                                              {formatCurrency(product.price)}
                                            </div>
                                          </div>
                                          <div style={{ textAlign: "right" }}>
                                            <div
                                              style={{
                                                fontSize: "12px",
                                                color: "#666",
                                              }}
                                            >
                                              Total
                                            </div>
                                            <div
                                              style={{
                                                fontSize: "14px",
                                                fontWeight: "bold",
                                                color: "#28a745",
                                              }}
                                            >
                                              {formatCurrency(product.total)}
                                            </div>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div
                                style={{
                                  marginTop: "15px",
                                  paddingTop: "10px",
                                  borderTop: "1px dashed #ddd",
                                  fontSize: "13px",
                                  color: "#666",
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                }}
                              >
                                <div>
                                  <span style={{ fontWeight: "bold" }}>
                                    Products Count:
                                  </span>{" "}
                                  {category.products.length}
                                </div>
                                <div>
                                  <span style={{ fontWeight: "bold" }}>
                                    Average Price:
                                  </span>{" "}
                                  {category.quantity > 0
                                    ? formatCurrency(
                                        category.total / category.quantity,
                                      )
                                    : formatCurrency(0)}
                                </div>
                                <div>
                                  <span style={{ fontWeight: "bold" }}>
                                    Contribution:
                                  </span>{" "}
                                  {selectedDay.totalAmount > 0
                                    ? (
                                        (category.total /
                                          selectedDay.totalAmount) *
                                        100
                                      ).toFixed(1)
                                    : "0"}
                                  %
                                </div>
                              </div>
                            </div>
                          ))
                        )}

                        {selectedDay.categories.length > 0 && (
                          <div
                            style={{
                              marginTop: "20px",
                              padding: "15px",
                              background: "#e9f7ef",
                              borderRadius: "8px",
                              border: "1px solid #c3e6cb",
                            }}
                          >
                            <h5
                              style={{ margin: "0 0 10px 0", color: "#155724" }}
                            >
                              📊 Daily Summary
                            </h5>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns:
                                  "repeat(auto-fit, minmax(200px, 1fr))",
                                gap: "15px",
                              }}
                            >
                              <div>
                                <div
                                  style={{
                                    fontSize: "12px",
                                    color: "#666",
                                  }}
                                >
                                  Total Categories
                                </div>
                                <div
                                  style={{
                                    fontSize: "18px",
                                    fontWeight: "bold",
                                    color: "#333",
                                  }}
                                >
                                  {selectedDay.categories.length}
                                </div>
                              </div>
                              <div>
                                <div
                                  style={{
                                    fontSize: "12px",
                                    color: "#666",
                                  }}
                                >
                                  Total Products Sold
                                </div>
                                <div
                                  style={{
                                    fontSize: "18px",
                                    fontWeight: "bold",
                                    color: "#333",
                                  }}
                                >
                                  {selectedDay.categories.reduce(
                                    (sum, cat) => sum + cat.quantity,
                                    0,
                                  )}
                                </div>
                              </div>
                              <div>
                                <div
                                  style={{
                                    fontSize: "12px",
                                    color: "#666",
                                  }}
                                >
                                  Unique Products
                                </div>
                                <div
                                  style={{
                                    fontSize: "18px",
                                    fontWeight: "bold",
                                    color: "#333",
                                  }}
                                >
                                  {selectedDay.categories.reduce(
                                    (sum, cat) => sum + cat.products.length,
                                    0,
                                  )}
                                </div>
                              </div>
                              <div>
                                <div
                                  style={{
                                    fontSize: "12px",
                                    color: "#666",
                                  }}
                                >
                                  Total Revenue
                                </div>
                                <div
                                  style={{
                                    fontSize: "18px",
                                    fontWeight: "bold",
                                    color: "#28a745",
                                  }}
                                >
                                  {formatCurrency(selectedDay.totalAmount)}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
              </div>

              <div
                className="modal-footer"
                style={{
                  padding: "15px 20px",
                  borderTop: "1px solid #eee",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <button
                  className="btn-cancel"
                  onClick={() => {
                    setShowCategoryReport(false);
                    setCategoryReportData([]);
                    setSelectedReportDate("");
                  }}
                >
                  Close
                </button>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    className="btn-primary"
                    onClick={generateDailySalesCSV}
                    style={{ background: "#28a745" }}
                  >
                    📥 Download CSV
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() => {
                      window.print();
                    }}
                  >
                    🖨️ Print Report
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="admin-header">
          <div className="header-left">
            <h1 className="admin-title">🏢 SuperAdmin Dashboard</h1>
            <p className="admin-subtitle">Complete control and management</p>
          </div>
          <div className="header-right">
            <button
              className="btn-primary"
              onClick={() =>
                navigate("/make-sale", { state: { fromAdmin: true } })
              }
            >
              💰 Make Sale
            </button>
            <button
              className="btn-secondary"
              onClick={() => navigate("/dashboard")}
            >
              📊 Salesperson Dashboard
            </button>
            <button
              className="btn-logout"
              onClick={handleLogout}
              title="Logout"
            >
              🚪 Logout
            </button>
            <button
              className="btn-refresh"
              onClick={fetchAdminData}
              title="Refresh Data"
            >
              🔄 Refresh
            </button>
          </div>
        </div>

        <div className="admin-tabs">
          <button
            className={`tab-btn ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => handleTabChange("overview")}
          >
            📈 Overview
          </button>
          <button
            className="tab-btn sales-tab"
            onClick={() => navigate("/sales-transactions")}
          >
            🧾 Sales ({filteredSales.length})
          </button>
          <button
            className={`tab-btn ${activeTab === "products" ? "active" : ""}`}
            onClick={() => handleTabChange("products")}
          >
            📦 Products ({products.length})
          </button>
          <button
            className={`tab-btn ${activeTab === "users" ? "active" : ""}`}
            onClick={() => handleTabChange("users")}
          >
            👥 Users ({users.length})
          </button>
          <button
            className={`tab-btn ${activeTab === "performance" ? "active" : ""}`}
            onClick={() => handleTabChange("performance")}
          >
            📊 Performance
          </button>
          <button
            className={`tab-btn ${activeTab === "inventory" ? "active" : ""}`}
            onClick={() => handleTabChange("inventory")}
          >
            🏪 Inventory
          </button>
          <button
            className={`tab-btn ${
              activeTab === "product-report" ? "active" : ""
            }`}
            onClick={() => handleTabChange("product-report")}
          >
            📋 Product Report
          </button>
          <button
            className={`tab-btn ${activeTab === "reports" ? "active" : ""}`}
            onClick={() => handleTabChange("reports")}
          >
            📄 Reports
          </button>
          <button
            className={`tab-btn ${activeTab === "analytics" ? "active" : ""}`}
            onClick={() => handleTabChange("analytics")}
          >
            📈 Analytics
          </button>
        </div>

        {activeTab === "overview" && (
          <div className="overview-tab">
            <div className="stats-grid">
              <div className="stat-card revenue">
                <div className="stat-icon">💰</div>
                <div className="stat-content">
                  <h3>Total Revenue</h3>
                  <p className="stat-value">
                    {formatCurrency(stats.totalRevenue || 0)}
                  </p>
                  <p className="stat-subtitle">All time</p>
                </div>
              </div>

              <div className="stat-card profit">
                <div className="stat-icon">📈</div>
                <div className="stat-content">
                  <h3>Total Profit</h3>
                  <p className="stat-value">
                    {formatCurrency(stats.totalProfit || 0)}
                  </p>
                  <p className="stat-subtitle">All time</p>
                </div>
              </div>

              <div className="stat-card today-profit">
                <div className="stat-icon">🎯</div>
                <div className="stat-content">
                  <h3>Today's Profit</h3>
                  <p className="stat-value">
                    {formatCurrency(stats.todayProfit || 0)}
                  </p>
                  <p className="stat-subtitle">
                    From {stats.totalSalesToday || 0} sales
                  </p>
                </div>
              </div>

              <div className="stat-card monthly-revenue">
                <div className="stat-icon">📅</div>
                <div className="stat-content">
                  <h3>Monthly Revenue</h3>
                  <p className="stat-value">
                    {formatCurrency(stats.monthlyRevenue || 0)}
                  </p>
                  <p className="stat-subtitle">This month</p>
                </div>
              </div>

              <div className="stat-card products">
                <div className="stat-icon">📦</div>
                <div className="stat-content">
                  <h3>Total Products</h3>
                  <p className="stat-value">{formatNumber(products.length)}</p>
                  <p className="stat-subtitle">
                    {getLowStockProducts().length} low stock
                  </p>
                </div>
              </div>

              <div className="stat-card total-sales">
                <div className="stat-icon">🧾</div>
                <div className="stat-content">
                  <h3>Total Sales</h3>
                  <p className="stat-value">
                    {formatNumber(filteredSales.length)}
                  </p>
                  <p className="stat-subtitle">Transactions</p>
                </div>
              </div>
            </div>

            <div className="charts-section enhanced">
              <div className="chart-row">
                <div className="chart-card large">
                  <h3>Daily Profit & Revenue Trend (Last 7 Days)</h3>
                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={dailyProfits}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                        <XAxis dataKey="date" stroke="#888" />
                        <YAxis stroke="#888" />
                        <Tooltip
                          formatter={(value) => formatCurrency(Number(value))}
                          contentStyle={{
                            backgroundColor: "#1a1a1a",
                            border: "1px solid #444",
                          }}
                        />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stackId="1"
                          stroke={CHART_COLORS.revenue}
                          fill={CHART_COLORS.revenue}
                          fillOpacity={0.6}
                          name="Revenue"
                        />
                        <Area
                          type="monotone"
                          dataKey="profit"
                          stackId="2"
                          stroke={CHART_COLORS.profit}
                          fill={CHART_COLORS.profit}
                          fillOpacity={0.6}
                          name="Profit"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="chart-row">
                <div className="chart-card">
                  <h3>Sales by Hour of Day</h3>
                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={salesByHour}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                        <XAxis dataKey="label" stroke="#888" />
                        <YAxis stroke="#888" />
                        <Tooltip
                          formatter={(value) => formatCurrency(Number(value))}
                          contentStyle={{
                            backgroundColor: "#1a1a1a",
                            border: "1px solid #444",
                          }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="revenue"
                          stroke="#ff7300"
                          strokeWidth={2}
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                          name="Revenue"
                        />
                        <Line
                          type="monotone"
                          dataKey="sales"
                          stroke="#387908"
                          strokeWidth={2}
                          dot={{ r: 4 }}
                          activeDot={{ r: 6 }}
                          name="Sales Count"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="chart-card">
                  <h3>Weekly Sales Pattern</h3>
                  <div className="chart-container">
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={weeklySalesData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                        <XAxis dataKey="day" stroke="#888" />
                        <YAxis stroke="#888" />
                        <Tooltip
                          formatter={(value) => formatCurrency(Number(value))}
                          contentStyle={{
                            backgroundColor: "#1a1a1a",
                            border: "1px solid #444",
                          }}
                        />
                        <Legend />
                        <Bar
                          dataKey="revenue"
                          fill="#8884d8"
                          name="Revenue"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="profit"
                          fill="#82ca9d"
                          name="Profit"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Sales Section */}
            <div className="recent-sales-section">
              <div className="section-header">
                <h3>📋 Recent Sales</h3>
                <button
                  className="btn-view-all"
                  onClick={() => navigate("/sales-transactions")}
                >
                  View All Transactions →
                </button>
              </div>
              <div className="recent-sales-table">
                {filteredSales.length > 0 ? (
                  <table>
                    <thead>
                      <tr>
                        <th>Sale ID</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Profit</th>
                        <th>Payment</th>
                        <th>Sold By</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {getRecentSales().map((sale, index) => {
                        // Calculate totals using helper function
                        const { calculatedTotalAmount, calculatedProfit } =
                          calculateSaleTotals(sale);

                        // Debug log for first few sales
                        if (index < 3) {
                          console.log(`Recent Sale ${index}:`, {
                            id: sale._id,
                            originalTotal: sale.totalAmount,
                            calculatedTotal: calculatedTotalAmount,
                            originalProfit: sale.profit,
                            calculatedProfit: calculatedProfit,
                            products: sale.products?.length,
                            productTotals: sale.products?.map((p) => ({
                              name: p.name,
                              price: p.price,
                              quantity: p.quantity,
                              total: p.total,
                              costPrice: p.costPrice,
                            })),
                          });
                        }

                        return (
                          <tr key={sale._id}>
                            <td className="sale-id">
                              #{sale.saleId || sale._id.slice(-6)}
                            </td>
                            <td>{formatDate(sale.createdAt)}</td>
                            <td>{sale.customer?.name || "Walk-in Customer"}</td>
                            <td className="profit">
                              {formatCurrency(calculatedProfit)}
                            </td>
                            <td>{sale.paymentMethod || "Cash"}</td>
                            <td>{sale.soldBy?.name || "Unknown"}</td>
                            <td>
                              <button
                                className="btn-view-details"
                                onClick={() => handleViewSaleDetails(sale)}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <p>No sales data available</p>
                )}
              </div>
            </div>

            <div className="quick-stats">
              <div className="stat-item">
                <div className="stat-label">Average Sale Value</div>
                <div className="stat-value">
                  {formatCurrency(stats.averageSaleValue || 0)}
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">Total Customers</div>
                <div className="stat-value">
                  {formatNumber(stats.totalCustomers || 0)}
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">Active Users</div>
                <div className="stat-value">
                  {formatNumber(users.filter((u) => u.isActive).length)}
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">Low Stock Products</div>
                <div className="stat-value warning">
                  {formatNumber(getLowStockProducts().length)}
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">Out of Stock</div>
                <div className="stat-value danger">
                  {formatNumber(getOutOfStockProducts().length)}
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">Expired Products</div>
                <div className="stat-value danger">
                  {formatNumber(getExpiredProducts().length)}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "products" && (
          <div className="products-tab">
            <div className="section-header">
              <h2>📦 Product Management ({products.length} products)</h2>
              <div className="section-actions">
                <button
                  onClick={debugProductImages}
                  style={{
                    background: "#6c757d",
                    color: "white",
                    border: "none",
                    padding: "8px 12px",
                    borderRadius: "4px",
                    marginRight: "10px",
                    cursor: "pointer",
                  }}
                >
                  🔍 Debug Images
                </button>
                <button
                  className="btn-add-product"
                  onClick={() => {
                    setEditingProduct(null);
                    setNewProduct({
                      name: "",
                      category: "",
                      price: 0,
                      costPrice: 0,
                      stock: 0,
                      minStock: 10,
                      sku: "",
                      barcode: "",
                      expiryDate: "",
                      supplier: "",
                      description: "",
                      unit: "piece",
                      imageUrl: "",
                    });
                    setShowAddProduct(true);
                  }}
                >
                  ➕ Add New Product
                </button>
                <button
                  className="btn-export"
                  onClick={() => handleExportData("products")}
                >
                  📥 Export Products
                </button>
              </div>
            </div>

            {showAddProduct && (
              <div className="modal-overlay">
                <div className="modal">
                  <div className="modal-header">
                    <h3>
                      {editingProduct ? "Edit Product" : "Add New Product"}
                    </h3>
                    <button
                      className="modal-close"
                      onClick={() => {
                        setShowAddProduct(false);
                        setEditingProduct(null);
                        setNewProduct({
                          name: "",
                          category: "",
                          price: 0,
                          costPrice: 0,
                          stock: 0,
                          minStock: 10,
                          sku: "",
                          barcode: "",
                          expiryDate: "",
                          supplier: "",
                          description: "",
                          unit: "piece",
                          imageUrl: "",
                        });
                      }}
                    >
                      ×
                    </button>
                  </div>
                  <form onSubmit={handleAddProduct} className="product-form">
                    <div className="form-row">
                      <div className="form-group">
                        <label>Product Name *</label>
                        <input
                          type="text"
                          value={newProduct.name}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              name: e.target.value,
                            })
                          }
                          required
                          placeholder="Enter product name"
                        />
                      </div>
                      <div className="form-group">
                        <label>Category *</label>
                        <input
                          type="text"
                          value={newProduct.category}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              category: e.target.value,
                            })
                          }
                          required
                          placeholder="Enter category"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Price (FCFA) *</label>
                        <input
                          type="number"
                          value={newProduct.price}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              price: Number(e.target.value),
                            })
                          }
                          required
                          min="0"
                          step="0.01"
                          placeholder="0"
                        />
                      </div>
                      <div className="form-group">
                        <label>Cost Price (FCFA)</label>
                        <input
                          type="number"
                          value={newProduct.costPrice}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              costPrice: Number(e.target.value),
                            })
                          }
                          min="0"
                          step="0.01"
                          placeholder="0"
                        />
                      </div>
                    </div>
                    {/* Add Image Upload Section Here: */}
                    <div className="form-group">
                      <label>Product Image</label>
                      {editingProduct && editingProduct.imageUrl && (
                        <div
                          className="current-image-preview"
                          style={{ marginBottom: "15px" }}
                        >
                          <p
                            style={{
                              fontSize: "14px",
                              marginBottom: "5px",
                              color: "#666",
                            }}
                          >
                            Current Image:
                          </p>
                          <img
                            src={editingProduct.imageUrl}
                            alt={editingProduct.name}
                            style={{
                              width: "100px",
                              height: "100px",
                              objectFit: "cover",
                              borderRadius: "5px",
                              border: "1px solid #ddd",
                            }}
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.style.display = "none";
                              const parent = target.parentElement;
                              if (parent) {
                                const placeholder =
                                  document.createElement("span");
                                placeholder.style.color = "#666";
                                placeholder.style.fontSize = "12px";
                                placeholder.style.fontStyle = "italic";
                                placeholder.textContent = "No Image Available";
                                parent.appendChild(placeholder);
                              }
                            }}
                          />
                          <button
                            type="button"
                            style={{
                              display: "block",
                              marginTop: "10px",
                              padding: "5px 10px",
                              background: "#007bff",
                              color: "white",
                              border: "none",
                              borderRadius: "3px",
                              cursor: "pointer",
                              fontSize: "12px",
                            }}
                            onClick={() => {
                              setSelectedProductForImage(editingProduct._id);
                              setShowAddProduct(false); // Close product form
                              setTimeout(() => setShowUploadImage(true), 100); // Open image upload modal
                            }}
                          >
                            📷 Change Image
                          </button>
                        </div>
                      )}

                      {/* For new product or as alternative upload */}
                      {(!editingProduct || !editingProduct.imageUrl) && (
                        <div className="image-upload-section">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                const file = e.target.files[0];
                                setImageFile(file);
                                // Create preview
                                const reader = new FileReader();
                                reader.onload = (event) => {
                                  if (event.target?.result) {
                                    // Update form preview
                                    setNewProduct({
                                      ...newProduct,
                                      imageUrl: event.target.result as string,
                                    });
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                            style={{
                              padding: "8px",
                              border: "1px solid #ddd",
                              borderRadius: "4px",
                              width: "100%",
                            }}
                          />
                          {newProduct.imageUrl && (
                            <div style={{ marginTop: "10px" }}>
                              <p
                                style={{
                                  fontSize: "14px",
                                  marginBottom: "5px",
                                  color: "#666",
                                }}
                              >
                                Preview:
                              </p>
                              <img
                                src={newProduct.imageUrl}
                                alt="Preview"
                                style={{
                                  width: "100px",
                                  height: "100px",
                                  objectFit: "cover",
                                  borderRadius: "5px",
                                  border: "1px solid #ddd",
                                }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Stock *</label>
                        <input
                          type="number"
                          value={newProduct.stock}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              stock: Number(e.target.value),
                            })
                          }
                          required
                          min="0"
                          placeholder="0"
                        />
                      </div>
                      <div className="form-group">
                        <label>Minimum Stock</label>
                        <input
                          type="number"
                          value={newProduct.minStock}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              minStock: Number(e.target.value),
                            })
                          }
                          min="0"
                          placeholder="10"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>SKU</label>
                        <input
                          type="text"
                          value={newProduct.sku}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              sku: e.target.value,
                            })
                          }
                          placeholder="Stock Keeping Unit"
                        />
                      </div>
                      <div className="form-group">
                        <label>Barcode</label>
                        <input
                          type="text"
                          value={newProduct.barcode}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              barcode: e.target.value,
                            })
                          }
                          placeholder="Product barcode"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Supplier</label>
                        <input
                          type="text"
                          value={newProduct.supplier}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              supplier: e.target.value,
                            })
                          }
                          placeholder="Supplier name"
                        />
                      </div>
                      <div className="form-group">
                        <label>Expiry Date</label>
                        <input
                          type="date"
                          value={newProduct.expiryDate}
                          onChange={(e) =>
                            setNewProduct({
                              ...newProduct,
                              expiryDate: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label>Description</label>
                      <textarea
                        value={newProduct.description}
                        onChange={(e) =>
                          setNewProduct({
                            ...newProduct,
                            description: e.target.value,
                          })
                        }
                        placeholder="Product description"
                        rows={3}
                      />
                    </div>

                    <div className="form-group">
                      <label>Unit</label>
                      <select
                        value={newProduct.unit}
                        onChange={(e) =>
                          setNewProduct({ ...newProduct, unit: e.target.value })
                        }
                      >
                        <option value="piece">Piece</option>
                        <option value="kg">Kilogram</option>
                        <option value="g">Gram</option>
                        <option value="L">Liter</option>
                        <option value="mL">Milliliter</option>
                        <option value="pack">Pack</option>
                        <option value="box">Box</option>
                      </select>
                    </div>

                    <div className="form-actions">
                      <button
                        type="button"
                        className="btn-cancel"
                        onClick={() => {
                          setShowAddProduct(false);
                          setEditingProduct(null);
                          setNewProduct({
                            name: "",
                            category: "",
                            price: 0,
                            costPrice: 0,
                            stock: 0,
                            minStock: 10,
                            sku: "",
                            barcode: "",
                            expiryDate: "",
                            supplier: "",
                            description: "",
                            unit: "piece",
                            imageUrl: "",
                          });
                        }}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn-submit">
                        {editingProduct ? "Update Product" : "Add Product"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            <div className="products-table-container">
              {products.length === 0 ? (
                <div className="no-data-message">
                  <p>
                    No products available. Click "Add New Product" to add
                    products.
                  </p>
                  <button className="btn-primary" onClick={fetchAdminData}>
                    Refresh Data
                  </button>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="products-table">
                    <thead>
                      <tr>
                        <th>Product Name</th>
                        <th>Category</th>
                        <th>Price (FCFA)</th>
                        <th>Cost (FCFA)</th>
                        <th>Stock</th>
                        <th>Status</th>
                        <th>Image</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product) => {
                        const isLowStock =
                          product.stock <= (product.minStock || 10);
                        const isOutOfStock = product.stock === 0;

                        let status = "Active";
                        let statusClass = "active";

                        if (isOutOfStock) {
                          status = "Out of Stock";
                          statusClass = "out-of-stock";
                        } else if (isLowStock) {
                          status = "Low Stock";
                          statusClass = "low-stock";
                        } else if (product.status === "expired") {
                          status = "Expired";
                          statusClass = "expired";
                        }

                        return (
                          <tr key={product._id}>
                            <td>
                              <div className="product-info">
                                <strong>{product.name}</strong>
                                {product.sku && (
                                  <div className="product-sku">
                                    SKU: {product.sku}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td>{product.category}</td>
                            <td className="price">
                              {formatCurrency(product.price)}
                            </td>
                            <td className="cost">
                              {formatCurrency(product.costPrice)}
                            </td>
                            <td>
                              <div className="stock-info">
                                <span
                                  className={`stock-count ${
                                    isLowStock ? "low" : ""
                                  }`}
                                >
                                  {formatNumber(product.stock)}
                                </span>
                              </div>
                            </td>
                            <td>
                              <span className={`status-badge ${statusClass}`}>
                                {status}
                              </span>
                            </td>
                            <td>
                              {product.imageUrl ? (
                                <img
                                  src={
                                    product.imageUrl.startsWith("http")
                                      ? product.imageUrl
                                      : `http://localhost:5000${product.imageUrl}`
                                  }
                                  alt={product.name}
                                  style={{
                                    width: "50px",
                                    height: "50px",
                                    objectFit: "cover",
                                    borderRadius: "5px",
                                    border: "1px solid #ddd",
                                  }}
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = "none";
                                    const parent = target.parentElement;
                                    if (parent) {
                                      const placeholder =
                                        document.createElement("span");
                                      placeholder.style.color = "#666";
                                      placeholder.style.fontSize = "12px";
                                      placeholder.style.fontStyle = "italic";
                                      placeholder.textContent = "No Image";
                                      parent.appendChild(placeholder);
                                    }
                                  }}
                                />
                              ) : (
                                <span
                                  style={{
                                    color: "#666",
                                    fontSize: "12px",
                                    fontStyle: "italic",
                                  }}
                                >
                                  No Image
                                </span>
                              )}
                            </td>
                            <td>
                              <div className="product-actions">
                                <button
                                  className="btn-edit"
                                  onClick={() => handleEditProduct(product)}
                                >
                                  ✏️ Edit
                                </button>
                                <button
                                  className="btn-delete"
                                  onClick={() =>
                                    handleDeleteProduct(product._id)
                                  }
                                >
                                  🗑️ Delete
                                </button>
                                <button
                                  className="btn-image"
                                  onClick={() => {
                                    setSelectedProductForImage(product._id);
                                    setShowUploadImage(true);
                                  }}
                                  style={{ background: "#6f42c1" }}
                                >
                                  📷 Upload Image
                                </button>
                                {isLowStock && (
                                  <button
                                    className="btn-restock"
                                    onClick={() => {
                                      const addStock = prompt(
                                        "Enter quantity to add:",
                                        "10",
                                      );
                                      if (
                                        addStock &&
                                        !isNaN(Number(addStock)) &&
                                        Number(addStock) > 0
                                      ) {
                                        handleRestockProduct(
                                          product._id,
                                          Number(addStock),
                                        );
                                      }
                                    }}
                                  >
                                    📦 Restock
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "users" && (
          <div className="users-tab">
            <div className="section-header">
              <h2>👥 User Management ({users.length} users)</h2>
              <div className="section-actions">
                <button
                  className="btn-add-user"
                  onClick={() => {
                    setEditingUser(null);
                    setNewUser({
                      name: "",
                      email: "",
                      password: "",
                      role: "salesperson",
                      isActive: true,
                    });
                    setShowAddUser(true);
                  }}
                >
                  ➕ Add New User
                </button>
                <button
                  className="btn-export"
                  onClick={() => handleExportData("users")}
                >
                  📥 Export Users
                </button>
              </div>
            </div>

            {showAddUser && (
              <div className="modal-overlay">
                <div className="modal">
                  <div className="modal-header">
                    <h3>{editingUser ? "Edit User" : "Add New User"}</h3>
                    <button
                      className="modal-close"
                      onClick={() => {
                        setShowAddUser(false);
                        setEditingUser(null);
                        setNewUser({
                          name: "",
                          email: "",
                          password: "",
                          role: "salesperson",
                          isActive: true,
                        });
                      }}
                    >
                      ×
                    </button>
                  </div>
                  <form onSubmit={handleAddUser} className="user-form">
                    <div className="form-group">
                      <label>Full Name *</label>
                      <input
                        type="text"
                        value={newUser.name}
                        onChange={(e) =>
                          setNewUser({ ...newUser, name: e.target.value })
                        }
                        required
                        placeholder="Enter full name"
                      />
                    </div>
                    <div className="form-group">
                      <label>Email *</label>
                      <input
                        type="email"
                        value={newUser.email}
                        onChange={(e) =>
                          setNewUser({ ...newUser, email: e.target.value })
                        }
                        required
                        placeholder="Enter email address"
                      />
                    </div>
                    <div className="form-group">
                      <label>
                        Password{" "}
                        {editingUser ? "(Leave blank to keep current)" : "*"}
                      </label>
                      <input
                        type="password"
                        value={newUser.password}
                        onChange={(e) =>
                          setNewUser({ ...newUser, password: e.target.value })
                        }
                        required={!editingUser}
                        minLength={6}
                        placeholder={
                          editingUser
                            ? "Enter new password (or leave blank)"
                            : "Enter password (min. 6 characters)"
                        }
                      />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Role *</label>
                        <select
                          value={newUser.role}
                          onChange={(e) =>
                            setNewUser({
                              ...newUser,
                              role: e.target.value as
                                | "admin"
                                | "superadmin"
                                | "salesperson",
                            })
                          }
                          required
                        >
                          <option value="salesperson">Salesperson</option>
                          <option value="admin">Admin</option>
                          <option value="superadmin">Super Admin</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Status</label>
                        <select
                          value={newUser.isActive ? "active" : "inactive"}
                          onChange={(e) =>
                            setNewUser({
                              ...newUser,
                              isActive: e.target.value === "active",
                            })
                          }
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </div>
                    </div>
                    <div className="form-actions">
                      <button
                        type="button"
                        className="btn-cancel"
                        onClick={() => {
                          setShowAddUser(false);
                          setEditingUser(null);
                          setNewUser({
                            name: "",
                            email: "",
                            password: "",
                            role: "salesperson",
                            isActive: true,
                          });
                        }}
                      >
                        Cancel
                      </button>
                      <button type="submit" className="btn-submit">
                        {editingUser ? "Update User" : "Create User"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            <div className="users-table-container">
              {users.length === 0 ? (
                <div className="no-data-message">
                  <p>No users available.</p>
                  <button className="btn-primary" onClick={fetchAdminData}>
                    Refresh Data
                  </button>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="users-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Created At</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((user) => (
                        <tr key={user._id}>
                          <td>
                            <div className="user-info">
                              <strong>{user.name}</strong>
                              {user.role === "superadmin" && (
                                <span className="superadmin-badge">
                                  Super Admin
                                </span>
                              )}
                            </div>
                          </td>
                          <td>{user.email}</td>
                          <td>
                            <span className={`role-badge ${user.role}`}>
                              {user.role}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`status-badge ${
                                user.isActive ? "active" : "inactive"
                              }`}
                            >
                              {user.isActive ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td>{formatDate(user.createdAt)}</td>
                          <td>
                            <div className="user-actions">
                              {user.role !== "superadmin" && (
                                <>
                                  <button
                                    className="btn-toggle-status"
                                    onClick={() =>
                                      handleToggleUserStatus(
                                        user._id,
                                        user.isActive,
                                      )
                                    }
                                  >
                                    {user.isActive ? "Deactivate" : "Activate"}
                                  </button>
                                  <button
                                    className="btn-edit"
                                    onClick={() => handleEditUser(user)}
                                  >
                                    ✏️ Edit
                                  </button>
                                  <button
                                    className="btn-delete"
                                    onClick={() => handleDeleteUser(user._id)}
                                  >
                                    🗑️ Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "performance" && (
          <div className="performance-tab">
            <div className="section-header">
              <h2>📊 Sales Performance</h2>
              <div className="time-filter">
                <button
                  className={`filter-btn ${
                    timeRange === "today" ? "active" : ""
                  }`}
                  onClick={() => filterSalesByTimeRange("today")}
                >
                  Today
                </button>
                <button
                  className={`filter-btn ${
                    timeRange === "week" ? "active" : ""
                  }`}
                  onClick={() => filterSalesByTimeRange("week")}
                >
                  Week
                </button>
                <button
                  className={`filter-btn ${
                    timeRange === "month" ? "active" : ""
                  }`}
                  onClick={() => filterSalesByTimeRange("month")}
                >
                  Month
                </button>
                <button
                  className={`filter-btn ${
                    timeRange === "year" ? "active" : ""
                  }`}
                  onClick={() => filterSalesByTimeRange("year")}
                >
                  Year
                </button>
                <button
                  className={`filter-btn ${
                    timeRange === "all" ? "active" : ""
                  }`}
                  onClick={() => filterSalesByTimeRange("all")}
                >
                  All Time
                </button>
              </div>
            </div>

            <div className="performance-grid enhanced">
              <div className="performance-card wide">
                <h3>Category Performance Analysis</h3>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={400}>
                    <RadarChart data={categoryPerformance.slice(0, 8)}>
                      <PolarGrid stroke="#444" />
                      <PolarAngleAxis dataKey="category" stroke="#888" />
                      <PolarRadiusAxis stroke="#888" />
                      <Radar
                        name="Revenue"
                        dataKey="revenue"
                        stroke={CHART_COLORS.revenue}
                        fill={CHART_COLORS.revenue}
                        fillOpacity={0.6}
                      />
                      <Radar
                        name="Profit"
                        dataKey="profit"
                        stroke={CHART_COLORS.profit}
                        fill={CHART_COLORS.profit}
                        fillOpacity={0.6}
                      />
                      <Legend />
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{
                          backgroundColor: "#1a1a1a",
                          border: "1px solid #444",
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <div className="performance-card">
                <h3>Profit vs Revenue Scatter</h3>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={300}>
                    <ScatterChart
                      margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
                    >
                      <CartesianGrid stroke="#444" />
                      <XAxis
                        type="number"
                        dataKey="revenue"
                        name="Revenue"
                        stroke="#888"
                      />
                      <YAxis
                        type="number"
                        dataKey="profit"
                        name="Profit"
                        stroke="#888"
                      />
                      <Tooltip
                        cursor={{ strokeDasharray: "3 3" }}
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{
                          backgroundColor: "#1a1a1a",
                          border: "1px solid #444",
                        }}
                      />
                      <Scatter
                        name="Products"
                        data={productPerformance.slice(0, 20)}
                        fill="#8884d8"
                      />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="performance-stats-grid">
              <div className="performance-stat-card">
                <h4>Revenue vs Profit</h4>
                <div className="stats-comparison">
                  <div className="stat-comparison-item">
                    <div className="stat-label">Current Revenue</div>
                    <div className="stat-value revenue">
                      {formatCurrency(stats.todayRevenue || 0)}
                    </div>
                  </div>
                  <div className="stat-comparison-item">
                    <div className="stat-label">Current Profit</div>
                    <div className="stat-value profit">
                      {formatCurrency(stats.todayProfit || 0)}
                    </div>
                  </div>
                  <div className="stat-comparison-item">
                    <div className="stat-label">Profit Margin</div>
                    <div className="stat-value margin">
                      {stats.profitMargin ? stats.profitMargin.toFixed(1) : "0"}
                      %
                    </div>
                  </div>
                </div>
              </div>

              <div className="performance-stat-card">
                <h4>Sales Summary</h4>
                <div className="sales-summary">
                  <div className="summary-item">
                    <div className="summary-label">Total Sales</div>
                    <div className="summary-value">
                      {formatNumber(filteredSales.length)}
                    </div>
                  </div>
                  <div className="summary-item">
                    <div className="summary-label">Average Sale</div>
                    <div className="summary-value">
                      {formatCurrency(stats.averageSaleValue || 0)}
                    </div>
                  </div>
                  <div className="summary-item">
                    <div className="summary-label">Best Day</div>
                    <div className="summary-value">
                      {dailyProfits.length > 0
                        ? formatCurrency(
                            Math.max(...dailyProfits.map((d) => d.profit)),
                          )
                        : formatCurrency(0)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="performance-stat-card">
                <h4>Payment Method Distribution</h4>
                <div className="payment-distribution">
                  {salesByPaymentMethod.slice(0, 4).map((method) => (
                    <div key={method.method} className="payment-item">
                      <div className="payment-method">{method.method}</div>
                      <div className="payment-percentage">
                        {method.percent ? method.percent.toFixed(1) : "0"}%
                      </div>
                      <div className="payment-amount">
                        {formatCurrency(method.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "inventory" && (
          <div
            className="inventory-tab"
            style={{
              padding: "20px",
              color: "#1a1a1a",
              backgroundColor: "white",
              minHeight: "100vh",
            }}
          >
            <div
              className="section-header"
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "30px",
              }}
            >
              <h2 style={{ fontSize: "24px", fontWeight: "bold", margin: 0 }}>
                🏪 Inventory Management ({products.length} products)
              </h2>
              <div
                className="section-actions"
                style={{ display: "flex", gap: "10px" }}
              >
                <button
                  className="btn-export"
                  onClick={() => handleExportData("products")}
                  style={{
                    background: "#007bff",
                    color: "white",
                    border: "none",
                    padding: "10px 15px",
                    borderRadius: "5px",
                    cursor: "pointer",
                    fontWeight: "bold",
                  }}
                >
                  📄 Export Inventory
                </button>
              </div>
            </div>

            {isDevelopment && (
              <div
                style={{
                  background: "#f8f9fa",
                  padding: "15px",
                  marginBottom: "20px",
                  borderRadius: "5px",
                  border: "1px solid #ddd",
                }}
              >
                <p style={{ margin: "0 0 10px 0", fontWeight: "bold" }}>
                  📊 Debug Info:
                </p>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: "10px",
                  }}
                >
                  <div>
                    <span style={{ color: "black" }}>Total Products:</span>
                    <span
                      style={{
                        marginLeft: "10px",
                        fontWeight: "bold",
                        color: "black",
                      }}
                    >
                      {products.length}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: "black" }}>Low Stock:</span>
                    <span
                      style={{
                        marginLeft: "10px",
                        fontWeight: "bold",
                        color: "#FFA500",
                      }}
                    >
                      {getLowStockProducts().length}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: "black" }}>Out of Stock:</span>
                    <span
                      style={{
                        marginLeft: "10px",
                        fontWeight: "bold",
                        color: "#FF4444",
                      }}
                    >
                      {getOutOfStockProducts().length}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: "black" }}>Expired:</span>
                    <span
                      style={{
                        marginLeft: "10px",
                        fontWeight: "bold",
                        color: "#FF0000",
                      }}
                    >
                      {getExpiredProducts().length}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div
              className="inventory-alerts enhanced"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                gap: "20px",
                marginBottom: "30px",
              }}
            >
              <div
                className="alert-card low-stock"
                style={{
                  background: "#fffaf0",
                  padding: "20px",
                  borderRadius: "10px",
                  borderLeft: "5px solid #FFA500",
                }}
              >
                <div
                  className="alert-icon"
                  style={{ fontSize: "30px", marginBottom: "10px" }}
                >
                  ⚠️
                </div>
                <div className="alert-content">
                  <h3 style={{ margin: "0 0 10px 0", fontSize: "18px" }}>
                    Low Stock Products
                  </h3>
                  <p
                    className="alert-count"
                    style={{
                      fontSize: "24px",
                      fontWeight: "bold",
                      color: "#FFA500",
                      margin: "0 0 5px 0",
                    }}
                  >
                    {getLowStockProducts().length} products
                  </p>
                  <p
                    className="alert-desc"
                    style={{ color: "#666", margin: 0 }}
                  >
                    Stock below minimum level
                  </p>
                </div>
              </div>

              <div
                className="alert-card out-of-stock"
                style={{
                  background: "#fff0f0",
                  padding: "20px",
                  borderRadius: "10px",
                  borderLeft: "5px solid #FF4444",
                }}
              >
                <div
                  className="alert-icon"
                  style={{ fontSize: "30px", marginBottom: "10px" }}
                >
                  🚫
                </div>
                <div className="alert-content">
                  <h3 style={{ margin: "0 0 10px 0", fontSize: "18px" }}>
                    Out of Stock
                  </h3>
                  <p
                    className="alert-count"
                    style={{
                      fontSize: "24px",
                      fontWeight: "bold",
                      color: "#FF4444",
                      margin: "0 0 5px 0",
                    }}
                  >
                    {getOutOfStockProducts().length} products
                  </p>
                  <p
                    className="alert-desc"
                    style={{ color: "#666", margin: 0 }}
                  >
                    Need immediate restocking
                  </p>
                </div>
              </div>

              <div
                className="alert-card expiring"
                style={{
                  background: "#fff8e1",
                  padding: "20px",
                  borderRadius: "10px",
                  borderLeft: "5px solid #FFCC00",
                }}
              >
                <div
                  className="alert-icon"
                  style={{ fontSize: "30px", marginBottom: "10px" }}
                >
                  ⏰
                </div>
                <div className="alert-content">
                  <h3 style={{ margin: "0 0 10px 0", fontSize: "18px" }}>
                    Expiring Soon
                  </h3>
                  <p
                    className="alert-count"
                    style={{
                      fontSize: "24px",
                      fontWeight: "bold",
                      color: "#FFCC00",
                      margin: "0 0 5px 0",
                    }}
                  >
                    {getExpiringProducts().length} products
                  </p>
                  <p
                    className="alert-desc"
                    style={{ color: "#666", margin: 0 }}
                  >
                    Expires within 30 days
                  </p>
                </div>
              </div>

              <div
                className="alert-card expired"
                style={{
                  background: "#ffebee",
                  padding: "20px",
                  borderRadius: "10px",
                  borderLeft: "5px solid #FF0000",
                }}
              >
                <div
                  className="alert-icon"
                  style={{ fontSize: "30px", marginBottom: "10px" }}
                >
                  ❌
                </div>
                <div className="alert-content">
                  <h3 style={{ margin: "0 0 10px 0", fontSize: "18px" }}>
                    Expired Products
                  </h3>
                  <p
                    className="alert-count"
                    style={{
                      fontSize: "24px",
                      fontWeight: "bold",
                      color: "#FF0000",
                      margin: "0 0 5px 0",
                    }}
                  >
                    {getExpiredProducts().length} products
                  </p>
                  <p
                    className="alert-desc"
                    style={{ color: "#666", margin: 0 }}
                  >
                    Need disposal
                  </p>
                </div>
              </div>
            </div>

            <div
              className="inventory-charts"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(500px, 1fr))",
                gap: "20px",
                marginBottom: "30px",
              }}
            >
              <div
                className="chart-card"
                style={{
                  background: "white",
                  padding: "20px",
                  borderRadius: "10px",
                  boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
                }}
              >
                <h3 style={{ margin: "0 0 20px 0", fontSize: "18px" }}>
                  Inventory Value by Category
                </h3>
                <div
                  className="chart-container"
                  style={{ height: "300px", width: "100%" }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={inventoryValueByCategory}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                      <XAxis
                        dataKey="category"
                        angle={-45}
                        textAnchor="end"
                        height={80}
                        stroke="#666"
                      />
                      <YAxis stroke="#666" />
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{
                          backgroundColor: "white",
                          border: "1px solid #ddd",
                          color: "#333",
                          boxShadow: "0 2px 5px rgba(0,0,0,0.2)",
                        }}
                        labelStyle={{ color: "#666" }}
                      />
                      <Legend />
                      <Bar
                        dataKey="value"
                        fill="#00C49F"
                        name="Inventory Value"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div
                className="chart-card"
                style={{
                  background: "white",
                  padding: "20px",
                  borderRadius: "10px",
                  boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
                }}
              >
                <h3 style={{ margin: "0 0 20px 0", fontSize: "18px" }}>
                  Stock Distribution
                </h3>
                <div
                  className="chart-container"
                  style={{ height: "300px", width: "100%" }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          {
                            name: "Low Stock",
                            value: getLowStockProducts().length,
                            color: "#FFA500",
                          },
                          {
                            name: "Out of Stock",
                            value: getOutOfStockProducts().length,
                            color: "#FF4444",
                          },
                          {
                            name: "Expired",
                            value: getExpiredProducts().length,
                            color: "#FF0000",
                          },
                          {
                            name: "Normal",
                            value:
                              products.length -
                              getLowStockProducts().length -
                              getOutOfStockProducts().length -
                              getExpiredProducts().length,
                            color: "#00C49F",
                          },
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={true}
                        label={(entry) =>
                          `${entry.name}: ${entry.value} (${(
                            (entry.value / products.length) *
                            100
                          ).toFixed(1)}%)`
                        }
                        outerRadius={100}
                        dataKey="value"
                      >
                        {[
                          { name: "Low Stock", color: "#FFA500" },
                          { name: "Out of Stock", color: "#FF4444" },
                          { name: "Expired", color: "#FF0000" },
                          { name: "Normal", color: "#00C49F" },
                        ].map((item, index) => (
                          <Cell key={`cell-${index}`} fill={item.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name) => [`${value} products`, name]}
                        contentStyle={{
                          backgroundColor: "white",
                          border: "1px solid #ddd",
                          color: "#333",
                          boxShadow: "0 2px 5px rgba(0,0,0,0.2)",
                        }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div
              className="inventory-value enhanced"
              style={{
                background: "white",
                padding: "20px",
                borderRadius: "10px",
                marginBottom: "30px",
                boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
              }}
            >
              <h3 style={{ margin: "0 0 20px 0", fontSize: "18px" }}>
                Inventory Value Summary
              </h3>
              <div
                className="value-stats"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "20px",
                  marginTop: "20px",
                }}
              >
                <div
                  className="value-item"
                  style={{
                    textAlign: "center",
                    padding: "15px",
                    background: "#f8f9fa",
                    color: "black",
                    borderRadius: "5px",
                    border: "1px solid #e0e0e0",
                  }}
                >
                  <div
                    className="value-label"
                    style={{
                      color: "#666",
                      fontSize: "14px",
                      marginBottom: "10px",
                    }}
                  >
                    Total Inventory Cost
                  </div>
                  <div
                    className="value-amount"
                    style={{
                      fontSize: "20px",
                      fontWeight: "bold",
                      color: "#333",
                    }}
                  >
                    {formatCurrency(
                      products.reduce(
                        (sum, p) => sum + (p.costPrice || 0) * (p.stock || 0),
                        0,
                      ),
                    )}
                  </div>
                </div>
                <div
                  className="value-item"
                  style={{
                    textAlign: "center",
                    padding: "15px",
                    background: "#f8f9fa",
                    color: "black",
                    borderRadius: "5px",
                    border: "1px solid #e0e0e0",
                  }}
                >
                  <div
                    className="value-label"
                    style={{
                      color: "#666",
                      fontSize: "14px",
                      marginBottom: "10px",
                    }}
                  >
                    Potential Revenue
                  </div>
                  <div
                    className="value-amount"
                    style={{
                      fontSize: "20px",
                      fontWeight: "bold",
                      color: "#333",
                    }}
                  >
                    {formatCurrency(
                      products.reduce(
                        (sum, p) => sum + (p.price || 0) * (p.stock || 0),
                        0,
                      ),
                    )}
                  </div>
                </div>
                <div
                  className="value-item"
                  style={{
                    textAlign: "center",
                    padding: "15px",
                    background: "#f8f9fa",
                    borderRadius: "5px",
                    border: "1px solid #e0e0e0",
                  }}
                >
                  <div
                    className="value-label"
                    style={{
                      color: "#666",
                      fontSize: "14px",
                      marginBottom: "10px",
                    }}
                  >
                    Potential Profit
                  </div>
                  <div
                    className="value-amount profit"
                    style={{
                      fontSize: "20px",
                      fontWeight: "bold",
                      color: "#28a745",
                    }}
                  >
                    {formatCurrency(
                      products.reduce(
                        (sum, p) =>
                          sum +
                          ((p.price || 0) - (p.costPrice || 0)) *
                            (p.stock || 0),
                        0,
                      ),
                    )}
                  </div>
                </div>
                <div
                  className="value-item"
                  style={{
                    textAlign: "center",
                    padding: "15px",
                    background: "#f8f9fa",
                    borderRadius: "5px",
                    border: "1px solid #e0e0e0",
                  }}
                >
                  <div
                    className="value-label"
                    style={{
                      color: "#666",
                      fontSize: "14px",
                      marginBottom: "10px",
                    }}
                  >
                    Turnover Rate
                  </div>
                  <div
                    className="value-amount"
                    style={{
                      fontSize: "20px",
                      fontWeight: "bold",
                      color: "#007bff",
                    }}
                  >
                    {(() => {
                      const totalSoldQuantity = filteredSales.reduce(
                        (total, sale) => {
                          if (!sale.products || !Array.isArray(sale.products)) {
                            return total;
                          }
                          const saleTotal = sale.products.reduce(
                            (sum, product) => sum + (product.quantity || 0),
                            0,
                          );
                          return total + saleTotal;
                        },
                        0,
                      );

                      const totalStock = products.reduce(
                        (sum, product) => sum + (product.stock || 0),
                        0,
                      );

                      if (totalStock === 0) return "0%";

                      const turnoverRate =
                        (totalSoldQuantity / totalStock) * 100;
                      return `${turnoverRate.toFixed(1)}%`;
                    })()}
                  </div>
                </div>
              </div>
            </div>

            {getLowStockProducts().length > 0 && (
              <div
                className="low-stock-list"
                style={{
                  background: "white",
                  padding: "20px",
                  borderRadius: "10px",
                  marginTop: "30px",
                  boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
                }}
              >
                <h3 style={{ margin: "0 0 20px 0", fontSize: "18px" }}>
                  📋 Low Stock Products ({getLowStockProducts().length})
                </h3>
                <div style={{ overflowX: "auto", marginTop: "15px" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ background: "#f8f9fa" }}>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            borderBottom: "2px solid #e0e0e0",
                            fontWeight: "bold",
                            color: "#333",
                          }}
                        >
                          Product
                        </th>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            borderBottom: "2px solid #e0e0e0",
                            fontWeight: "bold",
                            color: "#333",
                          }}
                        >
                          Category
                        </th>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            borderBottom: "2px solid #e0e0e0",
                            fontWeight: "bold",
                            color: "#333",
                          }}
                        >
                          Current Stock
                        </th>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            borderBottom: "2px solid #e0e0e0",
                            fontWeight: "bold",
                            color: "#333",
                          }}
                        >
                          Minimum Stock
                        </th>
                        <th
                          style={{
                            padding: "12px",
                            textAlign: "left",
                            borderBottom: "2px solid #e0e0e0",
                            fontWeight: "bold",
                            color: "#333",
                          }}
                        >
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {getLowStockProducts()
                        .slice(0, 10)
                        .map((product) => (
                          <tr
                            key={product._id}
                            style={{
                              borderBottom: "1px solid #e0e0e0",
                              background: "#fff",
                            }}
                          >
                            <td style={{ padding: "12px" }}>{product.name}</td>
                            <td style={{ padding: "12px" }}>
                              {product.category}
                            </td>
                            <td
                              style={{
                                padding: "12px",
                                color: "#FFA500",
                                fontWeight: "bold",
                              }}
                            >
                              {product.stock}
                            </td>
                            <td style={{ padding: "12px" }}>
                              {product.minStock || 10}
                            </td>
                            <td style={{ padding: "12px" }}>
                              <button
                                onClick={() =>
                                  handleRestockProduct(product._id, 50)
                                }
                                style={{
                                  background: "#FFA500",
                                  color: "#fff",
                                  border: "none",
                                  padding: "8px 15px",
                                  borderRadius: "4px",
                                  cursor: "pointer",
                                  fontWeight: "bold",
                                  transition: "background 0.3s",
                                }}
                                onMouseEnter={(e) =>
                                  (e.currentTarget.style.background = "#e69500")
                                }
                                onMouseLeave={(e) =>
                                  (e.currentTarget.style.background = "#FFA500")
                                }
                              >
                                Restock +50
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "product-report" && (
          <div className="products-tab">
            <div className="section-header">
              <h2>📋 Product Sales Report</h2>
              <div className="section-actions">
                <div className="filter-controls">
                  <input
                    type="date"
                    value={reportStartDate}
                    onChange={(e) => setReportStartDate(e.target.value)}
                    style={{
                      padding: "8px",
                      border: "1px solid #ddd",
                      borderRadius: "4px",
                      marginRight: "10px",
                    }}
                  />
                  <input
                    type="date"
                    value={reportEndDate}
                    onChange={(e) => setReportEndDate(e.target.value)}
                    style={{
                      padding: "8px",
                      border: "1px solid #ddd",
                      borderRadius: "4px",
                      marginRight: "10px",
                    }}
                  />
                  <button
                    className="btn-primary"
                    onClick={fetchProductSalesReport}
                    style={{ marginRight: "10px" }}
                  >
                    🔍 Filter
                  </button>
                  <button
                    className="btn-export"
                    onClick={() => exportProductSalesReport()}
                  >
                    📥 Export CSV
                  </button>
                </div>
              </div>
            </div>

            {reportStats && (
              <div className="stats-grid" style={{ marginBottom: "20px" }}>
                <div className="stat-card">
                  <div className="stat-icon">🧾</div>
                  <div className="stat-content">
                    <h3>Total Sales</h3>
                    <p className="stat-value">{reportStats.totalSales || 0}</p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">📦</div>
                  <div className="stat-content">
                    <h3>Products Sold</h3>
                    <p className="stat-value">
                      {reportStats.totalProductsSold || 0}
                    </p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">💰</div>
                  <div className="stat-content">
                    <h3>Total Revenue</h3>
                    <p className="stat-value">
                      {formatCurrency(reportStats.totalRevenue || 0)}
                    </p>
                  </div>
                </div>
                <div className="stat-card">
                  <div className="stat-icon">📈</div>
                  <div className="stat-content">
                    <h3>Total Profit</h3>
                    <p className="stat-value">
                      {formatCurrency(reportStats.totalProfit || 0)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="products-table-container">
              {productSalesReport.length === 0 ? (
                <div className="no-data-message">
                  <p>
                    No product sales data available. Apply filters or make sales
                    first.
                  </p>
                  <button
                    className="btn-primary"
                    onClick={fetchProductSalesReport}
                  >
                    Load Report
                  </button>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table className="products-table">
                    <thead>
                      <tr>
                        <th>Sale ID</th>
                        <th>Date & Time</th>
                        <th>Customer</th>
                        <th>Product</th>
                        <th>Category</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Total</th>
                        <th>Profit</th>
                        <th>Payment</th>
                        <th>Sold By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {productSalesReport.map((sale) => (
                        <React.Fragment key={`${sale._id}-${sale.saleId}`}>
                          {sale.products.map((product: any, index: number) => (
                            <tr
                              key={`${sale._id}-${product.productId || index}`}
                            >
                              <td>#{sale.saleId}</td>
                              <td>
                                {new Date(sale.saleDate).toLocaleDateString()}
                                <br />
                                <small style={{ color: "#666" }}>
                                  {new Date(sale.saleDate).toLocaleTimeString(
                                    [],
                                    {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    },
                                  )}
                                </small>
                              </td>
                              <td>{sale.customer}</td>
                              <td>
                                <strong>{product.productName}</strong>
                                {product.sku && product.sku !== "N/A" && (
                                  <div className="product-sku">
                                    SKU: {product.sku}
                                  </div>
                                )}
                              </td>
                              <td>{product.category}</td>
                              <td>
                                <span className="stock-count">
                                  {product.quantity}
                                </span>
                              </td>
                              <td className="price">
                                {formatCurrency(product.unitPrice)}
                              </td>
                              <td className="amount">
                                {formatCurrency(product.total)}
                              </td>
                              <td
                                className={
                                  product.profit >= 0 ? "profit" : "loss"
                                }
                              >
                                {formatCurrency(product.profit)}
                              </td>
                              <td>
                                <span
                                  className={`payment-badge ${product.paymentMethod.toLowerCase()}`}
                                >
                                  {product.paymentMethod}
                                </span>
                              </td>
                              <td>{sale.soldBy}</td>
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {reportPagination && reportPagination.totalPages > 1 && (
              <div
                className="pagination"
                style={{ marginTop: "20px", textAlign: "center" }}
              >
                <button
                  className="btn-secondary"
                  onClick={() => setReportPage((prev) => Math.max(1, prev - 1))}
                  disabled={reportPage <= 1}
                >
                  ← Previous
                </button>
                <span style={{ margin: "0 15px" }}>
                  Page {reportPage} of {reportPagination.totalPages}
                </span>
                <button
                  className="btn-secondary"
                  onClick={() =>
                    setReportPage((prev) =>
                      Math.min(reportPagination.totalPages, prev + 1),
                    )
                  }
                  disabled={reportPage >= reportPagination.totalPages}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === "reports" && (
          <div className="reports-tab">
            <div className="section-header">
              <h2>📄 Reports & Analytics</h2>
              <div className="report-actions">
                <button
                  className="btn-generate"
                  onClick={() => handleGenerateReport("comprehensive")}
                >
                  📊 Generate Full Report
                </button>
                <button
                  className="btn-export"
                  onClick={() => handleExportData("all")}
                >
                  📤 Export All Data
                </button>
              </div>
            </div>

            <div className="reports-grid enhanced">
              <div className="report-card">
                <div className="report-icon">💰</div>
                <h3>Financial Report</h3>
                <p>Revenue, profit, expenses, and financial ratios analysis</p>
                <div className="report-stats">
                  <span>
                    Revenue: {formatCurrency(stats.totalRevenue || 0)}
                  </span>
                  <span>Profit: {formatCurrency(stats.totalProfit || 0)}</span>
                </div>
                <button
                  className="btn-view-report"
                  onClick={() => handleGenerateReport("financial")}
                >
                  Generate Report →
                </button>
              </div>
              <div className="report-card">
                <div className="report-icon">📦</div>
                <h3>Inventory Report</h3>
                <p>
                  Stock levels, turnover rate, valuation, and aging analysis
                </p>
                <div className="report-stats">
                  <span>Products: {products.length}</span>
                  <span>Low Stock: {getLowStockProducts().length}</span>
                </div>
                <button
                  className="btn-view-report"
                  onClick={() => handleGenerateReport("inventory")}
                >
                  Generate Report →
                </button>
              </div>
              <div className="report-card">
                <div className="report-icon">📦</div>
                <h3>Product Sales Report</h3>
                <p>
                  Detailed list of all products sold with transaction details
                </p>
                <div className="report-stats">
                  <span>Total Sales: {sales.length}</span>
                  <span>
                    Today's Sales:{" "}
                    {
                      filteredSales.filter((sale) => {
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        const saleDate = new Date(sale.createdAt);
                        return saleDate >= today;
                      }).length
                    }
                  </span>
                </div>
                <button
                  className="btn-view-report"
                  onClick={showProductSalesReportModal}
                >
                  View Report →
                </button>
              </div>
              <div className="report-card">
                <div className="report-icon">👥</div>
                <h3>Customer Analytics</h3>
                <p>
                  Customer behavior, preferences, lifetime value, and retention
                </p>
                <div className="report-stats">
                  <span>Customers: {stats.totalCustomers || 0}</span>
                  <span>Repeat Rate: {calculateRepeatRate()}%</span>
                </div>
                <button
                  className="btn-view-report"
                  onClick={() => handleGenerateReport("customers")}
                >
                  Generate Report →
                </button>
              </div>
              <div className="report-card">
                <div className="report-icon">👤</div>
                <h3>Staff Performance</h3>
                <p>
                  Sales by staff, productivity, commission, and efficiency
                  metrics
                </p>
                <div className="report-stats">
                  <span>
                    Active Staff: {users.filter((u) => u.isActive).length}
                  </span>
                  <span>Top Performer: {getTopPerformer() || "N/A"}</span>
                </div>
                <button
                  className="btn-view-report"
                  onClick={() => handleGenerateReport("staff")}
                >
                  Generate Report →
                </button>
              </div>
              <div className="report-card">
                <div className="report-icon">📈</div>
                <h3>Trend Analysis</h3>
                <p>Sales trends, seasonal patterns, growth projections</p>
                <div className="report-stats">
                  <span>Monthly Growth: {calculateMonthlyGrowth()}%</span>
                  <span>
                    Peak Hour:{" "}
                    {salesByHour.length > 0
                      ? salesByHour.reduce((max, hour) =>
                          hour.revenue > max.revenue ? hour : max,
                        ).hour
                      : "N/A"}
                    :00
                  </span>
                </div>
                <button
                  className="btn-view-report"
                  onClick={() => handleGenerateReport("trends")}
                >
                  Generate Report →
                </button>
              </div>
              <div className="report-card">
                <div className="report-icon">🏪</div>
                <h3>Store Performance</h3>
                <p>
                  Foot traffic, conversion rates, and operational efficiency
                </p>
                <div className="report-stats">
                  <span>Conversion: {calculateConversionRate()}%</span>
                  <span>Avg. Time: 15min</span>
                </div>
                <button
                  className="btn-view-report"
                  onClick={() => handleGenerateReport("store")}
                >
                  Generate Report →
                </button>
              </div>
              <div className="report-card">
                <div className="report-icon">📱</div>
                <h3>Digital Analytics</h3>
                <p>Online sales, digital engagement, and e-commerce metrics</p>
                <div className="report-stats">
                  <span>Online Orders: {getOnlineOrdersCount()}</span>
                  <span>Mobile Sales: 32%</span>
                </div>
                <button
                  className="btn-view-report"
                  onClick={() => handleGenerateReport("digital")}
                >
                  Generate Report →
                </button>
              </div>
            </div>
          </div>
        )}

        {showProductSalesReport && (
          <div className="modal-overlay">
            <div
              className="modal"
              style={{ maxWidth: "95%", maxHeight: "90vh", width: "1200px" }}
            >
              <div className="modal-header">
                <h3>📋 Product Sales Report</h3>
                <button
                  className="modal-close"
                  onClick={() => {
                    setShowProductSalesReport(false);
                    setProductSalesData([]);
                    setSelectedReportDate("");
                  }}
                >
                  ×
                </button>
              </div>

              <div
                className="modal-body"
                style={{ padding: "20px", overflow: "auto" }}
              >
                <div className="date-selector" style={{ marginBottom: "20px" }}>
                  <label
                    style={{
                      display: "block",
                      marginBottom: "10px",
                      fontWeight: "bold",
                    }}
                  >
                    Select Date:
                  </label>
                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      flexWrap: "wrap",
                      marginBottom: "20px",
                    }}
                  >
                    {productSalesData.map((dayData, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedReportDate(dayData.date)}
                        style={{
                          padding: "8px 15px",
                          background:
                            selectedReportDate === dayData.date
                              ? "#007bff"
                              : "#f0f0f0",
                          color:
                            selectedReportDate === dayData.date
                              ? "white"
                              : "#333",
                          border: "none",
                          borderRadius: "5px",
                          cursor: "pointer",
                          fontWeight:
                            selectedReportDate === dayData.date
                              ? "bold"
                              : "normal",
                        }}
                      >
                        {dayData.date}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedReportDate &&
                  (() => {
                    const selectedDay = productSalesData.find(
                      (d) => d.date === selectedReportDate,
                    );
                    if (!selectedDay) return null;

                    return (
                      <div className="report-content">
                        <div
                          style={{
                            background:
                              "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                            color: "white",
                            padding: "20px",
                            borderRadius: "10px",
                            marginBottom: "20px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                            }}
                          >
                            <div>
                              <h4
                                style={{
                                  margin: "0 0 10px 0",
                                  fontSize: "18px",
                                }}
                              >
                                {selectedDay.date} - Sales Summary
                              </h4>
                              <div style={{ display: "flex", gap: "20px" }}>
                                <div>
                                  <div
                                    style={{ fontSize: "12px", opacity: 0.9 }}
                                  >
                                    Total Transactions
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "20px",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    {selectedDay.totalSales}
                                  </div>
                                </div>
                                <div>
                                  <div
                                    style={{ fontSize: "12px", opacity: 0.9 }}
                                  >
                                    Total Products Sold
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "20px",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    {selectedDay.totalQuantity}
                                  </div>
                                </div>
                                <div>
                                  <div
                                    style={{ fontSize: "12px", opacity: 0.9 }}
                                  >
                                    Total Revenue
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "20px",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    {formatCurrency(selectedDay.totalRevenue)}
                                  </div>
                                </div>
                              </div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                              <div style={{ fontSize: "12px", opacity: 0.9 }}>
                                Average per Sale
                              </div>
                              <div
                                style={{ fontSize: "16px", fontWeight: "bold" }}
                              >
                                {formatCurrency(
                                  selectedDay.totalRevenue /
                                    selectedDay.totalSales,
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div
                          style={{
                            background: "white",
                            borderRadius: "8px",
                            padding: "20px",
                            border: "1px solid #e0e0e0",
                          }}
                        >
                          <h4 style={{ margin: "0 0 20px 0", color: "#333" }}>
                            📋 Products Sold
                          </h4>

                          {selectedDay.products.length === 0 ? (
                            <div
                              style={{
                                textAlign: "center",
                                padding: "40px",
                                color: "#666",
                              }}
                            >
                              <div
                                style={{
                                  fontSize: "48px",
                                  marginBottom: "20px",
                                }}
                              >
                                📭
                              </div>
                              <h4 style={{ margin: "0 0 10px 0" }}>
                                No Products Sold
                              </h4>
                              <p>No products were sold on this date.</p>
                            </div>
                          ) : (
                            <div style={{ overflowX: "auto" }}>
                              <table
                                style={{
                                  width: "100%",
                                  borderCollapse: "collapse",
                                }}
                              >
                                <thead>
                                  <tr style={{ background: "#f8f9fa" }}>
                                    <th
                                      style={{
                                        padding: "12px",
                                        textAlign: "left",
                                        borderBottom: "2px solid #e0e0e0",
                                        fontWeight: "bold",
                                        color: "#333",
                                      }}
                                    >
                                      Sale ID
                                    </th>
                                    <th
                                      style={{
                                        padding: "12px",
                                        textAlign: "left",
                                        borderBottom: "2px solid #e0e0e0",
                                        fontWeight: "bold",
                                        color: "#333",
                                      }}
                                    >
                                      Time
                                    </th>
                                    <th
                                      style={{
                                        padding: "12px",
                                        textAlign: "left",
                                        borderBottom: "2px solid #e0e0e0",
                                        fontWeight: "bold",
                                        color: "#333",
                                      }}
                                    >
                                      Customer
                                    </th>
                                    <th
                                      style={{
                                        padding: "12px",
                                        textAlign: "left",
                                        borderBottom: "2px solid #e0e0e0",
                                        fontWeight: "bold",
                                        color: "#333",
                                      }}
                                    >
                                      Product
                                    </th>
                                    <th
                                      style={{
                                        padding: "12px",
                                        textAlign: "left",
                                        borderBottom: "2px solid #e0e0e0",
                                        fontWeight: "bold",
                                        color: "#333",
                                      }}
                                    >
                                      Qty
                                    </th>
                                    <th
                                      style={{
                                        padding: "12px",
                                        textAlign: "left",
                                        borderBottom: "2px solid #e0e0e0",
                                        fontWeight: "bold",
                                        color: "#333",
                                      }}
                                    >
                                      Price
                                    </th>
                                    <th
                                      style={{
                                        padding: "12px",
                                        textAlign: "left",
                                        borderBottom: "2px solid #e0e0e0",
                                        fontWeight: "bold",
                                        color: "#333",
                                      }}
                                    >
                                      Total
                                    </th>
                                    <th
                                      style={{
                                        padding: "12px",
                                        textAlign: "left",
                                        borderBottom: "2px solid #e0e0e0",
                                        fontWeight: "bold",
                                        color: "#333",
                                      }}
                                    >
                                      Payment
                                    </th>
                                    <th
                                      style={{
                                        padding: "12px",
                                        textAlign: "left",
                                        borderBottom: "2px solid #e0e0e0",
                                        fontWeight: "bold",
                                        color: "#333",
                                      }}
                                    >
                                      Sold By
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {selectedDay.products.map(
                                    (product, index) => (
                                      <tr
                                        key={index}
                                        style={{
                                          borderBottom: "1px solid #e0e0e0",
                                        }}
                                      >
                                        <td style={{ padding: "12px" }}>
                                          <span
                                            style={{
                                              fontFamily: "monospace",
                                              fontWeight: "bold",
                                            }}
                                          >
                                            #{product.saleId}
                                          </span>
                                        </td>
                                        <td style={{ padding: "12px" }}>
                                          {product.time}
                                        </td>
                                        <td style={{ padding: "12px" }}>
                                          {product.customer || "Walk-in"}
                                        </td>
                                        <td
                                          style={{
                                            padding: "12px",
                                            fontWeight: "bold",
                                          }}
                                        >
                                          {product.name}
                                        </td>
                                        <td style={{ padding: "12px" }}>
                                          <span
                                            style={{
                                              background: "#007bff",
                                              color: "white",
                                              padding: "2px 8px",
                                              borderRadius: "10px",
                                              fontWeight: "bold",
                                            }}
                                          >
                                            {product.quantity}
                                          </span>
                                        </td>
                                        <td style={{ padding: "12px" }}>
                                          {formatCurrency(product.price)}
                                        </td>
                                        <td style={{ padding: "12px" }}>
                                          <span
                                            style={{
                                              fontWeight: "bold",
                                              color: "#28a745",
                                            }}
                                          >
                                            {formatCurrency(product.total)}
                                          </span>
                                        </td>
                                        <td style={{ padding: "12px" }}>
                                          <span
                                            style={{
                                              background:
                                                product.paymentMethod === "cash"
                                                  ? "#28a745"
                                                  : "#007bff",
                                              color: "white",
                                              padding: "4px 8px",
                                              borderRadius: "4px",
                                              fontSize: "12px",
                                            }}
                                          >
                                            {product.paymentMethod}
                                          </span>
                                        </td>
                                        <td style={{ padding: "12px" }}>
                                          <span
                                            style={{
                                              fontSize: "12px",
                                              color: "#666",
                                            }}
                                          >
                                            {product.soldBy}
                                          </span>
                                        </td>
                                      </tr>
                                    ),
                                  )}
                                </tbody>
                                <tfoot>
                                  <tr
                                    style={{
                                      background: "#f8f9fa",
                                      fontWeight: "bold",
                                    }}
                                  >
                                    <td
                                      colSpan={3}
                                      style={{
                                        padding: "12px",
                                        textAlign: "right",
                                      }}
                                    >
                                      Total:
                                    </td>
                                    <td
                                      style={{
                                        padding: "12px",
                                        textAlign: "center",
                                      }}
                                    >
                                      {selectedDay.products.length} items
                                    </td>
                                    <td
                                      style={{
                                        padding: "12px",
                                        textAlign: "center",
                                      }}
                                    >
                                      {selectedDay.totalQuantity}
                                    </td>
                                    <td style={{ padding: "12px" }}>-</td>
                                    <td
                                      style={{
                                        padding: "12px",
                                        color: "#28a745",
                                      }}
                                    >
                                      {formatCurrency(selectedDay.totalRevenue)}
                                    </td>
                                    <td
                                      colSpan={2}
                                      style={{ padding: "12px" }}
                                    ></td>
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          )}
                        </div>

                        {selectedDay.products.length > 0 && (
                          <div
                            style={{
                              marginTop: "20px",
                              padding: "15px",
                              background: "#e9f7ef",
                              borderRadius: "8px",
                              border: "1px solid #c3e6cb",
                            }}
                          >
                            <h5
                              style={{ margin: "0 0 10px 0", color: "#155724" }}
                            >
                              📊 Daily Summary
                            </h5>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns:
                                  "repeat(auto-fit, minmax(200px, 1fr))",
                                gap: "15px",
                              }}
                            >
                              <div>
                                <div
                                  style={{ fontSize: "12px", color: "#666" }}
                                >
                                  Transactions
                                </div>
                                <div
                                  style={{
                                    fontSize: "18px",
                                    fontWeight: "bold",
                                    color: "#333",
                                  }}
                                >
                                  {selectedDay.totalSales}
                                </div>
                              </div>
                              <div>
                                <div
                                  style={{ fontSize: "12px", color: "#666" }}
                                >
                                  Products Sold
                                </div>
                                <div
                                  style={{
                                    fontSize: "18px",
                                    fontWeight: "bold",
                                    color: "#333",
                                  }}
                                >
                                  {selectedDay.totalQuantity}
                                </div>
                              </div>
                              <div>
                                <div
                                  style={{ fontSize: "12px", color: "#666" }}
                                >
                                  Unique Products
                                </div>
                                <div
                                  style={{
                                    fontSize: "18px",
                                    fontWeight: "bold",
                                    color: "#333",
                                  }}
                                >
                                  {
                                    [
                                      ...new Set(
                                        selectedDay.products.map((p) => p.name),
                                      ),
                                    ].length
                                  }
                                </div>
                              </div>
                              <div>
                                <div
                                  style={{ fontSize: "12px", color: "#666" }}
                                >
                                  Average Sale Value
                                </div>
                                <div
                                  style={{
                                    fontSize: "18px",
                                    fontWeight: "bold",
                                    color: "#007bff",
                                  }}
                                >
                                  {formatCurrency(
                                    selectedDay.totalRevenue /
                                      selectedDay.totalSales,
                                  )}
                                </div>
                              </div>
                              <div>
                                <div
                                  style={{ fontSize: "12px", color: "#666" }}
                                >
                                  Items per Transaction
                                </div>
                                <div
                                  style={{
                                    fontSize: "18px",
                                    fontWeight: "bold",
                                    color: "#333",
                                  }}
                                >
                                  {(
                                    selectedDay.totalQuantity /
                                    selectedDay.totalSales
                                  ).toFixed(1)}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
              </div>

              <div
                className="modal-footer"
                style={{
                  padding: "15px 20px",
                  borderTop: "1px solid #eee",
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <button
                  className="btn-cancel"
                  onClick={() => {
                    setShowProductSalesReport(false);
                    setProductSalesData([]);
                    setSelectedReportDate("");
                  }}
                >
                  Close
                </button>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    className="btn-primary"
                    onClick={generateProductSalesCSV}
                    style={{ background: "#28a745" }}
                  >
                    📥 Download CSV
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() => {
                      window.print();
                    }}
                  >
                    🖨️ Print Report
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() => {
                      const reportData = prepareProductSalesReportData("today");
                      setProductSalesData(reportData);
                      if (reportData.length > 0) {
                        setSelectedReportDate(reportData[0].date);
                      }
                    }}
                    style={{ background: "#6c757d" }}
                  >
                    🔄 Refresh
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="analytics-tab">
            <div className="section-header">
              <h2>📈 Advanced Analytics</h2>
              <div className="time-filter">
                <span>Data Period:</span>
                <select
                  value={timeRange}
                  onChange={(e) => filterSalesByTimeRange(e.target.value)}
                >
                  <option value="today">Today</option>
                  <option value="week">This Week</option>
                  <option value="month">This Month</option>
                  <option value="year">This Year</option>
                  <option value="all">All Time</option>
                </select>
              </div>
            </div>

            <div className="analytics-grid">
              <div className="analytics-card wide">
                <h3>Revenue & Profit Forecast</h3>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={350}>
                    <LineChart data={dailyProfits}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                      <XAxis dataKey="date" stroke="#888" />
                      <YAxis stroke="#888" />
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{
                          backgroundColor: "#1a1a1a",
                          border: "1px solid #444",
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="#8884d8"
                        strokeWidth={3}
                        dot={{ r: 4 }}
                        activeDot={{ r: 8 }}
                        name="Revenue"
                      />
                      <Line
                        type="monotone"
                        dataKey="profit"
                        stroke="#82ca9d"
                        strokeWidth={3}
                        dot={{ r: 4 }}
                        activeDot={{ r: 8 }}
                        name="Profit"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="analytics-card">
                <h3>Sales Funnel Analysis</h3>
                <div className="funnel-container">
                  <div className="funnel-stage">
                    <div className="stage-label">Visitors</div>
                    <div className="stage-value">1,250</div>
                    <div className="stage-percentage">100%</div>
                  </div>
                  <div className="funnel-stage">
                    <div className="stage-label">Interested</div>
                    <div className="stage-value">850</div>
                    <div className="stage-percentage">68%</div>
                  </div>
                  <div className="funnel-stage">
                    <div className="stage-label">Considered</div>
                    <div className="stage-value">520</div>
                    <div className="stage-percentage">42%</div>
                  </div>
                  <div className="funnel-stage">
                    <div className="stage-label">Purchased</div>
                    <div className="stage-value">350</div>
                    <div className="stage-percentage">28%</div>
                  </div>
                  <div className="funnel-stage">
                    <div className="stage-label">Repeat</div>
                    <div className="stage-value">210</div>
                    <div className="stage-percentage">17%</div>
                  </div>
                </div>
              </div>

              <div className="analytics-card">
                <h3>Customer Lifetime Value</h3>
                <div className="clv-metrics">
                  <div className="clv-metric">
                    <div className="metric-label">Average CLV</div>
                    <div className="metric-value">{formatCurrency(12500)}</div>
                  </div>
                  <div className="clv-metric">
                    <div className="metric-label">Retention Rate</div>
                    <div className="metric-value">68%</div>
                  </div>
                  <div className="clv-metric">
                    <div className="metric-label">Churn Rate</div>
                    <div className="metric-value">12%</div>
                  </div>
                  <div className="clv-metric">
                    <div className="metric-label">Avg. Purchase Freq.</div>
                    <div className="metric-value">2.5/month</div>
                  </div>
                </div>
              </div>

              <div className="analytics-card wide">
                <h3>Product Category Tree Map</h3>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <Treemap
                      data={categoryPerformance}
                      dataKey="revenue"
                      aspectRatio={4 / 3}
                      stroke="#fff"
                      fill="#8884d8"
                    >
                      <Tooltip
                        formatter={(value) => formatCurrency(Number(value))}
                        contentStyle={{
                          backgroundColor: "#1a1a1a",
                          border: "1px solid #444",
                        }}
                      />
                    </Treemap>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="analytics-card">
                <h3>Key Performance Indicators</h3>
                <div className="kpi-grid">
                  <div className="kpi-item">
                    <div className="kpi-label">Gross Margin</div>
                    <div className="kpi-value">
                      {stats.profitMargin ? stats.profitMargin.toFixed(1) : "0"}
                      %
                    </div>
                    <div className="kpi-trend up">+2.5%</div>
                  </div>
                  <div className="kpi-item">
                    <div className="kpi-label">Inventory Turnover</div>
                    <div className="kpi-value">4.2x</div>
                    <div className="kpi-trend up">+0.3x</div>
                  </div>
                  <div className="kpi-item">
                    <div className="kpi-label">Customer Acquisition Cost</div>
                    <div className="kpi-value">{formatCurrency(2500)}</div>
                    <div className="kpi-trend down">-15%</div>
                  </div>
                  <div className="kpi-item">
                    <div className="kpi-label">Return Rate</div>
                    <div className="kpi-value">3.2%</div>
                    <div className="kpi-trend down">-0.8%</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
};

export default AdminDashboard;
