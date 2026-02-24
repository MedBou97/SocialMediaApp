import Post from "../models/PostModel.js";
import Comment from "../models/CommentModel.js";
import { v2 as cloudinary } from "cloudinary";
import { deleteMediaArrayFromCloudinary } from "../utils/cloudinaryHelper.js";
import fs from "fs/promises"; // modern async file deletion
import { io } from "../server.js";
import { createNotification } from "./notificationController.js";
import { logActivity } from "./activityController.js";
// helper function to get latest version of a created/updated/(un)liked post
const hydratePost = (id) =>
  Post.findById(id).populate("user", "name profilePic").lean();

export const createPost = async (req, res) => {
  try {
    const userId = req.user.id;
    const { content, title } = req.body;
    // Validate content
    if (!content || !content.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Post content is required" });
    }

    const images = req.files?.images || [];
    const video = req.files?.video ? req.files.video[0] : null;

    // Validate media
    if (images.length > 0 && video) {
      return res.status(400).json({
        success: false,
        message: "You can only upload 4 images OR 1 video, not both.",
      });
    }

    let media = [];

    // Handle image uploads
    if (images.length > 0) {
      media = await Promise.all(
        images.map(async (file) => {
          try {
            const result = await cloudinary.uploader.upload(file.path, {
              folder: "posts",
              resource_type: "image",
            });
            await fs.unlink(file.path); // delete local file
            return {
              url: result.secure_url,
              public_id: result.public_id,
              type: "image",
            };
          } catch (error) {
            await fs.unlink(file.path); // cleanup even if upload fails
            throw error;
          }
        })
      );
    }

    // Handle video upload
    if (video) {
      try {
        const result = await cloudinary.uploader.upload(video.path, {
          folder: "posts",
          resource_type: "video",
        });
        await fs.unlink(video.path);
        media.push({
          url: result.secure_url,
          public_id: result.public_id,
          type: "video",
        });
      } catch (error) {
        await fs.unlink(video.path);
        throw error;
      }
    }

    // Create new post
    const newPost = await Post.create({
      user: userId,
      title: title?.trim() || undefined, // save if provided
      content: content.trim(),
      media,
      isVideo: !!video,
    });

    // log activity for dashboard analytics
    await logActivity(userId, "post");

    res.status(201).json({
      success: true,
      post: newPost,
      message: "Post created successfully",
    });
    // emit to the home page
    const hydrated = await hydratePost(newPost._id);
    const sender = req.get("x-socket-id"); // may be undefined
    io.to("app").except(sender).emit("post:created", hydrated);
  } catch (error) {
    console.error("Create Post Error:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const listPosts = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 50);
    const { cursor } = req.query;

    const filter = cursor
      ? { createdAt: { $lt: new Date(cursor) } } // older than cursor
      : {};

    const docs = await Post.find(filter)
      .populate({
        path: "user",
        select: "name profilePic bio email isBanned banInfo",
        populate: {
          path: "banInfo.by", // 👈 nested path
          select: "name", // pick only what you need
        },
      })
      .sort({ createdAt: -1 })
      .limit(limit + 1);

    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, -1) : docs;
    const nextCursor = hasMore ? items[items.length - 1].createdAt : null;

    res.json({ success: true, items, nextCursor, hasMore });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get post by ID
export const getPost = async (req, res) => {
  try {
    const { postId } = req.params;
    const post = await Post.findById(postId).populate(
      "user",
      "name profilePic"
    );
    if (!post) {
      return res
        .status(404)
        .json({ success: false, message: "Post not found" });
    }

    res.json({ success: true, post });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update post (Only post owner)
export const updatePost = async (req, res) => {
  try {
    const { content, title } = req.body;
    const userId = req.user.id;

    // Fetch the post by ID
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res
        .status(404)
        .json({ success: false, message: "Post not found" });
    }

    // Check ownership
    if (post.user.toString() !== userId) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized to update post" });
    }

    // Validate content
    if (!content || !content.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Post content cannot be empty" });
    }

    // Handle uploaded files
    const images = req.files?.images || [];
    const video = req.files?.video ? req.files.video[0] : null;

    if (images.length > 0 && video) {
      return res.status(400).json({
        success: false,
        message: "Upload either images OR a video, not both.",
      });
    }

    let newMedia = [];

    // If new media uploaded, delete old media first
    if (images.length > 0 || video) {
      if (post.media && post.media.length > 0) {
        await Promise.all(
          post.media.map((file) =>
            cloudinary.uploader.destroy(file.public_id, {
              resource_type: file.type === "video" ? "video" : "image",
            })
          )
        );
      }

      // Upload images
      if (images.length > 0) {
        newMedia = await Promise.all(
          images.map(async (file) => {
            try {
              const result = await cloudinary.uploader.upload(file.path, {
                folder: "posts",
                resource_type: "image",
              });
              await fs.unlink(file.path); // cleanup disk
              return {
                url: result.secure_url,
                public_id: result.public_id,
                type: "image",
              };
            } catch (error) {
              await fs.unlink(file.path); // cleanup on error
              throw error;
            }
          })
        );
      }

      // Upload video
      if (video) {
        try {
          const result = await cloudinary.uploader.upload(video.path, {
            folder: "posts",
            resource_type: "video",
          });
          await fs.unlink(video.path); // cleanup disk
          newMedia = [
            {
              url: result.secure_url,
              public_id: result.public_id,
              type: "video",
            },
          ];
        } catch (error) {
          await fs.unlink(video.path); // cleanup on error
          throw error;
        }
      }

      post.media = newMedia; // Replace old media
      post.isVideo = !!video;
    }

    // Update content
    post.content = content.trim();
    if (typeof title === "string") {
      // update only if sent
      post.title = title.trim();
    }
    await post.save();

    res.json({ success: true, post, message: "Post updated successfully" });

    // emit to home page and post modal
    const hydrated = await hydratePost(post._id);
    const sender = req.get("x-socket-id"); // may be undefined
    io.to("app").except(sender).emit("post:updated", hydrated);
    io.to(`post:${post._id}`).except(sender).emit("post:updated", hydrated);
  } catch (error) {
    console.error("Update Post Error:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete post (Owner or Admin)
export const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res
        .status(404)
        .json({ success: false, message: "Post not found" });
    }

    // Only owner or admin can delete
    if (req.user.role !== "admin" && post.user.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized to delete post" });
    }

    // Delete all comments associated with the post
    await Comment.deleteMany({ post: post._id });

    // Delete media files from Cloudinary
    await deleteMediaArrayFromCloudinary(post.media);

    // Delete the post from DB
    await post.deleteOne();

    res.json({ success: true, message: "Post, comments, and media deleted" });

    // emit to home page and post modal for instant delete
    const sender = req.get("x-socket-id"); // may be undefined
    io.to("app")
      .except(sender)
      .emit("post:deleted", { postId: post._id.toString() });
    io.to(`post:${post._id}`).except(sender).emit("post:deleted", {
      postId: post._id.toString(),
    });

    if (req.user.role === "admin") {
      const { deletionReason } = req.body;
      await createNotification({
        toUserId: post.user, // owner of the thread
        actorId: req.user.id,
        type: "post_delete",
        targetType: "Post",
        targetId: post._id,
        snapshot: {
          actorName: "Administration",
          actorAvatar: process.env.DEFAULT_AVATAR_PIC,
          postTitle: deletionReason || "Group rules violation",
          postId: post._id,
        },
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Toggle like on post
export const toggleLikePost = async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.id; // always use string id from token

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return res
        .status(404)
        .json({ success: false, message: "Post not found" });
    }

    // Check if user already liked the post
    const hasLiked = post.likes.some((id) => id.toString() === userId);

    // Atomic update
    const updatedPost = await Post.findByIdAndUpdate(
      postId,
      hasLiked
        ? { $pull: { likes: userId } } // unlike
        : { $addToSet: { likes: userId } }, // like (add only if not exists)
      { new: true }
    );

    // Send updated likes count
    res.status(200).json({
      success: true,
      message: hasLiked ? "Unliked post" : "Liked post",
      likesCount: updatedPost.likes.length,
      userLiked: !hasLiked,
    });
    const payload = {
      postId,
      likesCount: updatedPost.likes.length,
      userLiked: !hasLiked,
    };
    // for other users, userLiked is usually irrelevant; keep it out unless you personalize per-subscriber
    const sender = req.get("x-socket-id"); // may be undefined
    io.to("app").except(sender).emit("post:liked", payload);
    io.to(`post:${postId}`).except(sender).emit("post:liked", payload);
    if (!hasLiked) {
      await createNotification({
        toUserId: post.user, // owner of the thread
        actorId: userId,
        type: "post_like",
        targetType: "Post",
        targetId: postId,
        snapshot: {
          actorName: req.user.name,
          actorAvatar: req.user.profilePic?.url,
          postTitle: post?.title,
          postId,
        },
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
