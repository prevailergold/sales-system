import React, { useState, useRef, useEffect, useMemo } from "react";
import "./MakeSalePage.css";
import { useNavigate } from "react-router-dom";
import {
  calculateChange,
  completeSale,
  getCustomerBalance,
  getTodaySales,
} from "../services/api";
import ProductImage from "../components/ProductImage";

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  barcode: string;
  sku: string;
  unit: string;
  cost: number;
  taxRate: number;
  imageUrl?: string;
}

interface CartItem {
  id: string;
  sellingPrice?: number;
  quantityInStock?: number;
  costPrice?: number;
  quantitySold?: number;
  profit?: number | null;
  createdAt?: string;
  updatedAt?: string;
  _v?: number;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  discount: number;
  tax: number;
  originalStock?: number;
  imageUrl?: string;
}

interface Transaction {
  _id?: string;
  id: string;
  date: Date;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  change: number;
  paymentMethod: string;
  receiptNumber: string;
  customerName: string;
  status: "completed" | "pending" | "cancelled" | "refunded";
  createdAt?: Date;
  updatedAt?: Date;
}

interface ChangeBreakdownItem {
  denomination: string;
  count: number;
  subtotal: number;
}

interface ChangeBreakdown {
  breakdown: ChangeBreakdownItem[];
  total: number;
}

const MakeSalePage: React.FC = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [changeBreakdown, setChangeBreakdown] =
    useState<ChangeBreakdown | null>(null);
  const [customerPhone, setCustomerPhone] = useState("");
  const [showChangeBreakdown, setShowChangeBreakdown] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [showReceipt, setShowReceipt] = useState(false);
  const [currentTransaction, setCurrentTransaction] =
    useState<Transaction | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [quickAmounts] = useState([1000, 2000, 5000, 10000, 20000]);
  const [customerName, setCustomerName] = useState("");
  const [isBarcodeMode, setIsBarcodeMode] = useState(false);
  const [showRecentReceipts, setShowRecentReceipts] = useState(false);
  const [pendingSales, setPendingSales] = useState<Transaction[]>([]);
  const [showPendingSales, setShowPendingSales] = useState(false);
  const [recentSales, setRecentSales] = useState<Transaction[]>([]);
  const [loadingRecentSales, setLoadingRecentSales] = useState(false);
  const [salesError, setSalesError] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const barcodeRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      if (!token) {
        setError("No authentication token found. Please log in again.");
        setLoading(false);
        return;
      }

      const response = await fetch("http://localhost:5000/api/products", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          setError("Session expired. Please log in again.");
          navigate("/login");
          return;
        }
        if (response.status === 403) {
          setError(
            "Access denied. You don't have permission to view products.",
          );
          return;
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      let productsArray = [];

      if (Array.isArray(data)) {
        productsArray = data;
      } else if (data.products && Array.isArray(data.products)) {
        productsArray = data.products;
      } else if (data.data && Array.isArray(data.data)) {
        productsArray = data.data;
      } else {
        setError("Invalid response format from server");
        setProducts([]);
        return;
      }

      if (productsArray.length === 0) {
        setError("No products found in inventory. Please add products first.");
        setProducts([]);
      } else {
        const transformedProducts = productsArray.map(
          (item: any, index: number) => ({
            id: item._id || item.id || `temp-${index}`,
            name: item.name || `Product ${index + 1}`,
            category: item.category || "General",
            price: item.price || 0,
            stock: item.stock || 0,
            barcode: item.barcode || "",
            sku: item.sku || `SKU-${index + 1}`,
            unit: item.unit || "piece",
            cost: item.costPrice || item.cost || 0,
            taxRate: item.taxRate || 0,
            imageUrl:
              item.imageUrl || item.image
                ? `http://localhost:5000${item.imageUrl || item.image}`
                : "",
          }),
        );
        setProducts(transformedProducts);
        setError(null);
      }
    } catch (err: any) {
      setError(
        `Failed to load products: ${err.message || "Check your connection"}`,
      );
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);
  {
    {
      products.map((products) => (
        <div key={products.id} className="product-card">
          <ProductImage product={products} />
          <div className="product-name">{products.name}</div>
        </div>
      ));
    }
  }

  const fetchRecentSales = async () => {
    try {
      setLoadingRecentSales(true);
      setSalesError(null);
      const response = await getTodaySales();

      if (response.success && response.data?.sales) {
        const transformedSales: Transaction[] = response.data.sales.map(
          (sale: any) => ({
            id: sale._id || sale.id || `sale-${Date.now()}`,
            _id: sale._id,
            date: new Date(sale.createdAt || sale.date || new Date()),
            items:
              sale.items?.map((item: any) => ({
                id: item._id || `item-${Date.now()}`,
                productId:
                  item.product?._id || item.product || item.productId || "",
                name: item.name || "Unknown Product",
                price: item.price || 0,
                quantity: item.quantity || 0,
                total: item.total || 0,
                discount: item.discount || 0,
                tax: item.tax || 0,
                image: item.image || "",
              })) || [],
            subtotal: sale.subtotal || 0,
            discount: sale.discount || 0,
            tax: sale.tax || 0,
            total: sale.total || 0,
            amountPaid: sale.amountPaid || 0,
            change: sale.change || 0,
            paymentMethod: sale.paymentMethod || "cash",
            receiptNumber: sale.receiptNumber || `RCPT-${Date.now()}`,
            customerName: sale.customerName || "Walk-in Customer",
            status: sale.status || "completed",
            createdAt: sale.createdAt ? new Date(sale.createdAt) : new Date(),
            updatedAt: sale.updatedAt ? new Date(sale.updatedAt) : new Date(),
          }),
        );
        setRecentSales(transformedSales);
      } else {
        setRecentSales([]);
      }
    } catch (error: any) {
      setSalesError(error.message || "Failed to load recent sales");
      setRecentSales([]);
    } finally {
      setLoadingRecentSales(false);
    }
  };

  const handleOpenRecentReceipts = async () => {
    setShowRecentReceipts(true);
    await fetchRecentSales();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleGenerateSales();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "Delete") {
        e.preventDefault();
        handleClearCart();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "b") {
        e.preventDefault();
        setIsBarcodeMode(!isBarcodeMode);
        if (!isBarcodeMode) {
          setTimeout(() => barcodeRef.current?.focus(), 100);
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "r") {
        e.preventDefault();
        refreshProducts();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isBarcodeMode]);

  const refreshProducts = async () => {
    await fetchProducts();
  };

  const categories = useMemo(() => {
    if (products.length === 0) return ["all"];
    const uniqueCategories = Array.from(
      new Set(products.map((p) => p.category)),
    );
    return ["all", ...uniqueCategories];
  }, [products]);

  const filteredProducts = useMemo(() => {
    let filtered = [...products];
    if (selectedCategory !== "all") {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.barcode.includes(term) ||
          p.sku.toLowerCase().includes(term),
      );
    }
    return filtered;
  }, [products, selectedCategory, searchTerm]);

  const cartCalculations = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
    const total = subtotal;
    return {
      subtotal,
      discount: 0,
      tax: 0,
      total,
      itemCount: cart.reduce((sum, item) => sum + item.quantity, 0),
    };
  }, [cart]);

  const change = useMemo(() => {
    const paid = parseFloat(amountPaid) || 0;
    return Math.max(0, paid - cartCalculations.total);
  }, [amountPaid, cartCalculations.total]);

  const getAvailableStock = (productId: string): number => {
    const product = products.find((p) => p.id === productId);
    if (!product) return 0;
    const cartQuantity = cart
      .filter((item) => item.productId === productId)
      .reduce((sum, item) => sum + item.quantity, 0);
    return Math.max(0, product.stock - cartQuantity);
  };

  const handleCalculateChange = async () => {
    if (cart.length === 0) {
      alert("🛒 Cart is empty! Add products first.");
      return;
    }
    const paid = parseFloat(amountPaid) || 0;
    if (paid <= 0) {
      alert("💰 Please enter an amount paid first.");
      return;
    }
    try {
      const changeResult = await calculateChange(cartCalculations.total, paid);
      if (!changeResult.success) {
        alert(`❌ Insufficient payment! ${changeResult.message}`);
        return;
      }
      if (changeResult.breakdown) {
        setChangeBreakdown(changeResult.breakdown);
        setShowChangeBreakdown(true);
        let breakdownMessage = `💰 Change Breakdown:\n\n`;
        changeResult.breakdown.breakdown.forEach(
          (item: ChangeBreakdownItem) => {
            breakdownMessage += `${item.count} × ${item.denomination} = ${item.subtotal.toLocaleString()} XAF\n`;
          },
        );
        breakdownMessage += `\n────────────\n`;
        breakdownMessage += `Total: ${cartCalculations.total.toLocaleString()} XAF\n`;
        breakdownMessage += `Paid: ${paid.toLocaleString()} XAF\n`;
        breakdownMessage += `Total Change: ${changeResult.breakdown.total.toLocaleString()} XAF`;
        alert(breakdownMessage);
      }
    } catch (error: any) {
      alert(`Error calculating change: ${error.message}`);
    }
  };

  const handleCheckCustomerBalance = async () => {
    const customerId = prompt("Enter customer phone number or name:");
    if (customerId) {
      try {
        const balanceInfo = await getCustomerBalance(customerId);
        if (balanceInfo.error) {
          alert("❌ Error fetching customer information");
        } else {
          alert(`
📊 Customer Report:
Customer: ${balanceInfo.customerId}
Total Transactions: ${balanceInfo.totalTransactions}
Total Spent: ${balanceInfo.totalSpent?.toLocaleString() || "0"} XAF
Average Purchase: ${balanceInfo.averagePurchase?.toLocaleString() || "0"} XAF
Last Purchase: ${
            balanceInfo.lastPurchase
              ? new Date(balanceInfo.lastPurchase).toLocaleDateString()
              : "N/A"
          }
          `);
        }
      } catch (error: any) {
        alert("Failed to check customer balance. Please try again.");
      }
    }
  };

  const ChangeBreakdownDisplay = ({
    breakdown,
  }: {
    breakdown: ChangeBreakdown;
  }) => {
    if (
      !breakdown ||
      !breakdown.breakdown ||
      breakdown.breakdown.length === 0
    ) {
      return null;
    }
    return (
      <div className="change-breakdown">
        <div className="breakdown-header">
          <h4>💰 Change Breakdown</h4>
          <button
            className="btn-close-breakdown"
            onClick={() => setShowChangeBreakdown(false)}
          >
            ×
          </button>
        </div>
        <div className="breakdown-grid">
          {breakdown.breakdown.map(
            (item: ChangeBreakdownItem, index: number) => (
              <div key={index} className="breakdown-item">
                <div className="denomination">{item.denomination}</div>
                <div className="count">× {item.count}</div>
                <div className="subtotal">
                  {item.subtotal.toLocaleString()} XAF
                </div>
              </div>
            ),
          )}
        </div>
        <div className="breakdown-total">
          <div className="total-label">Total Change:</div>
          <div className="total-amount">
            {breakdown.total.toLocaleString()} XAF
          </div>
        </div>
      </div>
    );
  };

  const handleAddToCart = (product: Product) => {
    const availableStock = getAvailableStock(product.id);
    if (availableStock <= 0) {
      alert(`❌ ${product.name} is out of stock!`);
      return;
    }
    const existingItem = cart.find((item) => item.productId === product.id);
    if (existingItem) {
      if (existingItem.quantity + 1 > product.stock) {
        alert(`⚠️ Only ${availableStock} items available in stock!`);
        return;
      }
      setCart(
        cart.map((item) =>
          item.productId === product.id
            ? {
                ...item,
                quantity: item.quantity + 1,
                total: (item.quantity + 1) * item.price,
                discount: 0,
                tax: 0,
              }
            : item,
        ),
      );
    } else {
      const newCartItem: CartItem = {
        id: `${product.id}-${Date.now()}`,
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        total: product.price,
        discount: 0,
        tax: 0,
        originalStock: product.stock,
        imageUrl: product.imageUrl, // Changed from image to imageUrl
      };
      setCart([...cart, newCartItem]);
    }
  };
  const handleUpdateQuantity = (itemId: string, delta: number) => {
    setCart(
      cart.map((item) => {
        if (item.id === itemId) {
          const newQuantity = item.quantity + delta;
          const product = products.find((p) => p.id === item.productId);
          if (newQuantity < 1) return item;
          if (product && newQuantity > product.stock) {
            alert(`⚠️ Only ${product.stock} items available in stock!`);
            return item;
          }
          const newTotal = newQuantity * item.price;
          return {
            ...item,
            quantity: newQuantity,
            total: newTotal,
            discount: 0,
            tax: 0,
          };
        }
        return item;
      }),
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setCart(cart.filter((item) => item.id !== itemId));
  };

  const handleClearCart = () => {
    if (cart.length > 0 && window.confirm("Clear all items from cart?")) {
      setCart([]);
      setChangeBreakdown(null);
      setShowChangeBreakdown(false);
    }
  };

  const handleQuickAmount = (amount: number) => {
    setAmountPaid((prev) => {
      const current = parseFloat(prev) || 0;
      return (current + amount).toString();
    });
  };

  const handleBarcodeScan = () => {
    if (barcodeRef.current && barcodeRef.current.value) {
      const product = products.find(
        (p) => p.barcode === barcodeRef.current!.value,
      );
      if (product) {
        handleAddToCart(product);
        barcodeRef.current.value = "";
        barcodeRef.current.focus();
      } else {
        alert("❌ Product not found!");
      }
    }
  };

  const handleGenerateSales = async () => {
    if (cart.length === 0) {
      alert("🛒 Cart is empty! Add products first.");
      return;
    }
    const paid = parseFloat(amountPaid) || 0;
    if (paymentMethod === "cash" && paid < cartCalculations.total) {
      const shortage = cartCalculations.total - paid;
      alert(
        `❌ Insufficient payment! Add ${shortage.toLocaleString()} XAF more.`,
      );
      return;
    }
    try {
      const saleData = {
        items: cart.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          total: item.total,
          discount: 0,
          tax: 0,
          image: item.imageUrl,
        })),
        subtotal: cartCalculations.subtotal,
        discount: 0,
        tax: 0,
        total: cartCalculations.total,
        amountPaid: paid,
        paymentMethod: paymentMethod,
        customerName: customerName || "Walk-in Customer",
        customerPhone: customerPhone || "",
        customerEmail: "",
      };
      const result = await completeSale(saleData);
      if (result.success && result.transaction) {
        const sale = result.transaction;
        const transaction: Transaction = {
          id: sale.id || Date.now().toString(),
          date: new Date(),
          items: cart.map((item) => ({
            ...item,
            productId: item.productId,
          })),
          subtotal: sale.subtotal || cartCalculations.subtotal,
          discount: sale.discount || 0,
          tax: sale.tax || 0,
          total: sale.total || cartCalculations.total,
          amountPaid: sale.amountPaid || paid,
          change:
            sale.change ||
            (paymentMethod === "cash" ? paid - cartCalculations.total : 0),
          paymentMethod: sale.paymentMethod || paymentMethod,
          receiptNumber: sale.receiptNumber || `RCPT-${Date.now()}`,
          customerName: sale.customerName || customerName || "Walk-in Customer",
          status: "completed",
        };
        navigate("/receipt", {
          state: {
            transaction: transaction,
            timestamp: Date.now(),
          },
        });
        setCart([]);
        setAmountPaid("");
        setCustomerName("");
        setCustomerPhone("");
        await fetchProducts();
      } else {
        alert("Error: " + (result.message || "Failed to complete sale"));
      }
    } catch (error: any) {
      alert("Error: " + error.message);
    }
  };

  const handleSavePendingSale = () => {
    if (cart.length === 0) {
      alert("🛒 Cart is empty! Add products first.");
      return;
    }
    const receiptNumber = `PEND-${Date.now().toString().slice(-6)}${Math.floor(
      Math.random() * 100,
    )
      .toString()
      .padStart(2, "0")}`;
    const transaction: Transaction = {
      id: `PEND-${Date.now()}`,
      date: new Date(),
      items: [...cart.map((item) => ({ ...item }))],
      subtotal: cartCalculations.subtotal,
      discount: 0,
      tax: 0,
      total: cartCalculations.total,
      amountPaid: 0,
      change: 0,
      paymentMethod: "pending",
      receiptNumber: receiptNumber,
      customerName: customerName || "Walk-in Customer",
      status: "pending",
    };
    setPendingSales([transaction, ...pendingSales]);
    setCart([]);
    setAmountPaid("");
    setCustomerName("");
    setCustomerPhone("");
    setChangeBreakdown(null);
    setShowChangeBreakdown(false);
    alert(`⏸️ Sale saved as pending!\n📄 Receipt: ${receiptNumber}`);
  };

  const handleCompletePendingSale = (pendingTransaction: Transaction) => {
    const saleData = {
      items: pendingTransaction.items.map((item) => ({
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        total: item.total,
        discount: 0,
        tax: 0,
        image: item.imageUrl,
      })),
      subtotal: pendingTransaction.subtotal,
      discount: 0,
      tax: 0,
      total: pendingTransaction.total,
      amountPaid: pendingTransaction.total,
      paymentMethod: "cash",
      customerName: pendingTransaction.customerName || "Walk-in Customer",
      customerPhone: "",
      customerEmail: "",
    };
    const completePendingSale = async () => {
      try {
        const result = await completeSale(saleData);
        if (result.success && result.transaction) {
          const completedTransaction: Transaction = {
            ...result.transaction,
            date: new Date(result.transaction.date),
            change: 0,
            discount: 0,
            tax: 0,
            status: "completed",
          };
          setTransactions([completedTransaction, ...transactions]);
          setPendingSales(
            pendingSales.filter((t) => t.id !== pendingTransaction.id),
          );
          setCurrentTransaction(completedTransaction);
          setShowReceipt(true);
          await fetchProducts();
          alert(
            `✅ Pending sale completed!\n📄 Receipt: ${result.transaction.receiptNumber}`,
          );
        } else {
          alert(
            "❌ Error completing pending sale: " +
              (result.message || "Unknown error"),
          );
        }
      } catch (error: any) {
        alert(`❌ Error completing pending sale: ${error.message}`);
      }
    };
    completePendingSale();
  };

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const handleBack = () => {
    const userString = localStorage.getItem("user");
    const user = userString ? JSON.parse(userString) : {};
    if (user.role === "superadmin") {
      navigate("/admin-dashboard");
    } else {
      navigate("/dashboard");
    }
  };

  const handlePrintReceipt = () => {
    const printContent = document.getElementById("receipt-content");
    if (printContent) {
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Receipt</title>
              <style>
                body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
                .receipt { max-width: 300px; margin: 0 auto; }
                .header { text-align: center; margin-bottom: 20px; }
                .header h2 { margin: 0; }
                .items { width: 100%; border-collapse: collapse; margin: 20px 0; }
                .items th, .items td { padding: 5px; text-align: left; border-bottom: 1px dashed #ccc; }
                .summary { margin-top: 20px; }
                .summary-row { display: flex; justify-content: space-between; margin: 5px 0; }
                .total { font-weight: bold; border-top: 2px solid #000; padding-top: 10px; }
                .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
              </style>
            </head>
            <body>
              ${printContent.innerHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
          printWindow.close();
        }, 250);
      }
    }
  };

  return (
    <div className="standard-pos">
      <div className="pos-header">
        <div className="header-left">
          <div
            className="logo"
            onClick={handleBack}
            style={{ cursor: "pointer" }}
          >
            <div className="logo-icon">💰</div>
            <div className="logo-text">
              <h1>JoDi Bites</h1>
              <p>Point of Sale System</p>
            </div>
          </div>
          <div className="header-info">
            <div className="info-item">
              <span className="label">Cashier:</span>
              <span className="value">{user.name || "Admin"}</span>
            </div>
            <div className="info-item">
              <span className="label">Shift:</span>
              <span className="value">#001</span>
            </div>
            <div className="info-item">
              <span className="label">Date:</span>
              <span className="value">{new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>
        <div className="header-right">
          <div className="header-actions">
            <button
              className="btn-refresh"
              onClick={refreshProducts}
              disabled={loading}
            >
              {loading ? "⏳ Loading..." : "🔄 Refresh Products"}
            </button>
            <button className="btn-report" onClick={handleOpenRecentReceipts}>
              📄 Recent Receipts
            </button>
            <button
              className="btn-pending"
              onClick={() => setShowPendingSales(true)}
            >
              ⏸️ Pending Sales ({pendingSales.length})
            </button>
            <button
              className="btn-balance-check"
              onClick={handleCheckCustomerBalance}
            >
              👤 Customer Ccurrent Balance
            </button>
          </div>
        </div>
      </div>

      <div className="main-content">
        <div className="products-panel">
          <div className="panel-header">
            <h2>
              Products ({products.length}) {loading && "(⏳ Loading...)"}
            </h2>
            {error && (
              <div className="error-banner">
                <span className="error-icon">⚠️</span>
                <span className="error-message">{error}</span>
                <button
                  onClick={refreshProducts}
                  className="retry-btn"
                  style={{ marginLeft: "10px", padding: "5px 10px" }}
                >
                  Retry
                </button>
              </div>
            )}
            <div className="search-container">
              <input
                ref={searchRef}
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="search-input"
                disabled={loading}
              />
              <button
                className={`barcode-toggle ${isBarcodeMode ? "active" : ""}`}
                onClick={() => setIsBarcodeMode(!isBarcodeMode)}
                disabled={loading}
              >
                📷
              </button>
            </div>
          </div>

          {isBarcodeMode && (
            <div className="barcode-input-container">
              <input
                ref={barcodeRef}
                type="text"
                placeholder="Scan barcode..."
                className="barcode-input"
                onKeyDown={(e) => e.key === "Enter" && handleBarcodeScan()}
                disabled={loading}
              />
              <button
                onClick={handleBarcodeScan}
                className="scan-btn"
                disabled={loading}
              >
                Scan
              </button>
            </div>
          )}

          <div className="category-tabs">
            {categories.map((category) => (
              <button
                key={category}
                className={`category-tab ${selectedCategory === category ? "active" : ""}`}
                onClick={() => setSelectedCategory(category)}
                disabled={loading}
              >
                {category === "all" ? "All" : category}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="loading-products">
              <div className="loading-spinner">⏳</div>
              <p>Loading products...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="no-products">
              <div className="no-products-icon">📦</div>
              <p>No products found</p>
              <small>
                {searchTerm
                  ? "Try a different search term"
                  : "No products available in inventory"}
              </small>
            </div>
          ) : (
            <div className="products-grid">
              {filteredProducts.map((product) => {
                const availableStock = getAvailableStock(product.id);
                const isOutOfStock = availableStock <= 0;

                return (
                  <div
                    key={product.id}
                    className={`product-card ${isOutOfStock ? "out-of-stock" : ""}`}
                    onClick={() => !isOutOfStock && handleAddToCart(product)}
                  >
                    <div className="product-image-container">
                      <ProductImage product={product} />
                    </div>

                    <div className="product-header">
                      <div className="product-name">{product.name}</div>
                    </div>
                    <div className="product-price">
                      {product.price.toLocaleString()} XAF
                    </div>

                    <div className="product-footer">
                      <div className="product-category">{product.category}</div>
                      <button
                        className="add-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddToCart(product);
                        }}
                        disabled={isOutOfStock || loading}
                      >
                        {isOutOfStock ? "Out of Stock" : "Add"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="right-panel-container">
          <div className="cart-panel">
            <div className="cart-header">
              <h2>Current Sale ({cart.length} items)</h2>
              <div className="cart-actions">
                <button
                  className="btn-clear"
                  onClick={handleClearCart}
                  disabled={cart.length === 0}
                >
                  Clear Cart
                </button>
              </div>
            </div>

            <div className="cart-table-container">
              <table className="cart-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Price</th>
                    <th>Qty</th>
                    <th>Total</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.length === 0 ? (
                    <tr className="empty-row">
                      <td colSpan={5} className="empty-cart">
                        <div className="empty-icon">🛒</div>
                        <div className="empty-text">
                          <p>No items in cart</p>
                          <small>Add Products From The Left Panel</small>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    cart.map((item) => {
                      const product = products.find(
                        (p) => p.id === item.productId,
                      );
                      const availableStock = product ? product.stock : 0;
                      return (
                        <tr key={item.id} className="cart-item">
                          <td className="product-cell">
                            <div className="product-info">
                              <div className="product-image-cell">
                                <ProductImage
                                  product={item}
                                  className="cart-product-image"
                                  placeholderClassName="cart-image-placeholder"
                                />
                              </div>
                              <div className="product-details">
                                <div className="product-name">{item.name}</div>
                                <div className="stock-info">
                                  <small>
                                    Stock: {availableStock} | In cart:{" "}
                                    {item.quantity}
                                  </small>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="price-cell">
                            {item.price.toLocaleString()} XAF
                          </td>
                          <td className="quantity-cell">
                            <div className="quantity-control">
                              <button
                                onClick={() =>
                                  handleUpdateQuantity(item.id, -1)
                                }
                                className="qty-btn minus"
                              >
                                -
                              </button>
                              <span className="qty-value">{item.quantity}</span>
                              <button
                                onClick={() => handleUpdateQuantity(item.id, 1)}
                                className="qty-btn plus"
                              >
                                +
                              </button>
                            </div>
                          </td>
                          <td className="total-cell">
                            {item.total.toLocaleString()} XAF
                          </td>
                          <td className="action-cell">
                            <button
                              onClick={() => handleRemoveItem(item.id)}
                              className="remove-btn"
                            >
                              ×
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="cart-summary">
              <div className="summary-section">
                <div className="summary-row">
                  <span>Subtotal:</span>
                  <span>{cartCalculations.subtotal.toLocaleString()} XAF</span>
                </div>
                <div className="summary-row total">
                  <span>TOTAL:</span>
                  <span>{cartCalculations.total.toLocaleString()} XAF</span>
                </div>
              </div>
            </div>
          </div>

          <div className="payment-panel">
            <div className="payment-header">
              <h2>Payment</h2>
              <div className="transaction-info">
                <div className="info-item">
                  <span>Items:</span>
                  <span>{cartCalculations.itemCount}</span>
                </div>
                <div className="info-item">
                  <span>Time:</span>
                  <span>
                    {new Date().toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            </div>

            <div className="customer-details-section">
              <h3>Customer Details</h3>
              <input
                type="text"
                placeholder="Customer name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="customer-input"
              />
              <input
                type="tel"
                placeholder="Phone number"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="customer-input"
              />
            </div>

            <div className="payment-methods">
              <h3>Payment Method</h3>
              <div className="method-buttons">
                <button
                  className={`method-btn ${paymentMethod === "cash" ? "active" : ""}`}
                  onClick={() => setPaymentMethod("cash")}
                >
                  <div className="method-icon">💵</div>
                  <div className="method-name">Cash</div>
                </button>
              </div>
            </div>

            <div className="amount-section">
              <h3>Amount Paid</h3>
              <div className="amount-input-container">
                <input
                  ref={amountRef}
                  type="number"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  placeholder="0"
                  className="amount-input"
                  min="0"
                />
                <span className="currency">XAF</span>
              </div>

              <div className="quick-amounts">
                {quickAmounts.map((amount) => (
                  <button
                    key={amount}
                    className="quick-amount-btn"
                    onClick={() => handleQuickAmount(amount)}
                  >
                    +{amount.toLocaleString()}
                  </button>
                ))}
              </div>

              <button
                className="btn-exact"
                onClick={() => setAmountPaid(cartCalculations.total.toString())}
                disabled={cart.length === 0}
              >
                Pay Exact Amount
              </button>
            </div>

            {paymentMethod === "cash" && amountPaid && (
              <div className="change-section">
                <div className="change-display">
                  <div className="change-label">Change:</div>
                  <div className="change-amount">
                    {change.toLocaleString()} XAF
                  </div>
                </div>
                <button
                  className="btn-calculate-change"
                  onClick={handleCalculateChange}
                  disabled={cart.length === 0 || !amountPaid}
                >
                  🔢 Calculate Change Breakdown
                </button>
              </div>
            )}

            {showChangeBreakdown && changeBreakdown && (
              <ChangeBreakdownDisplay breakdown={changeBreakdown} />
            )}

            <div className="payment-actions">
              <button
                className="btn-generate-sale"
                onClick={handleGenerateSales}
                disabled={
                  cart.length === 0 || (paymentMethod === "cash" && !amountPaid)
                }
              >
                💰 Complete Sale & Generate Receipt
              </button>

              <button
                className="btn-save-pending"
                onClick={handleSavePendingSale}
                disabled={cart.length === 0}
              >
                ⏸️ Save as Pending Sale
              </button>
            </div>

            <div className="shortcuts-info">
              <div className="shortcut">
                <kbd>Ctrl</kbd> + <kbd>K</kbd> - Search
              </div>
              <div className="shortcut">
                <kbd>Ctrl</kbd> + <kbd>B</kbd> - Barcode
              </div>
              <div className="shortcut">
                <kbd>Ctrl</kbd> + <kbd>Enter</kbd> - Complete Sale
              </div>
              <div className="shortcut">
                <kbd>Ctrl</kbd> + <kbd>R</kbd> - Refresh Products
              </div>
            </div>
          </div>
        </div>
      </div>

      {showReceipt && currentTransaction && (
        <div className="modal-overlay">
          <div className="receipt-modal">
            <div className="modal-header">
              <h2>Sales Receipt</h2>
              <button
                className="close-btn"
                onClick={() => setShowReceipt(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div id="receipt-content" className="receipt-content">
                <div className="receipt-header">
                  <h3>JoDi Bites</h3>
                  <p>Point of Sale System</p>
                  <div className="receipt-info">
                    <div>
                      Date:{" "}
                      {new Date(currentTransaction.date).toLocaleDateString()}
                    </div>
                    <div>
                      Time:{" "}
                      {new Date(currentTransaction.date).toLocaleTimeString()}
                    </div>
                    <div>Receipt #: {currentTransaction.receiptNumber}</div>
                    {currentTransaction.customerName && (
                      <div>Customer: {currentTransaction.customerName}</div>
                    )}
                  </div>
                </div>

                <table className="receipt-items">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Qty</th>
                      <th>Price</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentTransaction.items.map((item) => (
                      <tr key={item.id}>
                        <td>{item.name}</td>
                        <td>{item.quantity}</td>
                        <td>{item.price.toLocaleString()} XAF</td>
                        <td>{item.total.toLocaleString()} XAF</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="receipt-summary">
                  <div className="summary-row">
                    <span>Subtotal:</span>
                    <span>
                      {currentTransaction.subtotal.toLocaleString()} XAF
                    </span>
                  </div>
                  <div className="summary-row total">
                    <span>TOTAL:</span>
                    <span>{currentTransaction.total.toLocaleString()} XAF</span>
                  </div>
                  <div className="summary-row">
                    <span>Amount Paid:</span>
                    <span>
                      {currentTransaction.amountPaid.toLocaleString()} XAF
                    </span>
                  </div>
                  {currentTransaction.change > 0 && (
                    <div className="summary-row">
                      <span>Change:</span>
                      <span>
                        {currentTransaction.change.toLocaleString()} XAF
                      </span>
                    </div>
                  )}
                  <div className="summary-row">
                    <span>Payment Method:</span>
                    <span>
                      {currentTransaction.paymentMethod.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="receipt-footer">
                  <p>Thank you for your purchase!</p>
                  <p>
                    Items sold:{" "}
                    {currentTransaction.items.reduce(
                      (sum, item) => sum + item.quantity,
                      0,
                    )}
                  </p>
                  <p>
                    Total Amount: {currentTransaction.total.toLocaleString()}{" "}
                    XAF
                  </p>
                </div>
              </div>

              <div className="modal-actions">
                <button className="btn-print" onClick={handlePrintReceipt}>
                  Print Receipt
                </button>
                <button
                  className="btn-close"
                  onClick={() => setShowReceipt(false)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showRecentReceipts && (
        <div className="modal-overlay">
          <div className="receipts-modal">
            <div className="modal-header">
              <h2>Today's Sales ({recentSales.length})</h2>
              <button
                className="close-btn"
                onClick={() => {
                  setShowRecentReceipts(false);
                  setSalesError(null);
                }}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="receipts-list">
                {loadingRecentSales ? (
                  <div className="loading-receipts">
                    <div className="loading-spinner">⏳</div>
                    <p>Loading sales records...</p>
                  </div>
                ) : salesError ? (
                  <div className="error-receipts">
                    <div className="error-icon">⚠️</div>
                    <p>Error loading sales: {salesError}</p>
                    <button onClick={fetchRecentSales} className="retry-btn">
                      Retry
                    </button>
                  </div>
                ) : recentSales.length === 0 ? (
                  <div className="empty-receipts">
                    <div className="empty-icon">📄</div>
                    <p>No sales recorded today</p>
                    <small>Complete a sale to see it here</small>
                  </div>
                ) : (
                  <>
                    <div className="sales-summary">
                      <div className="summary-card">
                        <div className="summary-label">Total Sales</div>
                        <div className="summary-value">
                          {recentSales
                            .reduce((sum, t) => sum + t.total, 0)
                            .toLocaleString()}{" "}
                          XAF
                        </div>
                      </div>
                      <div className="summary-card">
                        <div className="summary-label">Transactions</div>
                        <div className="summary-value">
                          {recentSales.length}
                        </div>
                      </div>
                      <div className="summary-card">
                        <div className="summary-label">Avg. Sale</div>
                        <div className="summary-value">
                          {recentSales.length > 0
                            ? (
                                recentSales.reduce(
                                  (sum, t) => sum + t.total,
                                  0,
                                ) / recentSales.length
                              ).toLocaleString()
                            : "0"}{" "}
                          XAF
                        </div>
                      </div>
                    </div>

                    <div className="sales-table-container">
                      <table className="sales-table">
                        <thead>
                          <tr>
                            <th>Time</th>
                            <th>Receipt #</th>
                            <th>Customer</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th>Payment</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentSales
                            .sort(
                              (a, b) =>
                                new Date(b.date).getTime() -
                                new Date(a.date).getTime(),
                            )
                            .map((sale) => (
                              <tr key={sale.id} className="sale-row">
                                <td className="sale-time">
                                  {new Date(sale.date).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </td>
                                <td className="sale-receipt">
                                  {sale.receiptNumber}
                                </td>
                                <td className="sale-customer">
                                  {sale.customerName}
                                </td>
                                <td className="sale-items">
                                  {sale.items.reduce(
                                    (sum, item) => sum + item.quantity,
                                    0,
                                  )}
                                </td>
                                <td className="sale-total">
                                  {sale.total.toLocaleString()} XAF
                                </td>
                                <td className="sale-payment">
                                  <span
                                    className={`payment-badge ${sale.paymentMethod}`}
                                  >
                                    {sale.paymentMethod.toUpperCase()}
                                  </span>
                                </td>
                                <td className="sale-actions">
                                  <button
                                    className="btn-view-details"
                                    onClick={() => {
                                      setCurrentTransaction(sale);
                                      setShowRecentReceipts(false);
                                      setShowReceipt(true);
                                    }}
                                  >
                                    View
                                  </button>
                                  <button
                                    className="btn-print-small"
                                    onClick={() => {
                                      setCurrentTransaction(sale);
                                      handlePrintReceipt();
                                    }}
                                  >
                                    Print
                                  </button>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showPendingSales && (
        <div className="modal-overlay">
          <div className="pending-modal">
            <div className="modal-header">
              <h2>Pending Sales ({pendingSales.length})</h2>
              <button
                className="close-btn"
                onClick={() => setShowPendingSales(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="pending-list">
                {pendingSales.map((pending) => (
                  <div key={pending.id} className="pending-item">
                    <div className="pending-header">
                      <div className="pending-number">
                        {pending.receiptNumber}
                      </div>
                      <div className="pending-date">
                        {new Date(pending.date).toLocaleDateString()}{" "}
                        {new Date(pending.date).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <div className="pending-body">
                      <div className="pending-info-row">
                        <span>Customer:</span>
                        <span>
                          {pending.customerName || "Walk-in Customer"}
                        </span>
                      </div>
                      <div className="pending-info-row">
                        <span>Items:</span>
                        <span>{pending.items.length}</span>
                      </div>
                      <div className="pending-info-row">
                        <span>Total:</span>
                        <span className="pending-total">
                          {pending.total.toLocaleString()} XAF
                        </span>
                      </div>
                      <div className="pending-items">
                        <strong>Items:</strong>
                        <div className="items-list">
                          {pending.items.map((item) => (
                            <div key={item.id} className="item-row">
                              <span>{item.name}</span>
                              <span>
                                {item.quantity} × {item.price.toLocaleString()}{" "}
                                XAF
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="pending-actions">
                      <button
                        className="btn-complete"
                        onClick={() => handleCompletePendingSale(pending)}
                      >
                        Complete Sale
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => {
                          if (window.confirm("Delete this pending sale?")) {
                            setPendingSales(
                              pendingSales.filter((p) => p.id !== pending.id),
                            );
                          }
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
                {pendingSales.length === 0 && (
                  <div className="empty-pending">
                    <div className="empty-icon">⏸️</div>
                    <p>No pending sales</p>
                    <small>Save a sale as pending to see it here</small>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MakeSalePage;
