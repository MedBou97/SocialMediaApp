import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import {
  listNotifications,
  markRead,
  markAllRead,
} from "../controllers/notificationController.js";

const router = express.Router();

// GET Notification
router.get("/list", requireAuth, listNotifications);

// Mark Notification as Read
router.patch("/markRead/:id", requireAuth, markRead);

// Mark all notification as Read
router.patch("/markAllRead", requireAuth, markAllRead);

export default router;
