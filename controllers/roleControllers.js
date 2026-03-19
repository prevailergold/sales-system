import { Role } from "../models/role.js";
export const createRole = async (req, res) => {
  try {
    const { name, permissions } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Role name is required" });
    }
    const existing = await Role.findOne({ name: name.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: "Role already exists" });
    }

    const role = await Role.create({
      name: name.toLowerCase(),
      permissions: permissions || [],
    });

    return res.status(201).json({
      message: "Role created successfully",
      role,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/**
 * @desc Get all roles
 * @route GET /roles
 */
export const getRoles = async (req, res) => {
  try {
    const roles = await Role.find().sort({ name: 1 });
    return res.status(200).json(roles);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/**
 * @desc Update a role
 * @route PUT /roles/:id
 */
export const updateRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, permissions } = req.body;

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({ message: "Role not found" });
    }

    if (name) {
      const duplicate = await Role.findOne({ name: name.toLowerCase() });
      if (duplicate && duplicate._id.toString() !== id) {
        return res.status(400).json({ message: "Role name already exists" });
      }
    }

    role.name = name ? name.toLowerCase() : role.name;
    role.permissions = permissions || role.permissions;

    await role.save();

    return res.status(200).json({
      message: "Role updated successfully",
      role,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/**
 * @desc Delete a role
 * @route DELETE /roles/:id
 */
export const deleteRole = async (req, res) => {
  try {
    const { id } = req.params;

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({ message: "Role not found" });
    }

    await role.deleteOne();

    return res.status(200).json({ message: "Role deleted successfully" });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};
