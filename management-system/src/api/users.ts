export interface User {
  email: string;
  password: string;
}

const BASE_URL = "http://localhost:5000";

export const loginUser = async (user: User) => {
  const res = await fetch(`${BASE_URL}/users/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(user),
  });
  return res.json();
};
