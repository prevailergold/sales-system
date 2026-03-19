import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    id: String,
    date: Date,
    items: [
      {
        id: String,
        productId: String,
        name: String,
        price: Number,
        quantity: Number,
        total: Number,
        discount: Number,
        tax: Number,
      },
    ],
    subtotal: Number,
    discount: Number,
    tax: Number,
    total: Number,
    amountPaid: Number,
    change: Number,
    paymentMethod: String,
    receiptNumber: String,
    customerName: String,
    customerPhone: String,
    customerEmail: String,
    status: String,
  },
  { timestamps: true },
);

export const Transaction =
  mongoose.models.Transaction ||
  mongoose.model("Transaction", transactionSchema);
