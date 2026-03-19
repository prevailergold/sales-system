import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const userSchema = mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please add a name"],
    },
    email: {
      type: String,
      required: [true, "Please add an email"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Please add a password"],
      minlength: 6,
    },
    role: {
      type: String,
      enum: [
        "superadmin",
        "admin",
        "manager",
        "salesperson",
        "cashier",
        "inventory_manager",
      ],
      default: "salesperson",
    },
    permissions: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
    },
    lastLogin: {
      type: Date,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Add permissions based on role
userSchema.pre("save", function (next) {
  const rolePermissions = {
    superadmin: ["all"],
    manager: [
      "view_dashboard",
      "manage_products",
      "view_reports",
      "manage_orders",
      "view_analytics",
      "manage_inventory",
      "view_employees",
      "manage_employees",
      "process_refunds",
      "manage_customers",
      "export_data",
      "manage_settings",
    ],
    salesperson: [
      "view_dashboard",
      "view_products",
      "create_orders",
      "process_payments",
      "view_customers",
    ],
    cashier: ["create_orders", "process_payments", "view_products"],
    inventory_manager: ["manage_products", "manage_inventory", "view_reports"],
    admin: [
      "view_dashboard",
      "manage_products",
      "view_reports",
      "manage_orders",
      "view_analytics",
      "manage_inventory",
      "view_employees",
      "manage_employees",
      "process_refunds",
      "manage_customers",
      "export_data",
      "manage_settings",
    ],
  };

  if (this.role && (!this.permissions || this.permissions.length === 0)) {
    this.permissions = rolePermissions[this.role] || [];
  }

  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.getSignedJwtToken = function () {
  return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "30d",
  });
};

userSchema.methods.isLocked = function () {
  return this.lockUntil && this.lockUntil > Date.now();
};

export default mongoose.model("User", userSchema);
