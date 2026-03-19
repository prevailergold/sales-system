import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectMongoDBSession from "connect-mongodb-session";
import connectDB from "./config/db.js";
import moment from "moment";
/* ROUTES */
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import roleRoutes from "./routes/roleRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import salesRoutes from "./routes/salesRoutes.js";
import transactionRoutes from "./routes/transactionRoutes.js";
import adminRoutes from "./routes/admin.js";
import reportRoutes from "./routes/reportRoutes.js";
import swaggerDocs from "./swagger.js";
import session from "express-session";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();
connectDB();

const app = express();

const MongoStore = connectMongoDBSession(session);
const sessionStore = new MongoStore({
  uri: process.env.MONGODB_URI,
  collection: "sessions",
  expires: 1000 * 60 * 60 * 12,
});
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(
  cors({
    origin: [
      "http://localhost:5000",
      "http://127.0.0.1:5000",
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Accept"],
  }),
);
app.use(
  session({
    secret: process.env.SESSION_SECRET || "your-secret-key",
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      maxAge: calculateNextExpiry(),
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    },
  }),
);
// Helper function to calculate next 12am/12pm
function calculateNextExpiry() {
  const now = moment();
  let expiresAt;

  if (now.hour() < 12) {
    expiresAt = now.clone().hour(12).minute(0).second(0).millisecond(0);
  } else {
    expiresAt = now
      .clone()
      .add(1, "day")
      .hour(0)
      .minute(0)
      .second(0)
      .millisecond(0);
  }

  return expiresAt.diff(now, "milliseconds");
}

// Update session expiry middleware
app.use((req, res, next) => {
  if (req.session.userId) {
    req.session.cookie.maxAge = calculateNextExpiry();
    req.session.lastActivity = Date.now();
  }
  next();
});

// Request logging middleware (after body parsers)
app.use((req, res, next) => {
  console.log(
    `\n📨 ${new Date().toISOString()} ${req.method} ${req.originalUrl}`,
  );
  if (req.method === "POST" || req.method === "PUT") {
    console.log("Request Body:", req.body);
  }
  next();
});

// Static files
app.use(express.static("public"));
app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));
// Routes
app.use("/api/admin", adminRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/products", productRoutes);
app.use("/api/sales", salesRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/reports", reportRoutes);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
// Test endpoint for debugging
app.post("/api/test-json", (req, res) => {
  console.log("Test endpoint hit! Body:", req.body);
  res.json({
    success: true,
    message: "JSON parsing works!",
    received: req.body,
  });
});

// Swagger documentation - MUST be after all routes
swaggerDocs(app);

// Health check endpoint
app.get("/api/status", (req, res) => {
  res.status(200).json({
    success: true,
    message: "API is running",
    environment: process.env.NODE_ENV || "development",
    timestamp: new Date().toISOString(),
  });
});

// Frontend routes
app.get("/", (req, res) => {
  res.sendFile("index.html", { root: "./public" });
});

app.get("/admin", (req, res) => {
  res.redirect("/sales");
});

app.use((req, res) => {
  console.log(`404: Route not found - ${req.method} ${req.url}`);
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

app.use((err, req, res, next) => {
  console.error("\n❌ ERROR:", err.message);
  console.error("Stack:", err.stack);

  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || "Internal Server Error",
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
  console.log(`📚 Swagger docs: http://localhost:${PORT}/api-docs`);
  console.log(`🔧 API Status: http://localhost:${PORT}/api/status`);
  console.log(`🧪 Test endpoint: http://localhost:${PORT}/api/test-json`);
});
