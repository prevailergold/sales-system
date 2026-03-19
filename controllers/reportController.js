import Sale from "../models/salesModel.js"; // 🔁 change name ONLY if yours differs

export const getDailyReport = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    const sales = await Sale.find({
      createdAt: { $gte: startOfDay, $lte: endOfDay },
    }).lean();

    let totalRevenue = 0;
    let totalItemsSold = 0;

    sales.forEach((sale) => {
      totalRevenue += sale.totalAmount || sale.total || 0;

      if (Array.isArray(sale.items)) {
        sale.items.forEach((item) => {
          totalItemsSold += Number(item.quantity || 0);
        });
      }
    });

    res.status(200).json({
      totalTransactions: sales.length,
      totalRevenue,
      totalItemsSold,
    });
  } catch (error) {
    console.error("Daily report error:", error);
    res.status(200).json({
      totalTransactions: 0,
      totalRevenue: 0,
      totalItemsSold: 0,
    });
  }
};
