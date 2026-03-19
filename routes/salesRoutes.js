import express from "express";
const router = express.Router();
import {
  createSale,
  getSales,
  getDailySummary,
  getReceipt,
  getSalesLast24h,
  getSalesByDateRange,
} from "../controllers/salesController.js";

import { protect, authorizeRoles } from "../Middleware/authMiddleware.js";

router.get("/:id", getSalesByDateRange);
/**
 * @swagger
 * tags:
 *   name: Sales
 *   description: Manage product sales, receipts, and daily summaries
 */

/**
 * @swagger
 * /sales:
 *   post:
 *     summary: Record a new sale
 *     description: Create a new sales record and update product stock. Accessible by admin, manager, superadmin and salesperson.
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               productId:
 *                 type: string
 *               quantitySold:
 *                 type: number
 *               totalAmount:
 *                 type: number
 *               paymentMethod:
 *                 type: string
 *                 enum: [cash, card, transfer]
 *             example:
 *               productId: "673020b4f8a21e5b6cb12345"
 *               quantitySold: 3
 *               totalAmount: 900
 *               paymentMethod: "cash"
 *     responses:
 *       201:
 *         description: Sale recorded successfully
 *       400:
 *         description: Invalid input data
 *       401:
 *         description: Unauthorized or missing token
 */
router.post(
  "/",
  protect,
  authorizeRoles("admin", "manager", "salesperson", "superadmin"),
  createSale
);

/**
 * @swagger
 * /sales/last-24h:
 *   get:
 *     summary: Get sales of the logged-in salesperson in the last 24 hours
 *     description: Retrieve all sales made by the logged-in salesperson within the past 24 hours.
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully retrieved sales
 *       401:
 *         description: Unauthorized
 */
router.get(
  "/last-24h",
  protect,
  authorizeRoles("salesperson", "admin", "manager", "superadmin"),
  getSalesLast24h
);

/**
 * @swagger
 * /sales:
 *   get:
 *     summary: Get all sales
 *     description: Retrieve all recorded sales. Only admin and manager can view all sales.
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully retrieved sales list
 *       401:
 *         description: Unauthorized access
 */
router.get(
  "/",
  protect,
  authorizeRoles("admin", "manager", "salesperson", "superadmin"),
  getSales
);

/**
 * @swagger
 * /sales/daily-summary:
 *   get:
 *     summary: Get daily sales summary
 *     description: Generate a summary of all sales for the current day. Only admin and manager can view this summary.
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Daily summary retrieved successfully
 *       401:
 *         description: Unauthorized access
 */
router.get(
  "/daily-summary",
  protect,
  authorizeRoles("admin", "manager", "superadmin"),
  getDailySummary
);

/**
 * @swagger
 * /sales/{id}/receipt:
 *   get:
 *     summary: Get a sale receipt
 *     description: Retrieve receipt details for a specific sale by ID. Accessible by admin, manager, or salesperson.
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Sale ID
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Sale receipt retrieved successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Sale not found
 */
router.get(
  "/:id/receipt",
  protect,
  authorizeRoles("admin", "manager", "salesperson", "superadmin"),
  getReceipt
);
router.get("/pending", protect, async (req, res) => {
  try {
    const { search, page = 1, limit = 10, status = "pending" } = req.query;

    const query = {
      soldBy: req.user._id,
      status: status,
    };

    // Add search functionality
    if (search) {
      query.$or = [
        { receiptNumber: { $regex: search, $options: "i" } },
        { customerName: { $regex: search, $options: "i" } },
        { customerPhone: { $regex: search, $options: "i" } },
        { "items.name": { $regex: search, $options: "i" } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Get pending sales with populated items
    const pendingSales = await Sale.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate("soldBy", "name email")
      .lean();

    // Get total count for pagination
    const total = await Sale.countDocuments(query);

    res.json({
      success: true,
      pendingSales,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    console.error("Get pending sales error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching pending sales",
    });
  }
});

// @route   PUT /api/sales/:id/complete
// @desc    Complete a pending sale
// @access  Private
router.put("/:id/complete", protect, async (req, res) => {
  try {
    const { paymentMethod = "cash" } = req.body;

    const sale = await Sale.findById(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    // Check if sale belongs to user
    if (sale.soldBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to complete this sale",
      });
    }

    // Check if sale is pending
    if (sale.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Sale is already ${sale.status}`,
      });
    }

    // Complete the sale
    sale.completeSale(paymentMethod, sale.total, req.user._id);

    // Update stock for each item
    for (const item of sale.items) {
      const product = await Product.findById(item.product);
      if (product) {
        product.stock -= item.quantity;
        product.sold += item.quantity;
        await product.save();
      }
    }

    await sale.save();

    res.json({
      success: true,
      message: "Sale completed successfully",
      sale,
    });
  } catch (error) {
    console.error("Complete sale error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while completing sale",
    });
  }
});

// @route   PUT /api/sales/:id/cancel
// @desc    Cancel a pending sale
// @access  Private
router.put("/:id/cancel", protect, async (req, res) => {
  try {
    const { reason } = req.body;

    const sale = await Sale.findById(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    // Check if sale belongs to user
    if (sale.soldBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to cancel this sale",
      });
    }

    // Check if sale is pending
    if (sale.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a ${sale.status} sale`,
      });
    }

    // Cancel the sale
    sale.cancelSale(reason || "No reason provided", req.user._id);

    await sale.save();

    res.json({
      success: true,
      message: "Sale cancelled successfully",
      sale,
    });
  } catch (error) {
    console.error("Cancel sale error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while cancelling sale",
    });
  }
});

// @route   POST /api/sales/:id/payment
// @desc    Add payment to pending sale
// @access  Private
router.post("/:id/payment", protect, async (req, res) => {
  try {
    const { amount, paymentMethod, transactionId } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid payment amount is required",
      });
    }

    const sale = await Sale.findById(req.params.id);

    if (!sale) {
      return res.status(404).json({
        success: false,
        message: "Sale not found",
      });
    }

    // Check if sale belongs to user
    if (sale.soldBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to add payment to this sale",
      });
    }

    // Check if sale is pending
    if (sale.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot add payment to a ${sale.status} sale`,
      });
    }

    // Check if payment amount is valid
    if (amount > sale.balance) {
      return res.status(400).json({
        success: false,
        message: `Payment amount cannot exceed balance of ${sale.balance}`,
      });
    }

    // Add payment
    sale.makePayment(amount, paymentMethod, transactionId);

    // If sale is now fully paid, deduct stock
    if (sale.status === "completed") {
      for (const item of sale.items) {
        const product = await Product.findById(item.product);
        if (product) {
          product.stock -= item.quantity;
          product.sold += item.quantity;
          await product.save();
        }
      }
    }

    await sale.save();

    res.json({
      success: true,
      message: "Payment processed successfully",
      sale,
    });
  } catch (error) {
    console.error("Add payment error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while processing payment",
    });
  }
});

// @route   GET /api/sales/pending/summary
// @desc    Get pending sales summary
// @access  Private
router.get("/pending/summary", protect, async (req, res) => {
  try {
    const pendingSales = await Sale.find({
      soldBy: req.user._id,
      status: "pending",
    });

    const summary = {
      totalPending: pendingSales.length,
      totalAmount: pendingSales.reduce((sum, sale) => sum + sale.total, 0),
      totalPaid: pendingSales.reduce((sum, sale) => sum + sale.amountPaid, 0),
      totalBalance: pendingSales.reduce((sum, sale) => sum + sale.balance, 0),
      overdue: pendingSales.filter(
        (sale) => sale.dueDate && new Date(sale.dueDate) < new Date()
      ).length,
    };

    res.json({
      success: true,
      summary,
    });
  } catch (error) {
    console.error("Pending summary error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching pending summary",
    });
  }
});

export default router;
