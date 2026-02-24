import {
  loginAdmin,
  banUser,
  unbanUser,
} from "../controllers/adminController.js";
import requireAuth from "../middleware/requireAuth.js";
import express from "express";

const adminRouter = express.Router();

adminRouter.post("/login", loginAdmin);
adminRouter.post("/ban/:userId", requireAuth, banUser);
adminRouter.post("/unban/:userId", requireAuth, unbanUser);
export default adminRouter;
