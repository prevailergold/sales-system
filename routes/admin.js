import express from "express";
import { protect, superadmin } from "../Middleware/authMiddleware.js";
import Product from "../models/productModel.js";
import Sale from "../models/salesModel.js";
import User from "../models/userModel.js";

const router = express.Router();

// All admin routes require superadmin role
router.use(protect);
router.use(superadmin);

// Get admin dashboard stats - MAKE SURE THIS IS A FUNCTION
router.get("/dashboard", async (req, res) => {
  try {
    const totalProducts = await Product.countDocuments();

    // Get low stock products - FIXED THIS LINE
    const lowStockProducts = await Product.countDocuments({
      $expr: { $lte: ["$stock", "$minStockLevel"] },
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todaySales = await Sale.find({
      createdAt: { $gte: today },
    });

    const todayRevenue = todaySales.reduce(
      (sum, sale) => sum + (sale.totalAmount || 0),
      0
    );
    const todayProfit = todaySales.reduce(
      (sum, sale) => sum + (sale.profit || 0),
      0
    );

    const allSales = await Sale.find();
    const totalRevenue = allSales.reduce(
      (sum, sale) => sum + (sale.totalAmount || 0),
      0
    );
    const totalProfit = allSales.reduce(
      (sum, sale) => sum + (sale.profit || 0),
      0
    );
    const totalOrders = await Sale.countDocuments();
    const totalCustomers = await User.countDocuments({ role: "customer" });

    res.json({
      success: true,
      data: {
        totalRevenue,
        totalProfit,
        totalProducts,
        lowStockProducts,
        expiredProducts: 0,
        todayRevenue,
        todayProfit,
        totalSalesToday: todaySales.length,
        averageSaleValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
        totalCustomers,
        totalOrders,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
});

// Get all products (admin only) - MAKE SURE THIS IS A FUNCTION
router.get("/products", async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json({ success: true, data: products });
  } catch (error) {
    console.error("Products error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching products",
    });
  }
});

// Get daily profits - MAKE SURE THIS IS A FUNCTION
router.get("/daily-profits", async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const date = new Date();
    date.setDate(date.getDate() - days);

    const sales = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: date },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          profit: { $sum: "$profit" },
          revenue: { $sum: "$totalAmount" },
          salesCount: { $sum: 1 },
        },
      },
      {
        $sort: { _id: 1 },
      },
      {
        $project: {
          date: "$_id",
          profit: 1,
          revenue: 1,
          salesCount: 1,
          _id: 0,
        },
      },
    ]);

    res.json({ success: true, data: sales });
  } catch (error) {
    console.error("Daily profits error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching daily profits",
    });
  }
});

// Get product performance - MAKE SURE THIS IS A FUNCTION
router.get("/product-performance", async (req, res) => {
  try {
    const sales = await Sale.aggregate([
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.productId",
          name: { $first: "$items.name" },
          sales: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
          profit: {
            $sum: {
              $multiply: [
                "$items.quantity",
                { $subtract: ["$items.price", "$items.costPrice"] },
              ],
            },
          },
        },
      },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      {
        $unwind: "$product",
      },
      {
        $project: {
          productId: "$_id",
          name: 1,
          sales: 1,
          revenue: 1,
          profit: 1,
          stockLeft: "$product.stock",
        },
      },
      { $sort: { revenue: -1 } },
    ]);

    res.json({ success: true, data: sales });
  } catch (error) {
    console.error("Product performance error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching product performance",
    });
  }
});

export default router;
