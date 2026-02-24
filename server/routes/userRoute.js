import {
  registerUser,
  loginUser,
  uploadProfilePic,
  removeProfilePic,
  updateBio,
  checkAuth,
} from "../controllers/userController.js";
import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import upload from "../middleware/multer.js";

const userRouter = express.Router();

userRouter.post("/register", registerUser);
userRouter.post("/login", loginUser);
userRouter.get("/check-auth", requireAuth, checkAuth);

// for both upload and remove profile picture i might change to update profile route later
userRouter.post(
  "/upload-profile-pic",
  requireAuth,
  upload.single("profilePic"),
  uploadProfilePic
);
userRouter.patch("/bio", requireAuth, updateBio);
// Remove profile picture
userRouter.delete("/remove-profile-pic", requireAuth, removeProfilePic);
export default userRouter;
