import Sale from "../models/saleModel.js";

export const generateSaleNumber = async () => {
  const currentYear = new Date().getFullYear();
  const prefix = `SALE-${currentYear}-`;

  const lastSale = await Sale.findOne({ saleNumber: new RegExp(`^${prefix}`) })
    .sort({ saleNumber: -1 })
    .exec();

  let sequence = 1;
  if (lastSale && lastSale.saleNumber) {
    const lastSequence = parseInt(lastSale.saleNumber.split("-").pop(), 10);
    sequence = lastSequence + 1;
  }

  return `${prefix}${sequence.toString().padStart(5, "0")}`;
};

export const generateTransactionId = () => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `TXN-${timestamp}-${random}`;
};
