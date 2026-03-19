// controllers/manager.controller.js
import { aggregate, find, findById } from "../models/Transaction";
import { find as _find, findById as _findById } from "../models/Product";
import { findById as __findById } from "../models/User";

class ManagerController {
  async getDashboardStats(req, res) {
    try {
      const { branchId } = req.user;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 7); // Last 7 days

      // Aggregate data for manager dashboard
      const [
        revenueStats,
        topProduct,
        recentTransactions,
        employeePerformance,
        lowStockItems,
      ] = await Promise.all([
        // Revenue calculation
        aggregate([
          {
            $match: {
              branchId,
              createdAt: { $gte: startDate },
              status: "completed",
            },
          },
          {
            $group: {
              _id: null,
              totalRevenue: { $sum: "$totalAmount" },
              avgTransaction: { $avg: "$totalAmount" },
              count: { $sum: 1 },
            },
          },
        ]),

        // Top selling product
        aggregate([
          { $match: { branchId, createdAt: { $gte: startDate } } },
          { $unwind: "$items" },
          {
            $group: {
              _id: "$items.productId",
              totalQuantity: { $sum: "$items.quantity" },
              totalRevenue: {
                $sum: { $multiply: ["$items.price", "$items.quantity"] },
              },
            },
          },
          { $sort: { totalQuantity: -1 } },
          { $limit: 1 },
        ]),

        // Recent transactions
        find({ branchId })
          .sort({ createdAt: -1 })
          .limit(10)
          .populate("employeeId", "name"),

        // Employee performance
        aggregate([
          {
            $match: {
              branchId,
              createdAt: { $gte: startDate },
            },
          },
          {
            $group: {
              _id: "$employeeId",
              totalSales: { $sum: "$totalAmount" },
              transactionCount: { $sum: 1 },
            },
          },
          { $sort: { totalSales: -1 } },
          { $limit: 5 },
        ]),

        // Low stock items
        _find({
          branchId,
          $expr: { $lt: ["$currentStock", "$reorderLevel"] },
        }).limit(5),
      ]);

      res.json({
        totalRevenue: revenueStats[0]?.totalRevenue || 0,
        avgTransactionValue: revenueStats[0]?.avgTransaction || 0,
        transactionCount: revenueStats[0]?.count || 0,
        topProduct: {
          id: topProduct[0]?._id,
          name: await this.getProductName(topProduct[0]?._id),
          quantity: topProduct[0]?.totalQuantity || 0,
          revenue: topProduct[0]?.totalRevenue || 0,
        },
        bestEmployee: await this.getTopEmployee(employeePerformance[0]),
        lowStockItems,
        recentTransactions,
      });
    } catch (error) {
      console.error("Manager dashboard error:", error);
      res.status(500).json({ error: "Failed to fetch dashboard data" });
    }
  }

  async getSalesData(req, res) {
    try {
      const { range } = req.query;
      const { branchId } = req.user;

      let groupBy;
      let dateFormat;

      switch (range) {
        case "daily":
          groupBy = { hour: { $hour: "$createdAt" } };
          dateFormat = "%H:00";
          break;
        case "weekly":
          groupBy = { dayOfWeek: { $dayOfWeek: "$createdAt" } };
          dateFormat = "%A";
          break;
        case "monthly":
          groupBy = { day: { $dayOfMonth: "$createdAt" } };
          dateFormat = "%Y-%m-%d";
          break;
      }

      const salesData = await aggregate([
        {
          $match: {
            branchId,
            createdAt: { $gte: this.getStartDate(range) },
          },
        },
        {
          $group: {
            _id: groupBy,
            revenue: { $sum: "$totalAmount" },
            transactions: { $sum: 1 },
            avgTicket: { $avg: "$totalAmount" },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      res.json(salesData);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch sales data" });
    }
  }

  async overrideDiscount(req, res) {
    try {
      const { transactionId, discountPercent } = req.body;
      const { role } = req.user;

      // Only managers and above can override discounts
      if (discountPercent > 30 && role !== "superadmin") {
        return res.status(403).json({
          error:
            "Discount exceeds manager limit. Requires superadmin approval.",
        });
      }

      const transaction = await findById(transactionId);

      if (!transaction) {
        return res.status(404).json({ error: "Transaction not found" });
      }

      // Apply discount and log the override
      transaction.discount = discountPercent;
      transaction.totalAmount *= 1 - discountPercent / 100;
      transaction.overrideLog = {
        by: req.user.id,
        role: req.user.role,
        timestamp: new Date(),
        originalAmount: transaction.totalAmount / (1 - discountPercent / 100),
      };

      await transaction.save();

      // Emit real-time update
      req.app
        .get("io")
        .to(`branch-${transaction.branchId}`)
        .emit("transactionUpdated", {
          transactionId,
          action: "discountOverride",
          by: req.user.id,
        });

      res.json({ success: true, transaction });
    } catch (error) {
      res.status(500).json({ error: "Failed to override discount" });
    }
  }

  // Helper methods
  getStartDate(range) {
    const now = new Date();
    switch (range) {
      case "daily":
        return new Date(now.setHours(0, 0, 0, 0));
      case "weekly":
        return new Date(now.setDate(now.getDate() - 7));
      case "monthly":
        return new Date(now.setMonth(now.getMonth() - 1));
      default:
        return new Date(now.setDate(now.getDate() - 7));
    }
  }

  async getProductName(productId) {
    const product = await _findById(productId);
    return product?.name || "Unknown Product";
  }

  async getTopEmployee(employeeData) {
    if (!employeeData) return { name: "N/A", sales: 0 };

    const employee = await __findById(employeeData._id);
    return {
      name: employee?.name || "Unknown",
      sales: employeeData.totalSales || 0,
    };
  }
}

export default new ManagerController();
