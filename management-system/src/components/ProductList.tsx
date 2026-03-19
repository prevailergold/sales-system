import React, { useEffect, useState } from "react";
import { fetchProducts, deleteProduct } from "../api/products";
import type { Product } from "../api/products";

const ProductList: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const token = localStorage.getItem("token") || "";

  const loadProducts = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await fetchProducts(token);
      if (!Array.isArray(data)) {
        throw new Error("Unexpected response format");
      }
      setProducts(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load products");
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleDelete = async (id?: string) => {
    if (!id) return;
    try {
      await deleteProduct(id, token);
      loadProducts();
    } catch (err: any) {
      alert(err.message || "Failed to delete product");
    }
  };

  if (loading) return <p className="p-4">Loading products...</p>;
  if (error) return <p className="p-4 text-red-500">{error}</p>;
  if (products.length === 0) return <p className="p-4">No products found.</p>;

  return (
    <div className="bg-white p-4 rounded shadow mb-6">
      <h2 className="text-2xl font-bold mb-4">Products</h2>
      <table className="w-full border">
        <thead>
          <tr className="bg-gray-200">
            <th className="p-2">Name</th>
            <th className="p-2">Cost</th>
            <th className="p-2">Selling</th>
            <th className="p-2">Qty</th>
            <th className="p-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td className="p-2">{p.name}</td>
              <td className="p-2">{p.costPrice}</td>
              <td className="p-2">{p.sellingPrice}</td>
              <td className="p-2">{p.quantity}</td>
              <td className="p-2">
                <button
                  className="bg-red-500 text-white px-2 py-1 rounded"
                  onClick={() => handleDelete(p.id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ProductList;
