import React, { useState } from "react";
import { addProduct } from "../api/products";
import type { Product } from "../api/products";

interface AddProductFormProps {
  onSuccess?: () => void;
}

const AddProductForm: React.FC<AddProductFormProps> = ({ onSuccess }) => {
  const [name, setName] = useState("");
  const [costPrice, setCostPrice] = useState(0);
  const [sellingPrice, setSellingPrice] = useState(0);
  const [quantity, setQuantity] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const token = localStorage.getItem("token") || "";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    const newProduct: Product = { name, costPrice, sellingPrice, quantity };

    try {
      const response = await addProduct(newProduct, token);
      if (!response || (response as any).error) {
        throw new Error((response as any).error || "Failed to add product");
      }

      setSuccess("Product added successfully!");
      setName("");
      setCostPrice(0);
      setSellingPrice(0);
      setQuantity(0);
    
      if (onSuccess) onSuccess();
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to add product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-4 rounded shadow mb-6 max-w-md mx-auto"
    >
      <h2 className="text-2xl font-bold mb-4">Add New Product</h2>

      {error && <p className="text-red-500 mb-2">{error}</p>}
      {success && <p className="text-green-500 mb-2">{success}</p>}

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
        min={0}
        required
      />
      <input
        type="number"
        placeholder="Selling Price"
        value={sellingPrice}
        onChange={(e) => setSellingPrice(Number(e.target.value))}
        className="border p-2 mb-2 w-full rounded"
        min={0}
        required
      />
      <input
        type="number"
        placeholder="Quantity"
        value={quantity}
        onChange={(e) => setQuantity(Number(e.target.value))}
        className="border p-2 mb-2 w-full rounded"
        min={0}
        required
      />

      <button
        type="submit"
        className={`w-full px-4 py-2 rounded text-white ${
          loading ? "bg-gray-400 cursor-not-allowed" : "bg-blue-500"
        }`}
        disabled={loading}
      >
        {loading ? "Adding..." : "Add Product"}
      </button>
    </form>
  );
};

export default AddProductForm;
