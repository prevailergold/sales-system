import React, { useState } from "react";
import { makeSale } from "../api/sales";

const SaleForm: React.FC = () => {
  const [productId, setProductId] = useState("");
  const [quantitySold, setQuantitySold] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await makeSale({ productId, quantitySold, totalAmount, paymentMethod });
    alert("Sale recorded!");
    setProductId("");
    setQuantitySold(0);
    setTotalAmount(0);
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow mb-6">
      <h2 className="text-2xl font-bold mb-4">Record Sale</h2>
      <input
        type="text"
        placeholder="Product ID"
        value={productId}
        onChange={(e) => setProductId(e.target.value)}
        className="border p-2 mb-2 w-full rounded"
      />
      <input
        type="number"
        placeholder="Quantity Sold"
        value={quantitySold}
        onChange={(e) => setQuantitySold(Number(e.target.value))}
        className="border p-2 mb-2 w-full rounded"
      />
      <input
        type="number"
        placeholder="Total Amount"
        value={totalAmount}
        onChange={(e) => setTotalAmount(Number(e.target.value))}
        className="border p-2 mb-2 w-full rounded"
      />
      <select
        value={paymentMethod}
        onChange={(e) => setPaymentMethod(e.target.value)}
        className="border p-2 mb-2 w-full rounded"
      >
        <option value="cash">Cash</option>
        <option value="card">Card</option>
      </select>
      <button className="bg-blue-500 text-white px-4 py-2 rounded w-full">
        Record Sale
      </button>
    </form>
  );
};

export default SaleForm;
