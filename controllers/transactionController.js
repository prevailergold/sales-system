import Sale from "../models/salesModel.js";

export const getRecentTransactions = async (req, res) => {
  try {
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const receipts = await Sale.find({
      createdAt: { $gte: last24h }
    })
      .sort({ createdAt: -1 })
      .limit(20);

    res.json(receipts);
  } catch (err) {
    console.log("Error loading recent txns:", err);
    res.status(500).json({ message: "Server error" });
  }
};
