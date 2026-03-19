const API_BASE_URL = "http://localhost:5000/api";

export const calculateChange = async (total, amountPaid) => {
  try {
    const response = await fetch(`${API_BASE_URL}/calculate-change`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ total, amountPaid }),
    });
    return await response.json();
  } catch (error) {
    console.error("Error calculating change:", error);
    return { success: false, message: "Error connecting to server" };
  }
};

export const completeSale = async (saleData) => {
  const response = await fetch(`${API_URL}/api/sales`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify(saleData),
  });

  return await response.json();
};

export const getCustomerBalance = async (customerId) => {
  try {
    const response = await fetch(
      `${API_BASE_URL}/customer-balance/${customerId}`,
    );
    return await response.json();
  } catch (error) {
    console.error("Error fetching customer balance:", error);
    return { error: "Error connecting to server" };
  }
};

export const getDenominations = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/denominations`);
    return await response.json();
  } catch (error) {
    console.error("Error fetching denominations:", error);
    return { denominations: [] };
  }
};

export const getProducts = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/products`);
    return await response.json();
  } catch (error) {
    console.error("Error fetching products:", error);
    return [];
  }
};

export const getTransactions = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/transactions`);
    return await response.json();
  } catch (error) {
    console.error("Error fetching transactions:", error);
    return [];
  }
};

export const getDailyReport = async () => {
  try {
    const response = await fetch(`${API_BASE_URL}/reports/daily`);
    return await response.json();
  } catch (error) {
    console.error("Error fetching daily report:", error);
    return null;
  }
};
