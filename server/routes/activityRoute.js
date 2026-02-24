import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import {
  getActivitySummary,
  getActivityTimeSeries,
  getRecentActivity,
  getSignupToPostFunnel,
  getTopUsers,
} from "../controllers/activityController.js";

const router = express.Router();

router.get("/summary", requireAuth, getActivitySummary);
router.get("/recent", requireAuth, getRecentActivity);
router.get("/timeSeries", requireAuth, getActivityTimeSeries);
router.get("/topUsers", requireAuth, getTopUsers);
router.get("/signupToPostFunnel", requireAuth, getSignupToPostFunnel);

export default router;
