import express from "express";
import { getDailyReport } from "../controllers/reportController.js";
import { authenticate } from "../Middleware/authenticate.js";
const router = express.Router();

router.get("/daily", authenticate, getDailyReport);

export default router;
