import User from "../models/UserModel.js";

// get users when current user searches by name/username/email
export const searchUsers = async (req, res) => {
  try {
    const myId = req.user.id;
    const q = (req.body.query || "").trim();
    const status = req.body.status || "active"; // 'active' | 'banned' | 'all'

    if (!q) {
      return res
        .status(400)
        .json({ success: false, message: "Search query is required" });
    }

    // Escape regex specials to prevent ReDoS / unintended patterns
    const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const safe = escapeRegex(q);
    const isEmailLike = q.includes("@");

    // status filter
    let statusFilter = {};
    if (status === "active") statusFilter = { isBanned: { $ne: true } };
    else if (status === "banned") statusFilter = { isBanned: true };

    const users = await User.find({
      _id: { $ne: myId },
      ...statusFilter,
      $or: [
        { name: { $regex: safe, $options: "i" } },
        // If it looks like an email, prefer a stricter match (case-insensitive exact),
        // otherwise allow contains-match on email too.
        isEmailLike
          ? { email: { $regex: `^${safe}$`, $options: "i" } }
          : { email: { $regex: safe, $options: "i" } },
      ],
    })
      .select("name profilePic bio email isBanned banInfo")
      .populate({
        path: "banInfo.by",
        select: "name",
      })
      .limit(20)
      .lean();

    res.json({ success: true, users, message: "Users fetched successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const countTotalUsers = async (req, res) => {
  try {
    // this also include the banned users
    const totalNumOfUsers = await User.countDocuments();
    res.json({
      success: true,
      totalNumOfUsers,
      message: "Users fetched successfully",
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
