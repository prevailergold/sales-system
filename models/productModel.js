import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      default: "Uncategorized",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    image: {
      type: String,
      default: "",
    },
    imageUrl: { type: String },
    costPrice: {
      type: Number,
      required: [true, "Cost price is required"],
      min: [0, "Cost price cannot be negative"],
    },
    sellingPrice: {
      type: Number,
      required: [true, "Selling price is required"],
      min: [0, "Selling price cannot be negative"],
    },
    stock: {
      type: Number,
      required: [true, "Stock is required"],
      default: 0,
      min: [0, "Stock cannot be negative"],
    },
    minStockLevel: {
      type: Number,
      default: 10,
      min: [0, "Minimum stock level cannot be negative"],
    },
    barcode: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    sku: {
      type: String,
      unique: true,
      trim: true,
      sparse: true,
    },
    unit_of_measure: {
      type: String,
      default: "unit",
      enum: [
        "unit",
        "case",
        "pack",
        "bottle",
        "can",
        "piece",
        "kg",
        "gram",
        "liter",
        "ml",
      ],
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    quantitySold: {
      type: Number,
      default: 0,
      min: [0, "Quantity sold cannot be negative"],
    },
    lastStockUpdate: {
      type: Date,
      default: Date.now,
    },

    expiryDate: {
      type: Date,
    },
    supplier: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["active", "inactive", "low_stock", "expired"],
      default: "active",
    },
    lockedStock: {
      type: Number,
      default: 0,
      min: 0,
    },
    availableStock: {
      type: Number,
      default: 0,
      min: 0,
    },
    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

productSchema.virtual("availableForSale").get(function () {
  return Math.max(0, this.stock - this.lockedStock);
});
productSchema.virtual("profitPerUnit").get(function () {
  return this.sellingPrice - this.costPrice;
});
productSchema.virtual("price").get(function () {
  return this.sellingPrice;
});
productSchema.virtual("minStock").get(function () {
  return this.minStockLevel;
});
productSchema.virtual("totalProfit").get(function () {
  return this.quantitySold * this.profitPerUnit;
});
productSchema.virtual("totalRevenue").get(function () {
  return this.quantitySold * this.sellingPrice;
});
productSchema.virtual("isLowStock").get(function () {
  return this.stock <= this.minStockLevel;
});
productSchema.pre("save", function (next) {
  this.availableStock = Math.max(0, this.stock - (this.lockedStock || 0));
  productSchema
    .virtual("price")
    .get(function () {
      return this.sellingPrice;
    })
    .set(function (price) {
      this.sellingPrice = price;
    });

  productSchema
    .virtual("minStock")
    .get(function () {
      return this.minStockLevel;
    })
    .set(function (minStock) {
      this.minStockLevel = minStock;
    });
  productSchema.set("toJSON", {
    virtuals: true,
    transform: function (doc, ret) {
      ret.price = doc.sellingPrice;
      ret.minStock = doc.minStockLevel;
      ret.unit = doc.unit_of_measure;
      ret.image = doc.image || doc.imageUrl; // Add this line
      ret.imageUrl = doc.imageUrl || doc.image;
      return ret;
    },
  });
  if (this.stock === 0) {
    this.status = "inactive";
  } else if (this.stock <= this.minStockLevel) {
    this.status = "low_stock";
  } else {
    this.status = "active";
  }
  if (this.expiryDate && new Date(this.expiryDate) <= new Date()) {
    this.status = "expired";
  }
  if (!this.sku) {
    const prefix = this.category
      ? this.category.substring(0, 3).toUpperCase()
      : "PRO";
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.sku = `${prefix}-${random}`;
  }

  next();
});
productSchema.index({ name: 1 });
productSchema.index({ category: 1 });
productSchema.index({ sku: 1 }, { unique: true, sparse: true });
productSchema.index({ barcode: 1 }, { unique: true, sparse: true });
productSchema.index({ status: 1 });
productSchema.index({ expiryDate: 1 });
productSchema.index({ stock: 1 });

const Product = mongoose.model("Product", productSchema);

export default Product;
