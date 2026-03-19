// controllers/salesController.js
import asyncHandler from "express-async-handler";
import Sale from "../models/salesModel.js";
import Product from "../models/productModel.js";

// CREATE SALE - Supports both single and multiple products
export const createSale = asyncHandler(async (req, res) => {
  const {
    items,
    discount = 0,
    tax = 0,
    amountPaid,
    paymentMethod = "cash",
    customerName = "Walk-in Customer",
    customerPhone = "",
    customerEmail = "",
    status = "completed",
  } = req.body;

  // Validate items
  if (!items || !Array.isArray(items) || items.length === 0) {
    res.status(400);
    throw new Error("No items in the sale");
  }

  // Validate each item
  for (const item of items) {
    if (!item.productId || !item.quantity) {
      res.status(400);
      throw new Error("Each item must have productId and quantity");
    }
    if (item.quantity <= 0) {
      res.status(400);
      throw new Error(`Invalid quantity for product ${item.productId}`);
    }
  }

  // Calculate totals and validate stock
  let subtotal = 0;
  let totalProfit = 0;
  const saleItems = [];
  const productsToUpdate = [];

  for (const item of items) {
    // Get product details
    const product = await Product.findById(item.productId);

    if (!product) {
      res.status(404);
      throw new Error(`Product not found: ${item.productId}`);
    }

    // Check stock for completed sales
    if (status === "completed" && product.stock < item.quantity) {
      res.status(400);
      throw new Error(
        `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}`
      );
    }

    // Calculate item totals
    const itemPrice = item.price || product.sellingPrice;
    const itemCostPrice = product.costPrice;
    const itemTotal = itemPrice * item.quantity;
    const itemProfit = (itemPrice - itemCostPrice) * item.quantity;

    subtotal += itemTotal;
    totalProfit += itemProfit;

    // Prepare sale item
    saleItems.push({
      product: item.productId,
      name: product.name,
      price: itemPrice,
      costPrice: itemCostPrice,
      quantity: item.quantity,
      total: itemTotal,
      discount: item.discount || 0,
      tax: item.tax || 0,
      profit: itemProfit,
    });

    productsToUpdate.push({
      product,
      quantity: item.quantity,
    });
  }

  const totalDiscount = discount;
  const totalTax = tax;
  const totalAmount = subtotal - totalDiscount + totalTax;
  const change = amountPaid - totalAmount;

  if (change < 0) {
    res.status(400);
    throw new Error(
      `Insufficient payment. Total: ${totalAmount}, Paid: ${amountPaid}`
    );
  }

  if (status === "completed") {
    for (const { product, quantity } of productsToUpdate) {
      // Update stock directly
      product.stock -= quantity;
      await product.save();
    }
  }

  // Create the sale record
  const sale = await Sale.create({
    items: saleItems,
    subtotal,
    discount: totalDiscount,
    tax: totalTax,
    total: totalAmount,
    amountPaid,
    change,
    paymentMethod,
    customerName,
    customerPhone,
    customerEmail,
    status,
    profit: totalProfit,
    soldBy: req.user.id,
    recordedBy: req.user.name,
  });

  // Populate product details in response
  const populatedSale = await Sale.findById(sale._id).populate(
    "items.product",
    "name category sellingPrice stock"
  );

  res.status(201).json({
    success: true,
    message: "Sale completed successfully",
    data: {
      sale: populatedSale,
      receipt: {
        receiptNumber: populatedSale.receiptNumber,
        date: populatedSale.createdAt,
        customer: populatedSale.customerName,
        items: populatedSale.items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          total: item.total,
        })),
        subtotal: populatedSale.subtotal,
        discount: populatedSale.discount,
        tax: populatedSale.tax,
        total: populatedSale.total,
        amountPaid: populatedSale.amountPaid,
        change: populatedSale.change,
        paymentMethod: populatedSale.paymentMethod,
      },
    },
  });
});

// GET ALL SALES
export const getSales = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    startDate,
    endDate,
    status,
    customerName,
  } = req.query;

  const query = {};

  // Date filter
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      query.createdAt.$lte = end;
    }
  }

  // Status filter
  if (status) {
    query.status = status;
  }

  // Customer name filter
  if (customerName) {
    query.customerName = { $regex: customerName, $options: "i" };
  }

  // Calculate pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [sales, total] = await Promise.all([
    Sale.find(query)
      .populate("items.product", "name category sellingPrice")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Sale.countDocuments(query),
  ]);

  // Calculate summary
  const summary = await Sale.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        totalSales: { $sum: "$total" },
        totalProfit: { $sum: "$profit" },
        totalItems: { $sum: { $sum: "$items.quantity" } },
      },
    },
  ]);

  res.json({
    success: true,
    data: sales,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / limit),
    },
    summary: summary[0] || {
      totalSales: 0,
      totalProfit: 0,
      totalItems: 0,
    },
  });
});

// GET SALE BY ID
export const getSaleById = asyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id)
    .populate("items.product", "name category sellingPrice costPrice")
    .populate("soldBy", "name email");

  if (!sale) {
    res.status(404);
    throw new Error("Sale not found");
  }

  res.json({
    success: true,
    data: sale,
  });
});

// GET DAILY SUMMARY
export const getDailySummary = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const query = {
    createdAt: { $gte: today, $lt: tomorrow },
    status: "completed",
  };

  const userName = req.user.name;

  // Get all sales for today
  const sales = await Sale.find(query).populate(
    "items.product",
    "name costPrice sellingPrice"
  );

  // Filter user's sales
  const userSales = sales.filter((sale) => sale.recordedBy === userName);

  // Calculate user summary
  const userSummary = {
    totalSales: userSales.reduce((sum, sale) => sum + sale.total, 0),
    totalProfit: userSales.reduce((sum, sale) => sum + (sale.profit || 0), 0),
    totalItems: userSales.reduce(
      (sum, sale) =>
        sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
      0
    ),
    transactionCount: userSales.length,
  };

  // Calculate general summary
  const generalSummary = {
    totalSales: sales.reduce((sum, sale) => sum + sale.total, 0),
    totalProfit: sales.reduce((sum, sale) => sum + (sale.profit || 0), 0),
    totalItems: sales.reduce(
      (sum, sale) =>
        sum + sale.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
      0
    ),
    transactionCount: sales.length,
  };

  res.json({
    success: true,
    summary: {
      user: userSummary,
      general: generalSummary,
    },
    recentSales: sales.slice(0, 10).map((sale) => ({
      receiptNumber: sale.receiptNumber,
      total: sale.total,
      items: sale.items.length,
      customer: sale.customerName,
      time: sale.createdAt,
    })),
  });
});

// GET RECEIPT
export const getReceipt = asyncHandler(async (req, res) => {
  const sale = await Sale.findById(req.params.id)
    .populate("items.product", "name sellingPrice category")
    .populate("soldBy", "name");

  if (!sale) {
    res.status(404);
    throw new Error("Sale not found");
  }

  res.json({
    success: true,
    receipt: {
      receiptNumber: sale.receiptNumber,
      date: sale.createdAt,
      time: sale.createdAt.toLocaleTimeString(),
      customer: {
        name: sale.customerName,
        phone: sale.customerPhone,
        email: sale.customerEmail,
      },
      items: sale.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        total: item.total,
        discount: item.discount,
        tax: item.tax,
      })),
      summary: {
        subtotal: sale.subtotal,
        discount: sale.discount,
        tax: sale.tax,
        total: sale.total,
        amountPaid: sale.amountPaid,
        change: sale.change,
      },
      payment: {
        method: sale.paymentMethod,
        status: sale.status,
      },
      seller: sale.recordedBy || sale.soldBy?.name,
    },
  });
});

// UPDATE SALE STATUS
export const updateSaleStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, reason } = req.body;

  const sale = await Sale.findById(id);
  if (!sale) {
    res.status(404);
    throw new Error("Sale not found");
  }

  // Handle status changes
  if (sale.status === "completed" && status === "cancelled") {
    // Restore stock
    for (const item of sale.items) {
      const product = await Product.findById(item.product);
      if (product) {
        await product.updateStock(item.quantity, "add");
      }
    }
    sale.status = "cancelled";
    sale.notes = sale.notes
      ? `${sale.notes}\nCancelled: ${reason}`
      : `Cancelled: ${reason}`;
  } else if (sale.status === "pending" && status === "completed") {
    // Deduct stock
    for (const item of sale.items) {
      const product = await Product.findById(item.product);
      if (product) {
        if (product.stock < item.quantity) {
          res.status(400);
          throw new Error(
            `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${item.quantity}`
          );
        }
        await product.updateStock(item.quantity, "deduct");
      }
    }
    sale.status = "completed";
  } else {
    sale.status = status;
    if (reason) {
      sale.notes = sale.notes ? `${sale.notes}\n${reason}` : reason;
    }
  }

  const updatedSale = await sale.save();

  res.json({
    success: true,
    message: `Sale status updated to ${status}`,
    data: updatedSale,
  });
});

// DELETE SALE
export const deleteSale = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { restoreStock = true } = req.body;

  const sale = await Sale.findById(id);
  if (!sale) {
    res.status(404);
    throw new Error("Sale not found");
  }

  // Restore stock if sale was completed
  if (restoreStock && sale.status === "completed") {
    for (const item of sale.items) {
      const product = await Product.findById(item.product);
      if (product) {
        await product.updateStock(item.quantity, "add");
      }
    }
  }

  await sale.deleteOne();

  res.json({
    success: true,
    message: "Sale deleted successfully",
    restoredStock: restoreStock && sale.status === "completed",
  });
});

// PROCESS RETURN/REFUND
export const processReturn = asyncHandler(async (req, res) => {
  const { saleId, items, reason } = req.body;

  const sale = await Sale.findById(saleId);
  if (!sale) {
    res.status(404);
    throw new Error("Sale not found");
  }

  if (sale.status !== "completed") {
    res.status(400);
    throw new Error("Only completed sales can be returned");
  }

  // Process each returned item
  for (const returnItem of items) {
    const saleItem = sale.items.id(returnItem.itemId);

    if (saleItem) {
      const returnQuantity = Math.min(returnItem.quantity, saleItem.quantity);

      if (returnQuantity > 0) {
        // Restore stock
        const product = await Product.findById(saleItem.product);
        if (product) {
          await product.updateStock(returnQuantity, "add");
        }

        // Update sale item
        saleItem.returned = (saleItem.returned || 0) + returnQuantity;
        saleItem.returnedValue =
          (saleItem.returnedValue || 0) + returnQuantity * saleItem.price;
      }
    }
  }

  // Update sale status if all items are returned
  const totalItems = sale.items.reduce((sum, item) => sum + item.quantity, 0);
  const totalReturned = sale.items.reduce(
    (sum, item) => sum + (item.returned || 0),
    0
  );

  if (totalReturned >= totalItems) {
    sale.status = "refunded";
  }

  sale.notes = sale.notes
    ? `${sale.notes}\nReturn processed: ${reason}`
    : `Return processed: ${reason}`;

  await sale.save();

  res.json({
    success: true,
    message: "Return processed successfully",
    data: sale,
  });
});

// GET SALES REPORT
export const getSalesReport = asyncHandler(async (req, res) => {
  const { period = "today", startDate, endDate } = req.query;

  let dateFilter = {};
  const now = new Date();

  switch (period) {
    case "today":
      const todayStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      );
      dateFilter = { createdAt: { $gte: todayStart } };
      break;
    case "yesterday":
      const yesterdayStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 1
      );
      const yesterdayEnd = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      );
      dateFilter = { createdAt: { $gte: yesterdayStart, $lt: yesterdayEnd } };
      break;
    case "week":
      const weekStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 7
      );
      dateFilter = { createdAt: { $gte: weekStart } };
      break;
    case "month":
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      dateFilter = { createdAt: { $gte: monthStart } };
      break;
    case "custom":
      if (startDate && endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter = {
          createdAt: {
            $gte: new Date(startDate),
            $lte: end,
          },
        };
      }
      break;
  }

  // Add status filter for completed sales only
  dateFilter.status = "completed";

  const report = await Sale.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: null,
        totalSales: { $sum: 1 },
        totalRevenue: { $sum: "$total" },
        totalProfit: { $sum: "$profit" },
        totalItems: { $sum: { $sum: "$items.quantity" } },
        avgSaleValue: { $avg: "$total" },
      },
    },
  ]);

  // Get top selling products
  const topProducts = await Sale.aggregate([
    { $match: dateFilter },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product",
        productName: { $first: "$items.name" },
        totalQuantity: { $sum: "$items.quantity" },
        totalRevenue: { $sum: "$items.total" },
        totalProfit: {
          $sum: {
            $multiply: [
              "$items.quantity",
              { $subtract: ["$items.price", "$items.costPrice"] },
            ],
          },
        },
      },
    },
    { $sort: { totalQuantity: -1 } },
    { $limit: 10 },
  ]);

  // Get sales by payment method
  const salesByPayment = await Sale.aggregate([
    { $match: dateFilter },
    {
      $group: {
        _id: "$paymentMethod",
        count: { $sum: 1 },
        total: { $sum: "$total" },
      },
    },
  ]);

  res.json({
    success: true,
    data: {
      summary: report[0] || {
        totalSales: 0,
        totalRevenue: 0,
        totalProfit: 0,
        totalItems: 0,
        avgSaleValue: 0,
      },
      topProducts,
      salesByPayment,
      period,
    },
  });
});

// GET SALES FROM LAST 24 HOURS (AUTO)
export const getSalesLast24h = asyncHandler(async (req, res) => {
  const now = new Date();
  const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const sales = await Sale.find({
    createdAt: {
      $gte: twentyFourHoursAgo,
      $lte: now,
    },
    soldBy: req.user.id,
    status: "completed",
  })
    .populate("items.product", "name category sellingPrice")
    .sort({ createdAt: -1 });

  const summary = sales.reduce(
    (acc, sale) => {
      acc.totalSales += sale.total || 0;
      acc.totalProfit += sale.profit || 0;
      acc.totalItems += sale.items.reduce(
        (sum, item) => sum + (item.quantity || 0),
        0
      );
      return acc;
    },
    { totalSales: 0, totalProfit: 0, totalItems: 0 }
  );

  res.status(200).json({
    success: true,
    count: sales.length,
    data: sales,
    summary,
    timeRange: {
      from: twentyFourHoursAgo,
      to: now,
    },
  });
});

export const getSalesByDateRange = asyncHandler(async (req, res) => {
  const {
    period = "week",
    startDate: customStart,
    endDate: customEnd,
  } = req.query;
  const now = new Date();

  let start, end;

  switch (period.toLowerCase()) {
    case "today":
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      break;

    case "yesterday":
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;

    case "week":
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      break;

    case "month":
      start = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      break;

    case "lastmonth":
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0);
      break;

    case "thismonth":
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      break;

    case "year":
      start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      break;

    case "custom":
      if (!customStart || !customEnd) {
        res.status(400);
        throw new Error(
          "For custom period, please provide both startDate and endDate"
        );
      }
      start = new Date(customStart);
      end = new Date(customEnd);
      break;

    default:
      // Default to last 7 days
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
      end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  }

  // Set end time to end of day
  end.setHours(23, 59, 59, 999);

  const query = {
    createdAt: { $gte: start, $lte: end },
    status: "completed",
  };

  const [sales, summary] = await Promise.all([
    Sale.find(query)
      .populate("items.product", "name category sellingPrice")
      .populate("soldBy", "name email")
      .sort({ createdAt: -1 }),

    Sale.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$total" },
          totalProfit: { $sum: "$profit" },
          totalTransactions: { $sum: 1 },
          totalItems: { $sum: { $sum: "$items.quantity" } },
          avgSaleValue: { $avg: "$total" },
          maxSaleValue: { $max: "$total" },
          minSaleValue: { $min: "$total" },
        },
      },
    ]),
  ]);

  // Daily breakdown for the period
  const dailyBreakdown = await Sale.aggregate([
    { $match: query },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
        },
        date: { $first: "$createdAt" },
        totalSales: { $sum: "$total" },
        totalProfit: { $sum: "$profit" },
        transactionCount: { $sum: 1 },
        totalItems: { $sum: { $sum: "$items.quantity" } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Top selling products for the period
  const topProducts = await Sale.aggregate([
    { $match: query },
    { $unwind: "$items" },
    {
      $group: {
        _id: "$items.product",
        productName: { $first: "$items.name" },
        totalQuantity: { $sum: "$items.quantity" },
        totalRevenue: { $sum: "$items.total" },
        totalProfit: {
          $sum: {
            $multiply: [
              "$items.quantity",
              { $subtract: ["$items.price", "$items.costPrice"] },
            ],
          },
        },
      },
    },
    { $sort: { totalQuantity: -1 } },
    { $limit: 5 },
  ]);

  res.json({
    success: true,
    data: {
      sales,
      summary: summary[0] || {
        totalSales: 0,
        totalProfit: 0,
        totalTransactions: 0,
        totalItems: 0,
        avgSaleValue: 0,
        maxSaleValue: 0,
        minSaleValue: 0,
      },
      analytics: {
        dailyBreakdown,
        topProducts,
        salesByPaymentMethod: sales.reduce((acc, sale) => {
          const method = sale.paymentMethod || "cash";
          acc[method] = (acc[method] || 0) + sale.total;
          return acc;
        }, {}),
      },
      period: {
        type: period,
        start: start.toISOString().split("T")[0],
        end: end.toISOString().split("T")[0],
        days: Math.ceil((end - start) / (1000 * 60 * 60 * 24)),
      },
    },
  });
});
// Export SalesController class (if needed for other parts of your app)
export class SalesController {
  // You can add any additional static methods here if needed
}
