import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
    },
    profilePic: {
      url: String,
      public_id: String,
    },
    bio: String,
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    // Admin moderation fields:
    isBanned: { type: Boolean, default: false },
    banInfo: {
      reason: String,
      by: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // which admin blocked
    },
    notificationsUnread: Number,
  },
  { timestamps: true }
);

userSchema.index({ isBanned: 1 });
const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
