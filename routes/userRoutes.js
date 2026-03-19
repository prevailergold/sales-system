import express from "express";
import { protect, authorizeRoles } from "../Middleware/authMiddleware.js";
import { authorize } from "../Middleware/authorize.js";
import { PERMISSIONS } from "../utils/permissions.js";
import {
  loginUser,
  createUser,
  createUserWithRole,
  getUsers,
  updateUser,
  deleteUser,
  changePassword,
} from "../controllers/userController.js";

const router = express.Router();

/**
 * Login route - does NOT require authentication
 * @swagger
 * /users/login:
 *   post:
 *     summary: Log in an existing user
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *                 example: emma@gmail.com
 *               password:
 *                 type: string
 *                 example: secret123
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
router.post("/login", loginUser);

// All routes below require authentication
router.use(protect);

/**
 * @swagger
 * /users:
 *   post:
 *     summary: Create a new user
 *     description: Only Admin or Superadmin can create a new user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "John Doe"
 *               email:
 *                 type: string
 *                 example: "john@example.com"
 *               password:
 *                 type: string
 *                 example: "Password123!"
 *               role:
 *                 type: string
 *                 enum: [salesperson, manager, admin, superadmin]
 *                 example: "admin"
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Invalid user data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Only admins or superadmins can add users
 */
router.post("/", authorizeRoles("superadmin", "admin", "manager"), createUser);

/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get all users with optional filters
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [salesperson, manager, admin, superadmin]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           example: name:asc
 *     responses:
 *       200:
 *         description: List of users
 */
router.get("/", getUsers);

/**
 * @swagger
 * /users/change-password:
 *   put:
 *     summary: Change own password
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *                 example: "OldPassword123"
 *               newPassword:
 *                 type: string
 *                 example: "NewPassword123"
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       401:
 *         description: Current password is incorrect
 */

router.put("/change-password", changePassword);

/**
 * @swagger
 * /users/{id}:
 *   put:
 *     summary: Update user details, reset password, or unlock account
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: User ID
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "John Doe"
 *               email:
 *                 type: string
 *                 example: "john@example.com"
 *               role:
 *                 type: string
 *                 enum: [salesperson, manager, admin, superadmin]
 *                 example: "manager"
 *               password:
 *                 type: string
 *                 description: Admin or Superadmin resets password
 *                 example: "NewPassword123"
 *               unlockAccount:
 *                 type: boolean
 *                 description: Superadmin unlocks a locked account
 *                 example: true
 *     responses:
 *       200:
 *         description: User updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 */

router.put("/:id", authorizeRoles("admin", "superadmin"), updateUser);

/**
 * @swagger
 * /users/{id}:
 *   delete:
 *     summary: Delete a user
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: User ID
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 */
router.delete("/:id", authorize([PERMISSIONS.DELETE_USER]), deleteUser);

/**
 * @swagger
 * /users/create-with-role:
 *   post:
 *     summary: Create a user with a specific role
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     description: Only Admin or Superadmin can assign roles
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Jane Smith"
 *               email:
 *                 type: string
 *                 example: "jane@example.com"
 *               password:
 *                 type: string
 *                 example: "Password123!"
 *               role:
 *                 type: string
 *                 enum: [salesperson, manager, admin]
 *                 example: "manager"
 *     responses:
 *       201:
 *         description: User created successfully with role
 *       400:
 *         description: Invalid user data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 */
router.post(
  "/create-with-role",
  authorize([PERMISSIONS.CREATE_USER]),
  createUserWithRole
);

export default router;
