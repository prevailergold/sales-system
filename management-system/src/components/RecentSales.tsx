import { useEffect, useState } from "react";
import axios from "axios";

interface Sale {
  id: string;
  productName: string;
  quantitySold: number;
  totalAmount: number;
  operator: string;
}

const RecentSales = () => {
  const [sales, setSales] = useState<Sale[]>([]);

  const fetchSales = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/sales/last-24h", {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setSales(res.data);
    } catch (err) {
      console.error("Error fetching recent sales:", err);
    }
  };

  useEffect(() => {
    fetchSales();
    const interval = setInterval(fetchSales, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full table-auto border border-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 border-b">Product</th>
            <th className="px-4 py-2 border-b">Quantity</th>
            <th className="px-4 py-2 border-b">Total</th>
            <th className="px-4 py-2 border-b">Operator</th>
            <th className="px-4 py-2 border-b">Receipt</th>
          </tr>
        </thead>
        <tbody>
          {sales.length === 0 && (
            <tr>
              <td colSpan={5} className="text-center py-4">
                No recent sales
              </td>
            </tr>
          )}
          {sales.map((sale) => (
            <tr key={sale.id} className="hover:bg-gray-50">
              <td className="px-4 py-2 border-b">{sale.productName}</td>
              <td className="px-4 py-2 border-b">{sale.quantitySold}</td>
              <td className="px-4 py-2 border-b">${sale.totalAmount}</td>
              <td className="px-4 py-2 border-b">{sale.operator}</td>
              <td className="px-4 py-2 border-b">
                <a
                  href={`http://localhost:5000/api/sales/${sale.id}/receipt`}
                  target="_blank"
                  className="text-blue-600 hover:underline"
                >
                  View
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default RecentSales;
