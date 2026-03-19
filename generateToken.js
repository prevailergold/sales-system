import jwt from "jsonwebtoken";

// Replace with your superadmin details
const superadminId = "YOUR_SUPERADMIN_USER_ID"; // MongoDB _id of superadmin
const role = "superadmin"; // Role of the user
const secret = "YOUR_JWT_SECRET"; // Must match your .env JWT_SECRET

// Set token expiration here (e.g., '1d' = 1 day, '1h' = 1 hour)
const expiresIn = "1d";

const token = jwt.sign({ id: superadminId, role }, secret, { expiresIn });

console.log("Your new JWT token:");
console.log(token);
