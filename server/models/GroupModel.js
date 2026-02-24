import mongoose from "mongoose";

const groupSchema = new mongoose.Schema(
  {
    name: String,
    description: String,
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

const Group = mongoose.models.Group || mongoose.model("Group", userSchema);

export default Group;
