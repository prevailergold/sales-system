import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./ReceiptPage.css";

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  total: number;
  productId?: string;
}

interface Transaction {
  id: string;
  saleId?: string;
  receiptNumber?: string;
  date: Date;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  amountPaid: number;
  change: number;
  paymentMethod: string;
  customerName: string;
  status: string;
  soldBy?: {
    name: string;
    role: string;
  };
}

const ReceiptPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);

  // Check if we're in development mode (without using process.env)

  useEffect(() => {
    console.log("Receipt Page Location State:", location.state);

    if (location.state?.transaction) {
      const transData = location.state.transaction;
      console.log("Transaction data received:", transData);
      console.log("Transaction items:", transData.items);

      // Ensure items array exists and has proper structure
      const processedTransaction = {
        ...transData,
        items: Array.isArray(transData.items)
          ? transData.items.map((item: any, index: number) => ({
              id: item.id || item._id || item.productId || `item-${index}`,
              name: item.name || `Item ${index + 1}`,
              price: Number(item.price) || Number(item.unitPrice) || 0,
              quantity: Number(item.quantity) || 1,
              total:
                Number(item.total) ||
                Number(item.price) * Number(item.quantity) ||
                0,
              productId: item.productId || item._id,
            }))
          : [],
        receiptNumber:
          transData.receiptNumber ||
          transData.saleId ||
          transData.id ||
          `REC-${Date.now().toString().slice(-6)}`,
        customerName:
          transData.customerName ||
          transData.customer?.name ||
          "Walk-in Customer",
        date: transData.date ? new Date(transData.date) : new Date(),
      };

      console.log("Processed transaction:", processedTransaction);
      setTransaction(processedTransaction);
    } else {
      console.log("No transaction data found in location state");
    }

    setLoading(false);
  }, [location.state]);

  if (loading) {
    return (
      <div className="receipt-container">
        <div className="loading-receipt">
          <h2>Loading Receipt...</h2>
          <div className="spinner"></div>
        </div>
      </div>
    );
  }

  if (!transaction) {
    return (
      <div className="receipt-container">
        <div className="no-receipt">
          <h2>No Receipt Data Found</h2>
          <p>Please complete a sale first to generate a receipt</p>
          <button onClick={() => navigate("/make-sale")}>Back to Sales</button>
        </div>
      </div>
    );
  }

  const handlePrint = () => {
    const printContent = document.getElementById("receipt-content");
    if (printContent) {
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(`
          <html>
            <head>
              <title>Receipt - ${transaction.receiptNumber}</title>
              <style>
                body { font-family: Arial, sans-serif; margin: 0; padding: 20px; background: white; }
                .receipt-print { max-width: 300px; margin: 0 auto; }
                .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 15px; }
                .header h1 { margin: 0; font-size: 24px; font-weight: bold; }
                .subtitle { margin: 5px 0; color: #666; }
                .receipt-info { margin: 15px 0; text-align: left; }
                .info-row { margin: 5px 0; display: flex; justify-content: space-between; }
                .label { font-weight: bold; }
                .items { width: 100%; border-collapse: collapse; margin: 20px 0; }
                .items th { border-bottom: 2px solid #000; padding: 8px; text-align: left; }
                .items td { padding: 8px; border-bottom: 1px dashed #ccc; }
                .summary { margin-top: 20px; }
                .summary-row { display: flex; justify-content: space-between; margin: 8px 0; }
                .total { font-weight: bold; border-top: 2px solid #000; padding-top: 10px; margin-top: 10px; }
                .footer { text-align: center; margin-top: 30px; font-size: 14px; color: #666; border-top: 1px dashed #ccc; padding-top: 15px; }
              </style>
            </head>
            <body>
              <div class="receipt-print">
                ${printContent.innerHTML}
              </div>
            </body>
          </html>
        `);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
          printWindow.close();
        }, 250);
      }
    }
  };

  const handleNewSale = () => {
    navigate("/make-sale");
  };

  const handleDashboard = () => {
    navigate("/dashboard");
  };

  return (
    <div className="receipt-container">
      <div className="receipt-actions">
        <button onClick={handlePrint} className="print-btn">
          🖨️ Print Receipt
        </button>
        <button onClick={handleNewSale} className="new-sale-btn">
          ➕ New Sale
        </button>
        <button onClick={handleDashboard} className="dashboard-btn">
          📊 Dashboard
        </button>
      </div>

      <div id="receipt-content" className="receipt-content">
        <div className="receipt-header">
          <h1>JoDi Bites</h1>
          <p className="subtitle">Point of Sale System</p>
          <div className="receipt-info">
            <div className="info-row">
              <span className="label">Receipt #:</span>
              <span className="value">{transaction.receiptNumber}</span>
            </div>
            <div className="info-row">
              <span className="label">Date:</span>
              <span className="value">
                {transaction.date.toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </span>
            </div>
            <div className="info-row">
              <span className="label">Time:</span>
              <span className="value">
                {transaction.date.toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className="info-row">
              <span className="label">Customer:</span>
              <span className="value">{transaction.customerName}</span>
            </div>
            {transaction.soldBy && (
              <div className="info-row">
                <span className="label">Sold By:</span>
                <span className="value">
                  {transaction.soldBy.name} ({transaction.soldBy.role})
                </span>
              </div>
            )}
          </div>
        </div>

        {transaction.items && transaction.items.length > 0 ? (
          <>
            <table className="receipt-items">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {transaction.items.map((item, index) => (
                  <tr key={item.id || index}>
                    <td className="item-name">{item.name}</td>
                    <td className="item-qty">{item.quantity}</td>
                    <td className="item-price">
                      {item.price.toLocaleString()} FCFA
                    </td>
                    <td className="item-total">
                      {(
                        item.total || item.price * item.quantity
                      ).toLocaleString()}{" "}
                      FCFA
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="receipt-summary">
              <div className="summary-row">
                <span>Subtotal:</span>
                <span>
                  {transaction.subtotal?.toLocaleString() ||
                    transaction.items
                      .reduce(
                        (sum, item) =>
                          sum + (item.total || item.price * item.quantity),
                        0,
                      )
                      .toLocaleString()}{" "}
                  FCFA
                </span>
              </div>
              {transaction.discount > 0 && (
                <div className="summary-row">
                  <span>Discount:</span>
                  <span>-{transaction.discount.toLocaleString()} FCFA</span>
                </div>
              )}
              {transaction.tax > 0 && (
                <div className="summary-row">
                  <span>Tax:</span>
                  <span>{transaction.tax.toLocaleString()} FCFA</span>
                </div>
              )}
              <div className="summary-row total">
                <span>TOTAL:</span>
                <span>{transaction.total.toLocaleString()} FCFA</span>
              </div>
              <div className="summary-row">
                <span>Amount Paid:</span>
                <span>{transaction.amountPaid.toLocaleString()} FCFA</span>
              </div>
              {transaction.change > 0 && (
                <div className="summary-row">
                  <span>Change:</span>
                  <span>{transaction.change.toLocaleString()} FCFA</span>
                </div>
              )}
              <div className="summary-row">
                <span>Payment Method:</span>
                <span className="payment-method-badge">
                  {transaction.paymentMethod?.toUpperCase() || "CASH"}
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="no-items-message">
            <h3>⚠️ No Items in Transaction</h3>
            <p>This transaction doesn't contain any items.</p>
          </div>
        )}

        <div className="receipt-footer">
          <p className="thank-you">Thank's for the purchase!</p>
          {transaction.items && transaction.items.length > 0 && (
            <p className="items-count">
              Items sold:{" "}
              {transaction.items.reduce((sum, item) => sum + item.quantity, 0)}
            </p>
          )}
          <p className="receipt-status">
            Status:{" "}
            <span className={`status ${transaction.status?.toLowerCase()}`}>
              {transaction.status?.toUpperCase() || "COMPLETED"}
            </span>
          </p>
          <p className="store-info">
            JoDi Bites Store • Tel: +237678413426 • Email:
            emmanuelokorie2003@gmail.com
          </p>
        </div>
      </div>
    </div>
  );
};

export default ReceiptPage;
