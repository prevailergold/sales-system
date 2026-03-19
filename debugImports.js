// create a file: debugImports.js
import * as userController from "./controllers/userController.js";
console.log("=== DEBUGGING USER CONTROLLER IMPORTS ===");
console.log("All exports:", Object.keys(userController));
console.log("createUser type:", typeof userController.createUser);
console.log("createUser value:", userController.createUser);
