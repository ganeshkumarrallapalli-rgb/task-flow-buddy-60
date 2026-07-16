const express = require("express");
const router = express.Router();

const auth = require("../controllers/authController");
const dashboard = require("../controllers/dashboardController");
const users = require("../controllers/userController");
const tasks = require("../controllers/taskController");
const { requireAuth, requireAdmin } = require("../middleware/auth");

// Auth
router.post("/signup", auth.signup);
router.post("/login", auth.login);
router.post("/logout", auth.logout);

// Dashboard (any authenticated user)
router.get("/dashboard", requireAuth, dashboard.getDashboard);

// Users (admin only)
router.get("/users", requireAuth, requireAdmin, users.listUsers);

// Tasks
router.get("/tasks", requireAuth, tasks.list);
router.post("/tasks", requireAuth, requireAdmin, tasks.create);
router.put("/tasks/:id", requireAuth, tasks.update);
router.delete("/tasks/:id", requireAuth, requireAdmin, tasks.remove);

module.exports = router;