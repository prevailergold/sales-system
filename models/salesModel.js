import mongoose from "mongoose";

const saleItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  costPrice: {
    type: Number,
    required: true,
    min: 0,
  },
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  total: {
    type: Number,
    required: true,
    min: 0,
  },
  discount: {
    type: Number,
    default: 0,
    min: 0,
  },
  tax: {
    type: Number,
    default: 0,
    min: 0,
  },
  profit: {
    type: Number,
    default: 0,
  },
  returned: {
    type: Number,
    default: 0,
    min: 0,
  },
  returnedValue: {
    type: Number,
    default: 0,
    min: 0,
  },
});

const saleSchema = new mongoose.Schema(
  {
    // Items array for multiple products
    items: [saleItemSchema],

    // Totals
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    discount: {
      type: Number,
      default: 0,
      min: 0,
    },
    tax: {
      type: Number,
      default: 0,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },

    // Payment information
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    balance: {
      type: Number,
      default: 0,
    },
    change: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: ["cash", "card", "transfer", "mobile_money", "credit"],
      default: "cash",
    },
    transactionId: {
      type: String,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "partially_paid", "refunded"],
      default: "pending", // Changed from "paid" to "pending"
    },

    // Customer information
    customerName: {
      type: String,
      default: "Walk-in Customer",
    },
    customerPhone: String,
    customerEmail: String,
    customerAddress: String,

    // FIXED: Added receiptNumber field (was missing!)
    receiptNumber: {
      type: String,
      unique: true,
      sparse: true, // Allows null values
    },

    invoiceNumber: {
      type: String,
      unique: true,
      sparse: true,
    },
    status: {
      type: String,
      enum: [
        "pending",
        "completed",
        "cancelled",
        "refunded",
        "partially_refunded",
      ],
      default: "pending", // Changed from "completed" to "pending"
    },
    profit: {
      type: Number,
      default: 0,
    },
    notes: String,

    // Seller information
    soldBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recordedBy: {
      type: String,
      required: true,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
    },

    // Audit trail
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: Date, // Added for pending sales completion
    cancelledAt: Date,
    refundedAt: Date,
    completedBy: {
      // Added for tracking who completed the sale
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    refundedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    // Stock management tracking
    stockDeducted: {
      type: Boolean,
      default: false, // Changed from true to false (for pending sales)
    },

    // Delivery information (if applicable)
    deliveryRequired: {
      type: Boolean,
      default: false,
    },
    deliveryAddress: String,
    deliveryStatus: {
      type: String,
      enum: ["pending", "preparing", "on_the_way", "delivered", "cancelled"],
      default: "pending",
    },
    deliveryDate: Date,

    // Loyalty points
    loyaltyPointsEarned: {
      type: Number,
      default: 0,
    },
    loyaltyPointsRedeemed: {
      type: Number,
      default: 0,
    },

    // Pending sale specific fields
    dueDate: {
      // When payment is due for pending sales
      type: Date,
    },
    reminderSent: {
      // Track if payment reminder was sent
      type: Boolean,
      default: false,
    },
    nextReminderDate: {
      // Next reminder date for pending payment
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// FIXED: Improved receipt number generation with better error handling
saleSchema.pre("save", async function (next) {
  // Only generate receiptNumber if it's not set
  if (!this.receiptNumber) {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    const datePrefix = `${year}${month}${day}`;

    try {
      // Check if counters collection exists, if not create it
      const counterName = `sales_${datePrefix}`;

      // Use a safer approach - count existing sales for today
      const startOfDay = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate()
      );
      const endOfDay = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate() + 1
      );

      // Count sales created today
      const todaySalesCount = await mongoose.models.Sale.countDocuments({
        createdAt: { $gte: startOfDay, $lt: endOfDay },
      });

      const count = todaySalesCount + 1;

      // Use different prefix based on sale status
      const prefix = this.status === "pending" ? "PEND" : "SALE";
      this.receiptNumber = `${prefix}-${datePrefix}-${count
        .toString()
        .padStart(4, "0")}`;

      // Verify uniqueness by checking if this receipt number already exists
      const existingSale = await mongoose.models.Sale.findOne({
        receiptNumber: this.receiptNumber,
      });

      if (existingSale) {
        // If there's a collision (should be rare), append random characters
        const randomSuffix = Math.random()
          .toString(36)
          .substring(2, 6)
          .toUpperCase();
        this.receiptNumber = `${prefix}-${datePrefix}-${count
          .toString()
          .padStart(4, "0")}-${randomSuffix}`;
      }
    } catch (error) {
      console.error("Error generating receipt number:", error);
      // Fallback: use timestamp for uniqueness
      const timestamp = Date.now().toString().slice(-6);
      const prefix = this.status === "pending" ? "PEND" : "SALE";
      this.receiptNumber = `${prefix}-${datePrefix}-${timestamp}`;
    }
  }

  // Generate invoice number for high-value sales
  if (!this.invoiceNumber && this.total >= 1000) {
    try {
      const count = await mongoose.models.Sale.countDocuments({
        invoiceNumber: { $exists: true },
      });
      this.invoiceNumber = `INV-${new Date().getFullYear()}-${(count + 1)
        .toString()
        .padStart(6, "0")}`;
    } catch (error) {
      console.error("Error generating invoice number:", error);
    }
  }

  // Update timestamps
  if (this.isModified()) {
    this.updatedAt = new Date();
  }

  // Set completion/cancellation/refund timestamps
  if (this.isModified("status")) {
    if (this.status === "completed" && !this.completedAt) {
      this.completedAt = new Date();
    }
    if (this.status === "cancelled" && !this.cancelledAt) {
      this.cancelledAt = new Date();
    }
    if (
      (this.status === "refunded" || this.status === "partially_refunded") &&
      !this.refundedAt
    ) {
      this.refundedAt = new Date();
    }
  }

  // Calculate balance for pending/partial payments
  if (this.isModified("amountPaid") || this.isModified("total")) {
    this.balance = this.total - this.amountPaid;

    // Update payment status based on amount paid
    if (this.amountPaid === 0) {
      this.paymentStatus = "pending";
    } else if (this.amountPaid < this.total) {
      this.paymentStatus = "partially_paid";
    } else if (this.amountPaid >= this.total) {
      this.paymentStatus = "paid";
      this.change = this.amountPaid - this.total;
    }
  }

  next();
});

// Virtual for total items
saleSchema.virtual("totalItems").get(function () {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

// Virtual for returned items
saleSchema.virtual("returnedItems").get(function () {
  return this.items.reduce((sum, item) => sum + (item.returned || 0), 0);
});

// Virtual for net total (after returns)
saleSchema.virtual("netTotal").get(function () {
  const returnedAmount = this.items.reduce(
    (sum, item) => sum + (item.returnedValue || 0),
    0
  );
  return this.total - returnedAmount;
});

// Virtual for profit after returns
saleSchema.virtual("netProfit").get(function () {
  const returnedProfit = this.items.reduce((sum, item) => {
    if (item.returned > 0) {
      const profitPerUnit = item.profit / item.quantity;
      return sum + profitPerUnit * item.returned;
    }
    return sum;
  }, 0);
  return this.profit - returnedProfit;
});

// Virtual for sale duration (if applicable)
saleSchema.virtual("saleDuration").get(function () {
  if (this.createdAt && this.updatedAt) {
    return this.updatedAt.getTime() - this.createdAt.getTime();
  }
  return 0;
});

// Virtual for days pending
saleSchema.virtual("daysPending").get(function () {
  if (this.status === "pending" && this.createdAt) {
    const now = new Date();
    const created = new Date(this.createdAt);
    const diffTime = Math.abs(now - created);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  return 0;
});

// Virtual for payment overdue
saleSchema.virtual("isOverdue").get(function () {
  if (this.status === "pending" && this.dueDate) {
    const now = new Date();
    const due = new Date(this.dueDate);
    return now > due;
  }
  return false;
});

// Method to add an item to the sale
saleSchema.methods.addItem = function (product, quantity, price) {
  const itemTotal = price * quantity;
  const costPrice = product.costPrice || 0;
  const profit = (price - costPrice) * quantity;

  this.items.push({
    product: product._id,
    name: product.name,
    price: price,
    costPrice: costPrice,
    quantity: quantity,
    total: itemTotal,
    profit: profit,
  });

  // Recalculate totals
  this.recalculateTotals();
};

// Method to remove an item
saleSchema.methods.removeItem = function (itemId) {
  const itemIndex = this.items.findIndex(
    (item) => item._id.toString() === itemId
  );
  if (itemIndex > -1) {
    this.items.splice(itemIndex, 1);
    this.recalculateTotals();
    return true;
  }
  return false;
};

// Method to update item quantity
saleSchema.methods.updateItemQuantity = function (itemId, newQuantity) {
  const item = this.items.id(itemId);
  if (item && newQuantity > 0) {
    item.quantity = newQuantity;
    item.total = item.price * newQuantity;
    item.profit = (item.price - item.costPrice) * newQuantity;
    this.recalculateTotals();
    return true;
  }
  return false;
};

// Method to recalculate all totals
saleSchema.methods.recalculateTotals = function () {
  this.subtotal = this.items.reduce((sum, item) => sum + item.total, 0);
  this.total = this.subtotal - this.discount + this.tax;
  this.profit = this.items.reduce((sum, item) => sum + item.profit, 0);

  // Calculate change if amountPaid is set
  if (this.amountPaid) {
    this.change = Math.max(0, this.amountPaid - this.total);
    this.balance = Math.max(0, this.total - this.amountPaid);
  }
};

// Method to process return for an item
saleSchema.methods.processReturn = function (itemId, returnQuantity, reason) {
  const item = this.items.id(itemId);
  if (!item || returnQuantity <= 0 || returnQuantity > item.quantity) {
    return false;
  }

  item.returned = (item.returned || 0) + returnQuantity;
  item.returnedValue = (item.returnedValue || 0) + returnQuantity * item.price;

  // Update sale status if items are returned
  const totalItems = this.totalItems;
  const returnedItems = this.returnedItems;

  if (returnedItems >= totalItems) {
    this.status = "refunded";
    this.refundedAt = new Date();
  } else if (returnedItems > 0) {
    this.status = "partially_refunded";
  }

  this.notes = this.notes
    ? `${this.notes}\nReturn: ${reason}`
    : `Return: ${reason}`;
  return true;
};

// NEW: Method to complete a pending sale
saleSchema.methods.completeSale = function (paymentMethod, amountPaid, userId) {
  this.status = "completed";
  this.paymentStatus = "paid";
  this.paymentMethod = paymentMethod;
  this.amountPaid = amountPaid;
  this.completedAt = new Date();
  this.completedBy = userId;

  // Update receipt number to completed format
  if (this.receiptNumber && this.receiptNumber.startsWith("PEND-")) {
    this.receiptNumber = this.receiptNumber.replace("PEND-", "SALE-");
  }

  // Calculate change
  this.change = Math.max(0, amountPaid - this.total);
  this.balance = 0;

  // Mark stock as deducted
  this.stockDeducted = true;

  return this;
};

// NEW: Method to cancel a pending sale
saleSchema.methods.cancelSale = function (reason, userId) {
  this.status = "cancelled";
  this.cancelledAt = new Date();
  this.cancelledBy = userId;

  // Add cancellation reason to notes
  this.notes = this.notes
    ? `${this.notes}\nCancelled: ${reason}`
    : `Cancelled: ${reason}`;

  // Refund any partial payments
  if (this.amountPaid > 0) {
    this.paymentStatus = "refunded";
    this.refundedAt = new Date();
  }

  return this;
};

// NEW: Method to make partial payment on pending sale
saleSchema.methods.makePayment = function (
  amount,
  paymentMethod,
  transactionId
) {
  this.amountPaid = (this.amountPaid || 0) + amount;
  this.paymentMethod = paymentMethod;
  this.transactionId = transactionId;

  // Update payment status
  if (this.amountPaid >= this.total) {
    this.paymentStatus = "paid";
    this.status = "completed";
    this.completedAt = new Date();
    this.change = this.amountPaid - this.total;
  } else if (this.amountPaid > 0) {
    this.paymentStatus = "partially_paid";
  }

  this.balance = this.total - this.amountPaid;

  return this;
};

// Method to calculate loyalty points
saleSchema.methods.calculateLoyaltyPoints = function () {
  // Example: 1 point for every 100 currency units
  const pointsPerUnit = 1;
  const currencyPerPoint = 100;
  this.loyaltyPointsEarned =
    Math.floor(this.total / currencyPerPoint) * pointsPerUnit;
  return this.loyaltyPointsEarned;
};

// Static method to get sales summary
saleSchema.statics.getSalesSummary = async function (
  startDate,
  endDate,
  userId = null
) {
  const match = {
    createdAt: { $gte: startDate, $lte: endDate },
    status: { $in: ["completed", "partially_refunded"] },
  };

  if (userId) {
    match.soldBy = userId;
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalSales: { $sum: 1 },
        totalRevenue: { $sum: "$total" },
        totalProfit: { $sum: "$profit" },
        totalItems: { $sum: { $sum: "$items.quantity" } },
        avgSaleValue: { $avg: "$total" },
        maxSaleValue: { $max: "$total" },
        minSaleValue: { $min: "$total" },
      },
    },
  ]);
};

// NEW: Static method to get pending sales summary
saleSchema.statics.getPendingSalesSummary = async function (userId = null) {
  const match = {
    status: "pending",
  };

  if (userId) {
    match.soldBy = userId;
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        count: { $sum: 1 },
        totalAmount: { $sum: "$total" },
        totalPaid: { $sum: "$amountPaid" },
        totalBalance: { $sum: "$balance" },
        avgSaleValue: { $avg: "$total" },
      },
    },
  ]);
};

// Static method to get top selling products
saleSchema.statics.getTopSellingProducts = async function (
  startDate,
  endDate,
  limit = 10
) {
  return this.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        status: { $in: ["completed", "partially_refunded"] },
      },
    },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product",
        productName: { $first: "$items.name" },
        totalQuantity: { $sum: "$items.quantity" },
        totalRevenue: { $sum: "$items.total" },
        totalProfit: { $sum: "$items.profit" },
        avgPrice: { $avg: "$items.price" },
      },
    },
    { $sort: { totalQuantity: -1 } },
    { $limit: limit },
  ]);
};

// NEW: Static method to find overdue pending sales
saleSchema.statics.findOverduePendingSales = async function (userId = null) {
  const now = new Date();
  const match = {
    status: "pending",
    dueDate: { $lt: now },
  };

  if (userId) {
    match.soldBy = userId;
  }

  return this.find(match)
    .sort({ dueDate: 1 })
    .populate("soldBy", "name email")
    .lean();
};

// NEW: Static method to get sales by status
saleSchema.statics.getSalesByStatus = async function (
  status,
  userId = null,
  page = 1,
  limit = 10
) {
  const match = { status };

  if (userId) {
    match.soldBy = userId;
  }

  const skip = (page - 1) * limit;

  const [sales, total] = await Promise.all([
    this.find(match)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("soldBy", "name email")
      .lean(),
    this.countDocuments(match),
  ]);

  return {
    sales,
    total,
    page,
    pages: Math.ceil(total / limit),
  };
};

// Indexes for better query performance
saleSchema.index({ receiptNumber: 1 }, { unique: true, sparse: true });
saleSchema.index({ createdAt: -1 });
saleSchema.index({ status: 1 });
saleSchema.index({ recordedBy: 1, createdAt: -1 });
saleSchema.index({ soldBy: 1, createdAt: -1 });
saleSchema.index({ customerName: 1, createdAt: -1 });
saleSchema.index({ paymentMethod: 1, createdAt: -1 });
saleSchema.index({ total: 1, createdAt: -1 });
saleSchema.index({ "items.product": 1, createdAt: -1 });

// NEW: Indexes for pending sales optimization
saleSchema.index({ status: 1, dueDate: 1 });
saleSchema.index({ status: 1, soldBy: 1, createdAt: -1 });
saleSchema.index({ status: 1, paymentStatus: 1 });
saleSchema.index({ dueDate: 1, status: 1 });

// Compound indexes for common queries
saleSchema.index({ status: 1, createdAt: -1 });
saleSchema.index({ soldBy: 1, status: 1, createdAt: -1 });
saleSchema.index({ customerName: 1, status: 1, createdAt: -1 });

const Sale = mongoose.model("Sale", saleSchema);

export default Sale;
