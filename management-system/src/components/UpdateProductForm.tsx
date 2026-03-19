// src/components/UpdateProductForm.tsx
import React, { useState } from "react";
import { updateProduct, } from "../api/products";
import type { Product } from "../api/products";

interface UpdateProductFormProps {
  product: Product; // pass the product to edit
  onUpdate?: () => void; // optional callback after successful update
  token: string; // auth token
}

const UpdateProductForm: React.FC<UpdateProductFormProps> = ({ product, onUpdate, token }) => {
  const [name, setName] = useState(product.name);
  const [costPrice, setCostPrice] = useState(product.costPrice);
  const [sellingPrice, setSellingPrice] = useState(product.sellingPrice);
  const [quantity, setQuantity] = useState(product.quantity);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await updateProduct(product.id!, { name, costPrice, sellingPrice, quantity }, token);
      alert("Product updated successfully!");
      if (onUpdate) onUpdate();
    } catch (error: any) {
      console.error(error);
      alert("Failed to update product: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow mb-6">
      <h2 className="text-2xl font-bold mb-4">Update Product</h2>

      <input
        type="text"
        placeholder="Product Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="border p-2 mb-2 w-full rounded"
        required
      />

      <input
        type="number"
        placeholder="Cost Price"
        value={costPrice}
        onChange={(e) => setCostPrice(Number(e.target.value))}
        className="border p-2 mb-2 w-full rounded"
        required
      />

      <input
        type="number"
        placeholder="Selling Price"
        value={sellingPrice}
        onChange={(e) => setSellingPrice(Number(e.target.value))}
        className="border p-2 mb-2 w-full rounded"
        required
      />

      <input
        type="number"
        placeholder="Quantity"
        value={quantity}
        onChange={(e) => setQuantity(Number(e.target.value))}
        className="border p-2 mb-2 w-full rounded"
        required
      />

      <button
        type="submit"
        disabled={loading}
        className="bg-green-500 text-white px-4 py-2 rounded w-full"
      >
        {loading ? "Updating..." : "Update Product"}
      </button>
    </form>
  );
};

export default UpdateProductForm;
