import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import {
  createComment,
  replyToComment,
  getCommentsByPost,
  deleteComment,
  toggleLikeComment,
  updateComment,
  getRepliesByComment,
} from "../controllers/commentController.js";

const router = express.Router();

// Create a comment on a post
router.post("/create", requireAuth, createComment);

// Reply to a comment
router.post("/reply", requireAuth, replyToComment);

// Get all top comments for a post (public)
router.get("/:postId", getCommentsByPost);

// get all replies for a comment
router.get("/replies/:commentId", getRepliesByComment);

// Delete a comment (requires ownership or admin)
router.delete("/delete/:commentId", requireAuth, deleteComment);

// update comment
router.put("/update", requireAuth, updateComment);

// 👍 Like/unlike comment
router.patch("/like/:commentId", requireAuth, toggleLikeComment);

export default router;
