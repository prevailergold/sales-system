import express from "express";
import { getRecentTransactions } from "../controllers/transactionController.js";
import { authenticate } from "../Middleware/authenticate.js";

const router = express.Router();

router.get("/recent", authenticate, getRecentTransactions);

export default router;
