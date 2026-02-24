import express from "express";
import {
  createPost,
  listPosts,
  getPost,
  updatePost,
  deletePost,
  toggleLikePost,
} from "../controllers/postController.js";
import requireAuth from "../middleware/requireAuth.js";
import upload from "../middleware/multer.js";

const router = express.Router();

// Create a new post (requires login)
router.post(
  "/create",
  requireAuth,
  upload.fields([
    { name: "images", maxCount: 4 },
    { name: "video", maxCount: 1 },
  ]),
  createPost
);

// Get all posts (public)
router.get("/list", listPosts);

// Get single post by ID (public)
router.get("/get/:postId", getPost);

// Update post by ID (only owner)
router.put(
  "/update/:id",
  requireAuth,
  upload.fields([
    { name: "images", maxCount: 4 },
    { name: "video", maxCount: 1 },
  ]),
  updatePost
);

// Delete post by ID (owner or admin)
router.delete("/delete/:id", requireAuth, deletePost);

// like/unlike post
router.patch("/like/:id", requireAuth, toggleLikePost);

export default router;
