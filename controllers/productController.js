import Product from "../models/productModel.js";
import asyncHandler from "express-async-handler";
import fs from "fs";
import path from "path";
export const sellProduct = async (req, res) => {
  try {
    const { productId, quantity } = req.body;

    if (!productId || !quantity) {
      return res
        .status(400)
        .json({ message: "productId and quantity required" });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.stock < quantity) {
      return res.status(400).json({ message: "Insufficient stock" });
    }

    product.stock -= quantity;
    product.sold = (product.sold || 0) + quantity;

    await product.save();

    res.json({
      message: "Product sold successfully",
      product,
    });
  } catch (error) {
    res.status(500).json({
      message: "Error selling product",
      error: error.message,
    });
  }
};

export const getProducts = asyncHandler(async (req, res) => {
  const {
    category,
    search,
    minPrice,
    maxPrice,
    inStock,
    page = 1,
    limit = 20,
  } = req.query;

  // Build query
  const query = {};

  if (category) {
    query.category = category;
  }

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { sku: { $regex: search, $options: "i" } },
      { barcode: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
    ];
  }

  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = parseFloat(minPrice);
    if (maxPrice) query.price.$lte = parseFloat(maxPrice);
  }

  if (inStock === "true") {
    query.stock = { $gt: 0 };
  } else if (inStock === "false") {
    query.stock = { $lte: 0 };
  }

  // Execute query with pagination
  const products = await Product.find(query)
    .sort({ name: 1 })
    .skip((page - 1) * parseInt(limit))
    .limit(parseInt(limit));

  const total = await Product.countDocuments(query);

  // Calculate summary statistics
  const stockSummary = {
    totalProducts: total,
    inStock: await Product.countDocuments({ stock: { $gt: 0 } }),
    outOfStock: await Product.countDocuments({ stock: { $lte: 0 } }),
    lowStock: await Product.countDocuments({
      $expr: { $lte: ["$stock", "$minStockLevel"] },
      stock: { $gt: 0 },
    }),
    totalStockValue: products.reduce(
      (sum, product) => sum + product.stock * product.costPrice,
      0,
    ),
  };

  res.json({
    success: true,
    count: products.length,
    pagination: {
      /* 
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit)), */
    },
    stockSummary: {
      /* .... */
    },
    products: products.map((product) => ({
      _id: product._id,
      name: product.name,
      price: product.sellingPrice,
      costPrice: product.costPrice,
      stock: product.stock,
      minStockLevel: product.minStockLevel,
      reorderPoint: product.reorderPoint,
      unitOfMeasure: product.unitOfMeasure,
      unitsPerPack: product.unitsPerPack,
      category: product.category,
      sku: product.sku,
      barcode: product.barcode,
      image: product.image || product.imageUrl,
      imageUrl: product.imageUrl || product.image,
      description: product.description,
      taxRate: product.taxRate,
      supplier: product.supplier,
      isActive: product.is_active,
      lastRestocked: product.lastRestocked,
      lastSold: product.lastSold,
      quantitySold: product.quantitySold,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,

      // Calculated fields for frontend
      profitPerUnit: product.sellingPrice - product.costPrice,
      stockValue: product.stock * product.costPrice,
      isLowStock: product.stock <= product.minStockLevel,
      needsReorder: product.stock <= product.reorderPoint,
      stockStatus:
        product.stock <= 0
          ? "Out of Stock"
          : product.stock <= product.minStockLevel
            ? "Low Stock"
            : "In Stock",
    })),
  });
});

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Public/Private
export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  res.json({
    success: true,
    product: {
      _id: product._id,
      name: product.name,
      price: product.sellingPrice,
      costPrice: product.costPrice,
      stock: product.stock,
      minStockLevel: product.minStockLevel,
      reorderPoint: product.reorderPoint,
      unitOfMeasure: product.unitOfMeasure,
      unitsPerPack: product.unitsPerPack,
      category: product.category,
      sku: product.sku,
      barcode: product.barcode,
      image: product.image || product.imageUrl,
      imageUrl: product.imageUrl || product.image,
      description: product.description,
      taxRate: product.taxRate,
      supplier: product.supplier,
      isActive: product.isActive,
      lastRestocked: product.lastRestocked,
      lastSold: product.lastSold,
      quantitySold: product.quantitySold,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,

      // Calculated fields
      profitPerUnit: product.sellingPrice - product.costPrice,
      stockValue: product.stock * product.costPrice,
      isLowStock: product.stock <= product.minStockLevel,
      needsReorder: product.stock <= product.reorderPoint,
      stockStatus:
        product.stock <= 0
          ? "Out of Stock"
          : product.stock <= product.minStockLevel
            ? "Low Stock"
            : "In Stock",
    },
  });
});

// @desc    Create a new product
// @route   POST /api/products
// @access  Private/Admin
export const addProduct = asyncHandler(async (req, res) => {
  const {
    name,
    price,
    costPrice,
    stock = 0,
    minStockLevel = 10,
    reorderPoint = 5,
    unitOfMeasure = "unit",
    unitsPerPack = 1,
    category,
    sku,
    barcode,
    description = "",
    taxRate = 0,
    supplier = "",
    isActive = true,
  } = req.body;

  // Validate required fields
  if (!name || !price || !category) {
    res.status(400);
    throw new Error("Name, price, and category are required");
  }

  // Check if product with same SKU or barcode exists
  if (sku) {
    const existingSku = await Product.findOne({ sku });
    if (existingSku) {
      res.status(400);
      throw new Error("Product with this SKU already exists");
    }
  }

  if (barcode) {
    const existingBarcode = await Product.findOne({ barcode });
    if (existingBarcode) {
      res.status(400);
      throw new Error("Product with this barcode already exists");
    }
  }

  // Generate SKU if not provided
  let generatedSku = sku;
  if (!generatedSku) {
    const prefix = name.substring(0, 3).toUpperCase();
    generatedSku = `SKU-${prefix}-${Date.now().toString().slice(-6)}`;
  }
  const image = req.file ? `/uploads/${req.file.filename}` : null;
  const product = new Product({
    name,
    price,
    costPrice: costPrice || price * 0.7, // Default to 70% of selling price
    stock,
    minStockLevel,
    reorderPoint,
    unitOfMeasure,
    unitsPerPack,
    category,
    sku: generatedSku,
    barcode,
    description,
    taxRate,
    supplier,
    image,
    isActive,
    ...(stock > 0 && { lastRestocked: new Date() }),
  });

  const createdProduct = await product.save();

  res.status(201).json({
    success: true,
    message: "Product created successfully",
    product: createdProduct,
  });
});

// @desc    Update product details (excluding stock)
// @route   PUT /api/products/:id
// @access  Private/Admin
export const updateProduct = asyncHandler(async (req, res) => {
  console.log("📥 UPDATE PRODUCT REQUEST:");
  console.log("Product ID:", req.params.id);
  console.log("Request Body:", req.body);

  const product = await Product.findById(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  // Extract ALL fields from request body
  const {
    name,
    price, // This is sellingPrice
    costPrice,
    stock,
    minStock, // Frontend sends "minStock", we need to map to "minStockLevel"
    category,
    description,
    barcode,
    image,
    sku,
    supplier,
    expiryDate,
    unit, // Frontend sends "unit", we need to map to "unit_of_measure"
    status,
  } = req.body;

  console.log("🔄 Parsed fields:");
  console.log("- stock:", stock);
  console.log("- expiryDate:", expiryDate);
  console.log("- minStock:", minStock);
  console.log("- unit:", unit);

  // Update allowed fields
  if (name !== undefined) product.name = name;

  if (price !== undefined) {
    if (price < 0) {
      res.status(400);
      throw new Error("Price cannot be negative");
    }
    product.sellingPrice = price; // Map to sellingPrice
  }

  if (costPrice !== undefined) {
    if (costPrice < 0) {
      res.status(400);
      throw new Error("Cost price cannot be negative");
    }
    product.costPrice = costPrice;
  }

  // ✅ CRITICAL FIX: Update stock if provided
  if (stock !== undefined) {
    console.log("📦 Updating stock from", product.stock, "to", stock);
    if (stock < 0) {
      res.status(400);
      throw new Error("Stock cannot be negative");
    }
    product.stock = stock;
    product.lastStockUpdate = Date.now(); // Update lastStockUpdate
  }

  // ✅ CRITICAL FIX: Update minStockLevel (mapped from minStock)
  if (minStock !== undefined) {
    console.log(
      "📊 Updating minStockLevel from",
      product.minStockLevel,
      "to",
      minStock,
    );
    if (minStock < 0) {
      res.status(400);
      throw new Error("Minimum stock cannot be negative");
    }
    product.minStockLevel = minStock;
  }

  // ✅ CRITICAL FIX: Update category
  if (category !== undefined) product.category = category;

  // ✅ CRITICAL FIX: Update description
  if (description !== undefined) product.description = description;

  // ✅ CRITICAL FIX: Update barcode
  if (barcode !== undefined) product.barcode = barcode;

  // ✅ CRITICAL FIX: Update sku
  if (sku !== undefined) {
    // Check if SKU is already used by another product
    if (sku !== product.sku) {
      const existingProduct = await Product.findOne({ sku });
      if (existingProduct && existingProduct._id.toString() !== req.params.id) {
        res.status(400);
        throw new Error("SKU already exists");
      }
    }
    product.sku = sku;
  }

  // ✅ CRITICAL FIX: Update supplier
  if (supplier !== undefined) product.supplier = supplier;

  // ✅ CRITICAL FIX: Update expiryDate
  if (expiryDate !== undefined) {
    console.log(
      "📅 Updating expiryDate from",
      product.expiryDate,
      "to",
      expiryDate,
    );
    if (expiryDate === "" || expiryDate === null) {
      product.expiryDate = null; // Clear expiry date
    } else {
      const expiry = new Date(expiryDate);
      if (isNaN(expiry.getTime())) {
        res.status(400);
        throw new Error("Invalid expiry date format");
      }
      product.expiryDate = expiry;
    }
  }

  // ✅ CRITICAL FIX: Update unit_of_measure (mapped from unit)
  if (unit !== undefined) {
    const validUnits = [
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
    ];
    if (!validUnits.includes(unit)) {
      res.status(400);
      throw new Error("Invalid unit of measure");
    }
    product.unit_of_measure = unit;
  }

  // ✅ CRITICAL FIX: Update status if provided
  if (status !== undefined) {
    const validStatuses = ["active", "inactive", "low_stock", "expired"];
    if (!validStatuses.includes(status)) {
      res.status(400);
      throw new Error("Invalid status");
    }
    product.status = status;
  }

  if (req.file) {
    product.image = `/uploads/${req.file.filename}`;
  }

  console.log("💾 Saving updated product...");
  const updatedProduct = await product.save();

  console.log("✅ Product updated successfully:", {
    id: updatedProduct._id,
    name: updatedProduct.name,
    stock: updatedProduct.stock,
    expiryDate: updatedProduct.expiryDate,
    minStockLevel: updatedProduct.minStockLevel,
    unit: updatedProduct.unit_of_measure,
  });

  res.json({
    success: true,
    message: "Product updated successfully",
    product: updatedProduct, // Return the full updated product
  });
});
/**
 * @desc    Update product image
 * @route   PUT /api/products/:id/image
 * @access  Private/Admin
 */
// In productController.js, fix the updateProductImage function:

export const updateProductImage = async (req, res) => {
  try {
    console.log("DEBUG req.file:", req.file);
    console.log("DEBUG req.params.id:", req.params.id);

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (!req.file) {
      return res.status(400).json({ message: "No image uploaded" });
    }

    // Create the full URL path
    const imagePath = `/uploads/products/${req.file.filename}`;

    // Update BOTH fields for compatibility
    product.image = imagePath;
    product.imageUrl = imagePath;

    await product.save();

    console.log("Image saved to:", imagePath);

    res.status(200).json({
      success: true,
      message: "Product image updated successfully",
      image: imagePath,
      imageUrl: imagePath,
      product: {
        _id: product._id,
        name: product.name,
        image: imagePath,
        imageUrl: imagePath,
      },
    });
  } catch (error) {
    console.error("Error updating image:", error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update product stock through inventory system
// @route   PATCH /api/products/:id/stock
// @access  Private/Admin
export const updateProductStock = asyncHandler(async (req, res) => {
  const { operation, quantity, reason } = req.body;

  const product = await Product.findById(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  if (!["add", "deduct", "set"].includes(operation)) {
    res.status(400);
    throw new Error("Operation must be 'add', 'deduct', or 'set'");
  }

  if (typeof quantity !== "number" || quantity < 0) {
    res.status(400);
    throw new Error("Quantity must be a positive number");
  }

  const previousStock = product.stock;
  let newStock = previousStock;
  let message = "";

  switch (operation) {
    case "add":
      product.stock += quantity;
      product.lastRestocked = new Date();
      message = `Added ${quantity} units to stock`;
      newStock = previousStock + quantity;
      break;

    case "deduct":
      if (product.stock < quantity) {
        res.status(400);
        throw new Error(
          `Insufficient stock. Available: ${product.stock}, Requested: ${quantity}`,
        );
      }
      product.stock -= quantity;
      product.quantitySold = (product.quantitySold || 0) + quantity;
      product.lastSold = new Date();
      message = `Deducted ${quantity} units from stock`;
      newStock = previousStock - quantity;
      break;

    case "set":
      product.stock = quantity;
      message = `Stock set to ${quantity} units`;
      newStock = quantity;

      // If setting to a higher value, update lastRestocked
      if (quantity > previousStock) {
        product.lastRestocked = new Date();
      }
      break;
  }

  // Check stock status and update if low
  if (product.stock <= product.minStockLevel) {
    console.log(
      `⚠️ Low stock alert for ${product.name}: ${product.stock} left`,
    );
  }

  const updatedProduct = await product.save();

  // Here you would typically log to a separate inventory movement collection
  console.log(
    `Stock updated for ${product.name}: ${message}. Reason: ${
      reason || "Manual adjustment"
    }`,
  );

  res.json({
    success: true,
    message,
    product: updatedProduct,
    previousStock,
    newStock,
    adjustment: operation === "set" ? null : quantity,
    reason: reason || "Manual adjustment",
    isLowStock: updatedProduct.stock <= updatedProduct.minStockLevel,
    stockStatus:
      updatedProduct.stock <= 0
        ? "Out of Stock"
        : updatedProduct.stock <= updatedProduct.minStockLevel
          ? "Low Stock"
          : "In Stock",
  });
});

// @desc    Get products with low stock
// @route   GET /api/products/low-stock
// @access  Private/Admin
export const getLowStockProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({
    stock: { $gt: 0, $lte: { $minStockLevel: 1 } }, // Stock is greater than 0 but less than or equal to minStockLevel
  }).sort({ stock: 1 });

  res.json({
    success: true,
    count: products.length,
    products: products.map((product) => ({
      _id: product._id,
      name: product.name,
      stock: product.stock,
      minStockLevel: product.minStockLevel,
      reorderPoint: product.reorderPoint,
      price: product.sellingPrice,
      unitOfMeasure: product.unitOfMeasure,
      stockStatus:
        product.stock <= 0
          ? "Out of Stock"
          : product.stock <= product.minStockLevel
            ? "Low Stock"
            : "In Stock",
    })),
  });
});

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private/Admin
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }

  // Check if product has stock before deletion
  if (product.stock > 0) {
    res.status(400);
    throw new Error(
      `Cannot delete product with stock. Current stock: ${product.stock}`,
    );
  }

  await product.deleteOne();

  res.json({
    success: true,
    message: "Product deleted successfully",
  });
});

// @desc    Bulk update products (for imports, etc.)
// @route   POST /api/products/bulk-update
// @access  Private/Admin
export const bulkUpdateProducts = asyncHandler(async (req, res) => {
  const { updates } = req.body;

  if (!Array.isArray(updates) || updates.length === 0) {
    res.status(400);
    throw new Error("Updates array is required");
  }

  const results = [];
  const errors = [];

  for (const update of updates) {
    try {
      const { productId, operation, quantity, reason } = update;

      const product = await Product.findById(productId);

      if (!product) {
        errors.push({ productId, error: "Product not found" });
        continue;
      }

      // Process the stock update
      const previousStock = product.stock;

      if (operation === "add") {
        product.stock += quantity;
        product.lastRestocked = new Date();
      } else if (operation === "deduct") {
        if (product.stock < quantity) {
          errors.push({
            productId,
            name: product.name,
            error: `Insufficient stock. Available: ${product.stock}, Requested: ${quantity}`,
          });
          continue;
        }
        product.stock -= quantity;
        product.quantitySold = (product.quantitySold || 0) + quantity;
        product.lastSold = new Date();
      } else if (operation === "set") {
        product.stock = quantity;
        if (quantity > previousStock) {
          product.lastRestocked = new Date();
        }
      } else {
        errors.push({ productId, error: "Invalid operation" });
        continue;
      }

      await product.save();

      results.push({
        productId,
        name: product.name,
        operation,
        quantity,
        previousStock,
        newStock: product.stock,
        reason: reason || "Bulk update",
      });
    } catch (error) {
      errors.push({ productId: update.productId, error: error.message });
    }
  }

  res.json({
    success: true,
    message: `Processed ${results.length} updates successfully, ${errors.length} failed`,
    results,
    errors,
  });
});
