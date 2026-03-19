import type { Sale } from "../types";
const BASE_URL = "http://localhost:5000";

export const makeSale = async (sale: Sale, token: string) => {
  const res = await fetch(`${BASE_URL}/sales`, {
    method: "POST",
    headers: { 
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(sale),
  });
  return res.json();
};

export const getDailySummary = async (token: string) => {
  const res = await fetch(`${BASE_URL}/sales/daily-summary`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
};

export const getUserSalesToday = async (token: string) => {
  const res = await fetch(`${BASE_URL}/sales/my-daily`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
};
