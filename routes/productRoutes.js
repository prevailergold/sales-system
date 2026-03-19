import express from "express";
const router = express.Router();
import {
  addProduct,
  getProducts,
  updateProduct,
  deleteProduct,
  sellProduct,
} from "../controllers/productController.js";
import { protect, authorize } from "../Middleware/authorize.js"; // Use auth.js only!
import { upload } from "../Middleware/uploadMiddleware.js";
import { updateProductImage } from "../controllers/productController.js";
import { authorizeRoles, superadmin } from "../Middleware/authMiddleware.js";
import Product from "../models/productModel.js";
import fs from "fs";

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Product management and sales operations
 */

/**
 * @swagger
 * /products:
 *   get:
 *     summary: Get all products
 *     description: Retrieve all products in stock. Accessible by admin, manager, superadmin or salesperson.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully fetched all products
 *       401:
 *         description: Unauthorized or missing token
 */
router.get("/", protect, getProducts);
router.get("/", async (req, res) => {
  try {
    const products = await Product.find();

    const productsWithCalculations = products.map((product) => ({
      _id: product._id,
      name: product.name,
      price: product.price,
      costPrice: product.costPrice,
      stock: product.stock,
      category: product.category,
      sku: product.sku,
      barcode: product.barcode,
      image: product.image, // ⬅️ ADD THIS LINE
      // ... other fields
      profitPerUnit: product.price - product.costPrice,
      stockValue: product.price * product.stock,
      // ... other calculations
    }));

    res.json({
      success: true,
      count: productsWithCalculations.length,
      products: productsWithCalculations,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// Add this test route to productRoute.js
router.get("/debug", protect, (req, res) => {
  console.log("=== DEBUG USER INFO ===");
  console.log("User:", req.user);
  console.log("Role:", req.user?.role);
  console.log("Permissions:", req.user?.permissions);
  console.log("======================");

  res.json({
    success: true,
    user: req.user,
    message: "Debug endpoint",
  });
});

/**
 * @swagger
 * /products:
 *   post:
 *     summary: Add a new product
 *     description: Create a new product. Only admin, superadmin and manager can perform this action.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               costPrice:
 *                 type: number
 *               sellingPrice:
 *                 type: number
 *               quantity:
 *                 type: number
 *             example:
 *               name: "Coca Cola"
 *               costPrice: 200
 *               sellingPrice: 300
 *               quantity: 50
 *     responses:
 *       201:
 *         description: Product added successfully
 *       400:
 *         description: Invalid data or bad request
 *       401:
 *         description: Unauthorized
 */
router.post("/", protect, authorize(["create_product"]), addProduct);

/**
 * @swagger
 * /products/{id}:
 *   put:
 *     summary: Update a product
 *     description: Update product details by ID. Only admin, manager, and superadmin can perform this action.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Product ID
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               costPrice:
 *                 type: number
 *               sellingPrice:
 *                 type: number
 *               quantity:
 *                 type: number
 *             example:
 *               name: "Sprite"
 *               costPrice: 250
 *               sellingPrice: 350
 *               quantity: 40
 *     responses:
 *       200:
 *         description: Product updated successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Product not found
 */
router.put("/:id", protect, authorize(["update_product"]), updateProduct);
/**
 * @swagger
 * /api/products/{id}/image:
 *   put:
 *     summary: Update product image
 *     description: Upload or replace the image of an existing product
 *     tags:
 *       - Products
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Product ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - image
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *                 description: Product image file (jpg, png, webp)
 *     responses:
 *       200:
 *         description: Product image updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Product image updated
 *                 image:
 *                   type: string
 *                   example: /uploads/product-16987654321.png
 *       400:
 *         description: No image uploaded or invalid request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Product not found
 *       500:
 *         description: Server error
 */
router.put(
  "/:id/image",
  protect,
  authorizeRoles("superadmin"),
  upload.single("image"),
  async (req, res) => {
    try {
      const productId = req.params.id;

      if (!req.file) {
        return res.status(400).json({ message: "No image file uploaded" });
      }

      // Create the image URL
      const imageUrl = `/uploads/products/${req.file.filename}`;

      // Update the product in the database
      const updatedProduct = await Product.findByIdAndUpdate(
        productId,
        {
          $set: {
            image: imageUrl,
            imageUrl: imageUrl,
          },
        },
        { new: true },
      );

      if (!updatedProduct) {
        // If product not found, delete the uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ message: "Product not found" });
      }

      res.json({
        success: true,
        message: "Image uploaded successfully",
        product: {
          _id: updatedProduct._id,
          name: updatedProduct.name,
          image: imageUrl,
          imageUrl: imageUrl,
        },
        imageUrl: imageUrl,
      });
    } catch (error) {
      console.error("Error uploading image:", error);

      // Clean up uploaded file on error
      if (req.file && req.file.path) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (cleanupError) {
          console.error("Error cleaning up file:", cleanupError);
        }
      }

      res
        .status(500)
        .json({ message: "Error uploading image", error: error.message });
    }
  },
);
/**
 * @swagger
 * /products/{id}/sell:
 *   put:
 *     summary: Sell a product
 *     description: Deduct product quantity from stock after a sale and calculate profit.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Product ID
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               quantitySold:
 *                 type: number
 *             example:
 *               quantitySold: 3
 *     responses:
 *       200:
 *         description: Sale processed successfully
 *       400:
 *         description: Not enough stock
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Product not found
 */
router.put("/:id/sell", protect, authorize(["sell_product"]), sellProduct);

/**
 * @swagger
 * /products/{id}:
 *   delete:
 *     summary: Delete a product
 *     description: Remove a product from the database. Only admin and manager can delete products.
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Product ID
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Product not found
 */
router.delete("/:id", protect, authorize(["delete_product"]), deleteProduct);

// Debug endpoint to check product images
router.get("/debug/images", protect, async (req, res) => {
  try {
    const products = await Product.find()
      .select("name image imageUrl")
      .limit(10);

    console.log("=== DEBUG PRODUCT IMAGES ===");
    products.forEach((product, index) => {
      console.log(`Product ${index + 1}: "${product.name}"`);
      console.log(`  - image field: ${product.image}`);
      console.log(`  - imageUrl field: ${product.imageUrl}`);
      console.log(`  - Has image: ${!!product.image || !!product.imageUrl}`);
    });
    console.log("=== END DEBUG ===");

    res.json({
      success: true,
      count: products.length,
      products: products.map((p) => ({
        name: p.name,
        image: p.image,
        imageUrl: p.imageUrl,
        hasImage: !!(p.image || p.imageUrl),
      })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
// Create a migration route or run in MongoDB shell:
router.post(
  "/migrate-images",
  protect,
  authorizeRoles("superadmin"),
  async (req, res) => {
    try {
      const products = await Product.find();
      let updatedCount = 0;

      for (const product of products) {
        if (product.image && !product.imageUrl) {
          product.imageUrl = product.image;
          await product.save();
          updatedCount++;
        } else if (product.imageUrl && !product.image) {
          product.image = product.imageUrl;
          await product.save();
          updatedCount++;
        }
      }

      res.json({
        success: true,
        message: `Migrated ${updatedCount} products`,
        updatedCount,
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  },
);
export default router;
