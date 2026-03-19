import React, { useEffect, useState } from "react";
import { fetchProducts } from "../api/products";
import type { Product } from "../api/products";

const ProductList: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadProducts = async () => {
    const token = localStorage.getItem("token") || "";
    if (!token) {
      setError("No token found, please login.");
      setLoading(false);
      return;
    }

    try {
      const data = await fetchProducts(token);
      setProducts(data);
      console.log("Products loaded:", data); // Debug log
      data.forEach((product: Product, index: number) => {
        console.log(`Product ${index}:`, {
          name: product.name,
          imageUrl: product.imageUrl,
          _id: product.id,
        });
      });
    } catch (err: any) {
      setError(err.message || "Failed to fetch products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  if (loading) return <p className="p-4">Loading products...</p>;
  if (error) return <p className="p-4 text-red-500">{error}</p>;

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-4">Products</h1>
      <button
        onClick={loadProducts}
        className="bg-blue-500 text-white px-4 py-2 rounded mb-4"
      >
        Refresh Products
      </button>

      {products.length === 0 ? (
        <p>No products found.</p>
      ) : (
        <table className="min-w-full border">
          <thead>
            <tr className="bg-gray-100">
              <th className="border px-4 py-2">Image</th>
              <th className="border px-4 py-2">Name</th>
              <th className="border px-4 py-2">Cost Price</th>
              <th className="border px-4 py-2">Selling Price</th>
              <th className="border px-4 py-2">Quantity</th>
              <th className="border px-4 py-2">SKU</th>
              <th className="border px-4 py-2">Category</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td className="border px-4 py-2">
                  {product.imageUrl ? (
                    <img
                      src={`http://localhost:5000${product.imageUrl}`}
                      alt={product.name}
                      className="w-16 h-16 object-cover rounded"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = "none";
                        const parent = target.parentElement;
                        if (parent) {
                          const placeholder = document.createElement("div");
                          placeholder.className =
                            "w-16 h-16 flex items-center justify-center bg-gray-100 text-gray-400";
                          placeholder.textContent = "🖼️";
                          parent.appendChild(placeholder);
                        }
                      }}
                    />
                  ) : (
                    <div className="w-16 h-16 flex items-center justify-center bg-gray-100 text-gray-400">
                      🖼️
                    </div>
                  )}
                </td>
                <td className="border px-4 py-2">{product.name}</td>
                <td className="border px-4 py-2">{product.costPrice}</td>
                <td className="border px-4 py-2">{product.sellingPrice}</td>
                <td className="border px-4 py-2">{product.quantity}</td>
                <td className="border px-4 py-2">{product.sku || "N/A"}</td>
                <td className="border px-4 py-2">
                  {product.category || "N/A"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default ProductList;
