// models/Notification.js
import mongoose from "mongoose";

const notifSchema = new mongoose.Schema(
  {
    // who should receive this notification
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
      required: true,
    },

    // who caused it
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // what happened
    type: {
      type: String,
      enum: [
        "post_like",
        "post_comment",
        "post_delete",
        "comment_reply",
        "comment_like",
        "comment_delete",
      ],
      required: true,
      index: true,
    },

    // the primary target (polymorphic ref)
    targetType: { type: String, enum: ["Post", "Comment"], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },

    // helpful denormalized fields for quick rendering (avoid extra joins)
    snapshot: {
      postTitle: String,
      commentSnippet: String,
      actorName: String,
      actorAvatar: String,
      postId: mongoose.Schema.Types.ObjectId, // handy in the ui
      parentCommentId: { type: mongoose.Schema.Types.ObjectId, default: null }, // if exists, than this is a reply
      commentId: { type: mongoose.Schema.Types.ObjectId, default: null }, // handy in the ui
    },

    // state
    isRead: { type: Boolean, default: false, index: true },
    readAt: { type: Date },

    // optional grouping key if you later batch similar events
    groupKey: { type: String, index: true },
  },
  { timestamps: true }
);

// compound index for inbox queries
notifSchema.index({ user: 1, isRead: 1, createdAt: -1, _id: -1 });

export default mongoose.models.Notification ||
  mongoose.model("Notification", notifSchema);
