import Notification from "../models/NotificationModel.js";
import { io, userSocketsMap } from "../server.js"; // <-- import io here

const KEEP_MAX = 40; // max number of notifs to keep per user, delete older ones

// Keep newest 30; delete everything else for this user
async function pruneUserNotifications(userId) {
  const unSeen = await Notification.countDocuments({
    user: userId,
    isRead: false,
  });

  // Get the IDs of the newest 30
  const keep = await Notification.find({ user: userId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(unSeen > KEEP_MAX ? unSeen : KEEP_MAX)
    .select("_id")
    .lean();

  // If user has <= 30, this deleteMany will be a no-op
  const keepIds = keep.map((d) => d._id);
  await Notification.deleteMany({
    user: userId,
    _id: { $nin: keepIds },
  });
}

export const createNotification = async ({
  toUserId,
  actorId,
  type,
  targetType,
  targetId,
  snapshot,
}) => {
  if (!toUserId || String(toUserId) === String(actorId)) return;

  const doc = await Notification.create({
    user: toUserId,
    actor: actorId,
    type,
    targetType,
    targetId,
    snapshot,
  });

  // push realtime
  const payload = { item: doc.toObject() };

  const receiverSocketId = userSocketsMap[toUserId];
  if (receiverSocketId)
    io.to(receiverSocketId).emit("notification:new", payload); // { newNotif, unReadCount }

  // prune in the background
  setImmediate(() => {
    pruneUserNotifications(toUserId).catch((err) =>
      console.error("Prune notifications error:", err)
    );
  });
};

// GET all notification
export const listNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = Math.min(parseInt(req.query.limit || "20", 10), 100);
    const cursor = req.query.cursor; // ISO date or _id for keyset pagination

    const filter = { user: userId };
    if (cursor) filter.createdAt = { $lt: new Date(cursor) };

    const rows = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit + 1)
      .lean();

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1].createdAt : null;

    const unread = await Notification.countDocuments({
      user: userId,
      isRead: false,
    });

    res.status(200).json({ success: true, items, nextCursor, unread });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /notifications/:id/read
export const markRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const n = await Notification.findOneAndUpdate(
      { _id: id, user: userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } },
      { new: true }
    );
    if (!n)
      return res.status(404).json({ success: false, message: "Not found" });

    res.status(200).json({ success: true, notification: n });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /notifications/read-all
export const markAllRead = async (req, res) => {
  try {
    const userId = req.user.id;

    await Notification.updateMany(
      { user: userId, isRead: false },
      { $set: { isRead: true, readAt: new Date() } }
    );
    // const unread = 0; // after mark all

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    const n = await Notification.findById(id);
    if (!n) {
      return res
        .status(404)
        .json({ success: false, message: "notification not found" });
    }
    await n.deleteOne();
    res.json({ success: true, message: "Notification deleted" });
  } catch (err) {
    res
      .status(500)
      .json({ success: false, message: "Failed to delete notification" });
  }
};
