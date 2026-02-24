// models/MessageModel.js
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true, // cheap lookup by conversation
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    content: { type: String, required: true },
    attachment: { type: String },
    seen: { type: Boolean, default: false, index: true },
    isEdited: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

/** 1) Paging messages in a conversation by createdAt (keyset-friendly) */
messageSchema.index({ conversation: 1, createdAt: 1, _id: 1 });

/** 2) Count unseen per conversation (seen=false) and mark-seen updates */
messageSchema.index({ conversation: 1, seen: 1 });

/** 3) (Optional) Speed up unseen counts/updates even more with a partial index */
messageSchema.index(
  { conversation: 1, sender: 1, createdAt: -1 },
  { partialFilterExpression: { seen: false } }
);

const Message =
  mongoose.models.Message || mongoose.model("Message", messageSchema);

export default Message;
