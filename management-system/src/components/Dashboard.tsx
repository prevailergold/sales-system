import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Dashboard.css";

interface Receipt {
  _id: string;
  productName: string;
  amount: number;
  createdAt: string;
  receiptNumber?: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  // Add other user properties as needed
}

const Dashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [userTotal, setUserTotal] = useState(0);
  const [generalTotal, setGeneralTotal] = useState(0);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);

  // Function to get logged-in user from localStorage
  const getLoggedInUser = () => {
    try {
      const userData = localStorage.getItem("user");
      if (userData) {
        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);
        return parsedUser;
      }
      return null;
    } catch (error) {
      console.error("Error parsing user data:", error);
      return null;
    }
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        // Get user from localStorage
        const currentUser = getLoggedInUser();

        if (!currentUser) {
          console.error("No user found in localStorage");
          setLoading(false);
          return;
        }

        const token = localStorage.getItem("token");

        const res = await fetch("http://localhost:5000/api/sales/dashboard", {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }

        const data = await res.json();

        setUserTotal(data.userTotal || 0);
        setGeneralTotal(data.generalTotal || 0);
        setReceipts(data.receipts || []);
      } catch (err) {
        console.log("Error fetching dashboard:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Function to format greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  // Function to handle logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
  };

  if (loading) {
    return (
      <div className="dashboard-wrapper">
        <div className="loading-spinner">⏳</div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-wrapper">
      {/* Greeting with user's name */}
      <h2 className="greeting">
        {getGreeting()}, {user?.name || "User"}!
      </h2>

      <div className="hero-section">
        <Link to="/make-sale" className="hero-card">
          <h3>Make a Sale</h3>
          <p>Sell items to customers and generate receipts</p>
        </Link>

        <Link to="/receipts" className="hero-card">
          <h3>View Receipts</h3>
          <p>View all receipts generated from sales</p>
        </Link>

        <Link to="/pending-sales" className="hero-card">
          <h3>Pending Sales</h3>
          <p>Complete sales that are pending payment</p>
        </Link>

        {/* Updated logout to use onClick instead of Link */}
        <div
          className="hero-card logout"
          onClick={handleLogout}
          style={{ cursor: "pointer" }}
        >
          <h3>Logout</h3>
          <p>Sign out of your account</p>
        </div>
      </div>

      <h2 className="section-title">Today's Sales</h2>

      <div className="totals-box">
        <div className="total-item">
          <h4>Your Total:</h4>
          <p>{userTotal.toLocaleString()} FCFA</p>
        </div>

        <div className="total-item">
          <h4>Grand Total:</h4>
          <p>{generalTotal.toLocaleString()} FCFA</p>
        </div>
      </div>

      <div className="table-section">
        <div className="table-controls">
          <div>
            Show
            <select className="table-select">
              <option>10</option>
              <option>25</option>
              <option>50</option>
              <option>100</option>
            </select>
            entries
          </div>

          <input type="text" className="search-box" placeholder="Search..." />
        </div>

        <table className="receipt-table">
          <thead>
            <tr>
              <th>Receipt Number</th>
              <th>Total Amount (FCFA)</th>
              <th>Time</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {receipts.length === 0 && (
              <tr>
                <td colSpan={4} style={{ textAlign: "center" }}>
                  No receipts found for today.
                </td>
              </tr>
            )}

            {receipts.map((r) => (
              <tr key={r._id}>
                <td>
                  {r.receiptNumber || "RCPT-" + r._id.slice(-10).toUpperCase()}
                </td>
                <td>{r.amount.toLocaleString()} FCFA</td>
                <td>
                  {new Date(r.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td>
                  <Link
                    to={`/receipt/${r._id}`}
                    className="view-link"
                    style={{ color: "#007bff", textDecoration: "none" }}
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="table-footer">
          Showing {receipts.length} to {receipts.length} of {receipts.length}{" "}
          entries
        </p>
      </div>

      {/* User info display (optional, can be removed) */}
      <div
        className="user-info"
        style={{
          marginTop: "20px",
          padding: "10px",
          background: "#f8f9fa",
          borderRadius: "5px",
          fontSize: "14px",
          color: "#666",
        }}
      >
        <p>
          <strong>Logged in as:</strong> {user?.name} | <strong>Role:</strong>{" "}
          {user?.role} | <strong>Email:</strong> {user?.email}
        </p>
      </div>
    </div>
  );
};

export default Dashboard;
