import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }], // 2 users for 1-on-1 chat
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },
  },
  { timestamps: true }
);

// // Ensure members are always sorted so that [A,B] is the same as [B,A]
// conversationSchema.pre("save", function (next) {
//   if (this.members?.length === 2) {
//     this.members = this.members.sort(); // ensure consistent order
//   }
//   next();
// });

// /** 1) Enforce uniqueness (one conversation per pair of users) */
// conversationSchema.index({ members: 1 }, { unique: true });

// /** 2) Fast “my inbox” queries: conversations by user ordered by updatedAt desc */
// conversationSchema.index({ members: 1, updatedAt: -1 });

// Ensure sorted order (you already do this):
conversationSchema.pre("save", function (next) {
  if (Array.isArray(this.members) && this.members.length === 2) {
    // Cast to strings first to keep sort stable
    this.members = this.members.map(String).sort();
  }
  next();
});

// ✅ use positional unique index for pairs:
conversationSchema.index({ "members.0": 1, "members.1": 1 }, { unique: true });

// (optional but fine)
conversationSchema.index({ "members.0": 1, updatedAt: -1 });
conversationSchema.index({ "members.1": 1, updatedAt: -1 });

const Conversation =
  mongoose.models.Conversation ||
  mongoose.model("Conversation", conversationSchema);
export default Conversation;
