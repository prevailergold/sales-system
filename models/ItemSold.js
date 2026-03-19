import mongoose from "mongoose";
const itemSoldSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Item name is required"],
    trim: true,
  },
  category: {
    type: String,
    required: [true, "Category is required"],
    trim: true,
  },
  quantity: {
    type: Number,
    required: [true, "Quantity is required"],
    min: [1, "Quantity must be at least 1"],
  },
  unitPrice: {
    type: Number,
    required: [true, "Unit price is required"],
    min: [0, "Unit price cannot be negative"],
  },
  totalAmount: {
    type: Number,
    required: [true, "Total amount is required"],
    min: [0, "Total amount cannot be negative"],
  },
  receiptNumber: {
    type: String,
    required: [true, "Receipt number is required"],
    trim: true,
  },
  saleDate: {
    type: Date,
    required: [true, "Sale date is required"],
    default: Date.now,
  },
  soldBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: [true, "Seller ID is required"],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Create index for faster queries
itemSoldSchema.index({ saleDate: -1 });
itemSoldSchema.index({ category: 1 });
itemSoldSchema.index({ soldBy: 1, saleDate: -1 });
itemSoldSchema.index({ receiptNumber: 1 });

const SaleItem = mongoose.model("ItemSold", itemSoldSchema);

export default SaleItem;
