import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import {
  searchUsers,
  countTotalUsers,
} from "../controllers/queryController.js";

const router = express.Router();

router.post("/searchUsers", requireAuth, searchUsers);
router.get("/countUsers", requireAuth, countTotalUsers);

export default router;
