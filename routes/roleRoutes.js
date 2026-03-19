import express from "express";
const router = express.Router();
import { createRole, getRoles, updateRole, deleteRole } from "../controllers/roleControllers.js";
import { authenticate } from "../Middleware/authenticate.js";
import { authorize } from "../Middleware/authorize.js";
import { PERMISSIONS } from "../utils/permissions.js";


router.use(authenticate); 

router.post("/", authorize([PERMISSIONS.CREATE_USER]), createRole);
router.get("/", authorize([PERMISSIONS.READ_USER]), getRoles);
router.put("/:id", authorize([PERMISSIONS.UPDATE_USER]), updateRole);
router.delete("/:id", authorize([PERMISSIONS.DELETE_USER]), deleteRole);

export default router;

