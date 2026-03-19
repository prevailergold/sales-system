import mongoose from "mongoose";

const roleSchema = new mongoose.Schema(
  {
    name: { type: String, unique: true, required: true },
    permissions: [{ type: String, required: true }],
  },
  { timestamps: true }
);

export const Role = mongoose.model("Role", roleSchema);
