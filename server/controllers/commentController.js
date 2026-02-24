import Comment from "../models/CommentModel.js";
import Post from "../models/PostModel.js";
import { io } from "../server.js";
import { logActivity } from "./activityController.js";
import { createNotification } from "./notificationController.js";

// helper function to get latest version of a created/updated/(un)liked post
const hydrateComment = (id) =>
  Comment.findById(id).populate("user", "name profilePic").lean();

// Create a top-level comment
export const createComment = async (req, res) => {
  try {
    const { postId, content } = req.body;
    const userId = req.user.id;

    let comment = await Comment.create({
      post: postId,
      user: userId,
      content,
      parentComment: null, // Explicitly top-level
    });

    const post = await Post.findByIdAndUpdate(
      postId,
      {
        $push: { comments: comment._id },
        $inc: { commentsCount: 1 },
      },
      { new: false }
    );

    // populate before sending so react query can render immediately
    comment = await comment.populate("user", "name profilePic");

    // log activity for dashboard data
    await logActivity(userId, "comment");
    res
      .status(201)
      .json({ success: true, comment, message: "comment created" });

    // Emit the new comment to the post room
    const hydrated = await hydrateComment(comment._id);
    const sender = req.get("x-socket-id");
    io.to(`post:${postId}`)
      .except(sender)
      .emit("comment:created", {
        postId,
        comment: { ...hydrated, likesCount: (hydrated.likes || []).length },
        parentCommentId: null,
      });
    io.to("app").except(sender).emit("post:newComment", { postId });

    await createNotification({
      toUserId: post.user,
      actorId: userId,
      type: "post_comment",
      targetType: "Post",
      targetId: postId,
      snapshot: {
        actorName: req.user.name,
        actorAvatar: req.user.profilePic?.url,
        commentSnippet: content,
        postId,
        commentId: comment._id,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Recursively find the top-level parent comment
const findTopLevelCommentHelper = async (commentId) => {
  const comment = await Comment.findById(commentId);
  if (!comment) return null;

  // If it's already a top-level comment, return it
  if (!comment.parentComment) return comment;

  // Otherwise, recurse to its parent
  return await findTopLevelCommentHelper(comment.parentComment);
};

// Reply to a comment
export const replyToComment = async (req, res) => {
  try {
    const { commentId, content } = req.body;
    const userId = req.user.id;

    // Validate content
    if (!content || !content.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Reply content is required" });
    }

    // Find top-level comment
    const topLevelComment = await findTopLevelCommentHelper(commentId);
    if (!topLevelComment) {
      return res
        .status(404)
        .json({ success: false, message: "Top-level comment not found" });
    }

    // Create reply (parentComment is the direct comment being replied to)
    let reply = await Comment.create({
      content: content.trim(),
      user: userId,
      post: topLevelComment.post,
      parentComment: topLevelComment._id,
    });

    // Add reply to top-level comment's replies
    topLevelComment.replies.push(reply._id);
    await topLevelComment.save();

    // increment post.commentsCount for replies too
    const post = await Post.findByIdAndUpdate(topLevelComment.post, {
      $inc: { commentsCount: 1 },
    });

    // populate before sending so react query can render immediately
    reply = await reply.populate("user", "name profilePic");

    res.status(201).json({ success: true, reply, message: "Reply added" });

    const hydrated = await hydrateComment(reply._id);
    const sender = req.get("x-socket-id");
    // io.to(`post:${postId}`).except(sender)
    io.to(`post:${topLevelComment.post}`)
      .except(sender)
      .emit("comment:created", {
        postId: String(topLevelComment.post),
        comment: { ...hydrated, likesCount: (hydrated.likes || []).length },
        parentCommentId: String(topLevelComment._id), // replies hang under top-level
      });

    io.to("app")
      .except(sender)
      .emit("post:newComment", {
        postId: String(topLevelComment.post),
        parentCommentId: String(topLevelComment._id),
      });

    // notify post owner that someone commented on his post
    await createNotification({
      toUserId: post.user,
      actorId: userId,
      type: "post_comment",
      targetType: "Post",
      targetId: post._id,
      snapshot: {
        actorName: req.user.name,
        actorAvatar: req.user.profilePic?.url,
        commentSnippet: content,
        postId: post._id,
        parentCommentId: topLevelComment._id,
      },
    });

    // notify comment owner that someone replies to his comment
    await createNotification({
      toUserId: topLevelComment.user,
      actorId: userId,
      type: "comment_reply",
      targetType: "Comment",
      targetId: reply._id,
      snapshot: {
        actorName: req.user.name,
        actorAvatar: req.user.profilePic?.url,
        commentSnippet: content,
        postId: post._id,
        parentCommentId: topLevelComment._id,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getCommentsByPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const { cursor } = req.query;

    // oldest-first
    const sort = { createdAt: 1, _id: 1 };

    const baseFilter = { post: postId, parentComment: null };

    // You are sorting ascending (oldest-first), so use $gt for forward pagination
    const filter = cursor
      ? { ...baseFilter, createdAt: { $gt: new Date(cursor) } }
      : baseFilter;

    const rows = await Comment.find(filter)
      .sort(sort)
      .limit(limit + 1) // read one extra to know if there's a next page
      .populate("user", "name profilePic")
      .lean();

    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit).map((c) => ({
      ...c,
      likesCount: Array.isArray(c.likes) ? c.likes.length : 0,
    }));

    const nextCursor = hasMore ? items[items.length - 1].createdAt : null;

    res.status(200).json({
      success: true,
      comments: items,
      pageInfo: { nextCursor, hasMore, limit },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getRepliesByComment = async (req, res) => {
  try {
    const { commentId } = req.params; // this is the top-level parent id
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const { cursor } = req.query;

    const sort = { createdAt: 1, _id: 1 };
    const baseFilter = { parentComment: commentId };

    const filter = cursor
      ? { ...baseFilter, createdAt: { $gt: new Date(cursor) } }
      : baseFilter;

    const rows = await Comment.find(filter)
      .sort(sort)
      .limit(limit + 1)
      .populate("user", "name profilePic")
      .lean();

    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit).map((r) => ({
      ...r,
      likesCount: Array.isArray(r.likes) ? r.likes.length : 0,
    }));

    const nextCursor = hasMore ? items[items.length - 1].createdAt : null;

    res.status(200).json({
      success: true,
      replies: items,
      pageInfo: { nextCursor, hasMore, limit },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Update post (Only post owner)
export const updateComment = async (req, res) => {
  try {
    const { commentId, content } = req.body;

    // Fetch the comment
    let comment = await Comment.findById(commentId);

    if (!comment) {
      return res
        .status(404)
        .json({ success: false, message: "Comment not found" });
    }

    // Check ownership
    if (comment.user.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized to update comment" });
    }

    // Validate content
    if (!content || !content.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Comment content cannot be empty" });
    }

    // Update only the content field
    comment.content = content.trim();
    await comment.save();
    // populate before sending so react query can render immediately
    comment = await comment.populate("user", "name profilePic");

    res.json({
      success: true,
      comment,
      postId: comment.post,
      message: "Comment updated",
    });

    const hydrated = await hydrateComment(comment._id);
    const sender = req.get("x-socket-id");
    io.to(`post:${comment.post}`)
      .except(sender)
      .emit("comment:updated", {
        postId: String(comment.post),
        comment: { ...hydrated, likesCount: (hydrated.likes || []).length },
        parentCommentId: comment.parentComment
          ? String(comment.parentComment)
          : null,
      });

    io.to("app").except(sender).emit("post:editLikeComment", {
      postId: hydrated.post,
      parentCommentId: hydrated.parentComment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete a comment with authorization (no transactions)
export const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // 1) Load the comment
    const comment = await Comment.findById(commentId).populate("post", "user");
    if (!comment) {
      return res
        .status(404)
        .json({ success: false, message: "Comment not found" });
    }

    // 2) Auth: owner OR post owner OR admin
    const isOwner = comment.user.toString() === userId;
    const isPostOwner = comment.post.user.toString() === userId;
    const isAdmin = userRole === "admin";
    if (!isOwner && !isPostOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this comment",
      });
    }

    const postId = comment.post._id;
    let delta = 0;
    let parentCommentId = null;

    if (!comment.parentComment) {
      // ---- Top-level comment ----
      const repliesCount = await Comment.countDocuments({
        parentComment: comment._id,
      });
      delta = 1 + repliesCount;
      parentCommentId = comment._id.toString();

      await Post.updateOne(
        { _id: postId },
        { $pull: { comments: comment._id }, $inc: { commentsCount: -delta } }
      );

      await Comment.deleteMany({ parentComment: comment._id }); // remove replies
      await Comment.deleteOne({ _id: comment._id }); // remove parent
    } else {
      // ---- Reply ----
      delta = 1;

      const top = await findTopLevelCommentHelper(commentId);
      parentCommentId =
        top?._id?.toString() || comment.parentComment.toString();

      // If you also keep a replies array on the top-level, pull the id (safe if it doesn't exist)
      await Comment.updateOne(
        { _id: parentCommentId },
        { $pull: { replies: comment._id } }
      ).catch(() => {});

      await Post.updateOne({ _id: postId }, { $inc: { commentsCount: -1 } });
      await Comment.deleteOne({ _id: comment._id });
    }

    res.status(200).json({
      success: true,
      commentId: commentId.toString(),
      postId: postId.toString(),
      parentCommentId,
      delta,
      message: "Comment deleted",
    });
    const sender = req.get("x-socket-id");
    io.to(`post:${postId}`).except(sender).emit("comment:deleted", {
      postId,
      commentId,
      parentCommentId, // top-level id if a reply; equals commentId if top-level
      delta, // 1 for reply, 1 + repliesCount for top-level thread
    });
    io.to("app").except(sender).emit("post:deleteComment", {
      postId,
      delta,
      parentCommentId: comment.parentComment,
    });

    if (isAdmin) {
      const { deletionReason } = req.body;
      await createNotification({
        toUserId: comment.user,
        actorId: userId,
        type: "comment_delete",
        targetType: "Comment",
        targetId: comment._id,
        snapshot: {
          actorName: "Administration",
          actorAvatar: process.env.DEFAULT_AVATAR_PIC,
          commentSnippet: deletionReason,
          postId: comment.post._id,
        },
      });
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Like or unlike a comment
export const toggleLikeComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user.id;

    // Check if comment exists
    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res
        .status(404)
        .json({ success: false, message: "Comment not found" });
    }

    // Check if user already liked the comment
    const hasLiked = comment.likes.some((id) => id.toString() === userId);

    // Atomic update
    const updatedComment = await Comment.findByIdAndUpdate(
      commentId,
      hasLiked
        ? { $pull: { likes: userId } } // unlike
        : { $addToSet: { likes: userId } }, // like (add only if not exists)
      { new: true }
    );

    const parentComment = await findTopLevelCommentHelper(commentId);

    // Send updated likes count
    res.status(200).json({
      success: true,
      commentId,
      parentCommentId: parentComment._id,
      postId: comment.post,
      message: hasLiked ? "Unliked comment" : "Liked comment",
      likesCount: updatedComment.likes.length,
      userLiked: !hasLiked,
    });

    const isReply = updatedComment.parentComment ? true : false;
    const parentCommentId = isReply ? updatedComment.parentComment : null;

    const sender = req.get("x-socket-id");
    io.to(`post:${comment.post}`)
      .except(sender)
      .emit("comment:liked", {
        postId: String(comment.post),
        commentId: String(commentId),
        parentCommentId: parentCommentId, // top-level container
        likesCount: updatedComment.likes.length,
      });

    io.to("app")
      .except(sender)
      .emit(
        "post:editLikeComment",
        {
          postId: String(comment.post),
          parentCommentId: parentCommentId,
        },
        isReply
      );

    await createNotification({
      toUserId: comment.user,
      actorId: userId,
      type: "comment_like",
      targetType: "Comment",
      targetId: comment._id,
      snapshot: {
        actorName: req.user.name,
        actorAvatar: req.user.profilePic?.url,
        commentSnippet: comment.content,
        postId: comment.post,
        parentCommentId: parentCommentId,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
