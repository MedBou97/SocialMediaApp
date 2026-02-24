import Conversation from "../models/ConversationModel.js";
import Message from "../models/MessageModel.js";
import User from "../models/UserModel.js";
import { io, userSocketsMap } from "../server.js";

// function to delete conversation that has no messages by looking at lastMessage field
export const cleanUpEmptyConversations = async () => {
  try {
    const result = await Conversation.deleteMany({
      lastMessage: { $exists: false },
    });
  } catch (err) {
    console.error("Error cleaning up conversations:", err);
  }
};

// run this function periodically using a cron job or a scheduler like node-cron
export const permanentlyDeleteOldMessages = async () => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate()); // 1 day ago
    const result = await Message.deleteMany({
      isDeleted: true,
      updatedAt: { $lt: cutoffDate },
    });
  } catch (err) {
    console.error("Error permanently deleting old messages:", err);
  }
};

// Call it every 24 hours to clean up old (soft) deleted messages
setInterval(() => {
  permanentlyDeleteOldMessages();
  cleanUpEmptyConversations();
}, 24 * 60 * 60 * 1000); // every 24 hours

// helper to check if a user is in a socket.io room
async function isUserInRoom(userId, room) {
  const sockets = await io.in(room).fetchSockets(); // all sockets in this room
  return sockets.some((s) => s.data.userId === userId);
}

// Start or get conversation between two users
export const startConversation = async (req, res) => {
  try {
    const myId = String(req.user.id);
    const receiverUserId = String(req.body.receiverUserId);

    if (!receiverUserId) {
      return res
        .status(400)
        .json({ success: false, message: "receiverUserId is required" });
    }
    if (myId === receiverUserId) {
      return res
        .status(400)
        .json({ success: false, message: "Cannot DM yourself" });
    }

    const ids = [myId, receiverUserId].sort();

    const conversation = await Conversation.findOneAndUpdate(
      { "members.0": ids[0], "members.1": ids[1] },
      { $setOnInsert: { members: ids } },
      { new: true, upsert: true }
    )
      .populate("members", "name profilePic bio email")
      .populate("lastMessage", "content sender createdAt seen"); // for consistency

    res.json({
      success: true,
      conversation,
      message: "Conversation started successfully",
    });

    // Tell the *other* participant there’s a new convo
    const receiverSocketId = userSocketsMap[receiverUserId];
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("conversation:new", { conversation });
    }
  } catch (error) {
    if (error?.code === 11000) {
      const ids = [String(req.user.id), String(req.body.receiverUserId)].sort();
      const existing = await Conversation.findOne({
        "members.0": ids[0],
        "members.1": ids[1],
      })
        .populate("members", "name profilePic bio email")
        .populate("lastMessage", "content sender createdAt seen");

      if (existing) {
        return res.json({
          success: true,
          conversation: existing,
          message: "Conversation started successfully",
        });
      }
    }
    console.error("startConversation error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get my conversations with unseen message count
export const getConversations = async (req, res) => {
  try {
    const myId = req.user.id;

    const limit = Math.min(parseInt(req.query.limit || "20", 10), 100);
    const cursor = req.query.cursor; // ISO date or _id for keyset pagination

    const filter = { members: myId };
    if (cursor) filter.updatedAt = { $lt: new Date(cursor) };

    const rows = await Conversation.find(filter)
      .populate({
        path: "members",
        select: "name profilePic bio email isBanned banInfo",
        populate: {
          path: "banInfo.by",
          select: "name",
        },
      })
      .populate("lastMessage", "content sender createdAt seen")
      .sort({ updatedAt: -1 })
      .limit(limit + 1)
      .lean();

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1].updatedAt : null;

    if (!items || items.length === 0) {
      return res.json({
        success: true,
        items: [],
        message: "No conversations found",
      });
    }

    // total of unseen messages
    let totalUnseenMessages = 0;

    // Calculate unseen messages count for each conversation
    const conversationsWithUnseen = await Promise.all(
      items.map(async (conversation) => {
        const unseenCount = await Message.countDocuments({
          conversation: conversation._id,
          seen: false, // Only unread messages
          sender: { $ne: myId }, // Not sent by me
        });
        totalUnseenMessages += unseenCount;
        return {
          ...conversation,
          unseenCount, // unseen count per conversation
        };
      })
    );

    res.json({
      success: true,
      items: conversationsWithUnseen,
      nextCursor,
      totalUnseenMessages,
      message: "Conversations fetched successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get messages of a conversation
export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const limit = Math.min(parseInt(req.query.limit || "20", 10), 100);
    const cursor = req.query.cursor;

    const filter = { conversation: conversationId };
    if (cursor) filter.createdAt = { $lt: new Date(cursor) };

    const rows = await Message.find(filter)
      .populate("sender", "name profilePic")
      .sort({ createdAt: -1, _id: -1 }) // tie-breaker
      .limit(limit + 1)
      .lean();

    if (!rows.length) {
      return res.json({ success: true, items: [], nextCursor: null });
    }

    const hasMore = rows.length > limit;
    const pageDesc = hasMore ? rows.slice(0, limit) : rows;

    // Return ASC for rendering oldest->newest
    const items = [...pageDesc].reverse();
    const nextCursor = hasMore ? items[0].createdAt : null;

    res.json({ success: true, items, nextCursor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Send a new message
// don't forget to allow only specific number of messages to stay in the database and delete older messages
export const sendMessage = async (req, res) => {
  try {
    const myId = req.user.id;
    const { conversationId } = req.params;
    const { content } = req.body; // might have attachment later
    // Validate content
    if (!content || !content.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Post content is required" });
    }

    // Create the message
    const message = await Message.create({
      conversation: conversationId,
      sender: myId,
      content,
    });

    // Update lastMessage in conversation
    const conversation = await Conversation.findByIdAndUpdate(
      conversationId,
      { lastMessage: message._id, updatedAt: Date.now() },
      { new: true }
    )
      .populate("members", "name profilePic")
      .populate("lastMessage", "content sender createdAt seen");

    res.status(201).json({ success: true, message });

    // Find the receiver
    const receiverUserId = conversation.members
      .find((member) => member._id.toString() !== myId)
      ?._id.toString();

    const room = `conv:${conversationId}`;
    const isReceiverViewing = await isUserInRoom(receiverUserId, room);

    // Emit message to receiver if online
    const receiverSocketId = userSocketsMap[receiverUserId];
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("message:new", {
        conversationId,
        message,
        isReceiverViewing,
      });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Edit message content
export const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const myId = req.user.id;
    const { content } = req.body;

    // Validate content
    if (!content || !content.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Message content is required" });
    }
    // Find the message
    const message = await Message.findById(messageId);
    if (!message) {
      return res
        .status(404)
        .json({ success: false, message: "Message not found" });
    }
    // Check permission
    if (message.sender.toString() !== myId) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to edit this message",
      });
    }
    message.content = content;
    message.isEdited = true;
    await message.save();
    res.status(200).json({ success: true, message });

    // Notify receiver in real-time
    const conversation = await Conversation.findById(message.conversation);
    const receiverId = conversation.members.find(
      (id) => id.toString() !== myId
    );
    const receiverSocketId = userSocketsMap[receiverId];
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("message:edit", {
        message,
      });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Mark all messages as seen in a conversation
export const markMessagesAsSeen = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const myId = req.user.id;

    // Only mark messages not sent by me
    const result = await Message.updateMany(
      { conversation: conversationId, sender: { $ne: myId }, seen: false },
      { $set: { seen: true } }
    );

    res.status(200).json({
      success: true,
      userId: myId,
      message: `messages marked as seen`,
    });

    // Notify sender in real-time
    const conversation = await Conversation.findById(conversationId);
    const receiverId = conversation.members.find(
      (id) => id.toString() !== myId
    );
    const receiverSocketId = userSocketsMap[receiverId];
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("message:seen", {
        conversationId,
      });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Soft delete a message (replace with placeholder)
// Soft delete a message (server)
export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const myId = req.user.id;

    // 1) Load & authorize
    const message = await Message.findById(messageId);
    if (!message) {
      return res
        .status(404)
        .json({ success: false, message: "Message not found" });
    }
    if (message.sender.toString() !== myId) {
      return res
        .status(403)
        .json({ success: false, message: "Not authorized" });
    }

    // 2) Soft-delete
    if (!message.isDeleted) {
      message.isDeleted = true;
      message.content = "This message was deleted";
      // optional: message.editedAt = new Date();
      await message.save();
    }

    // 3) No need to change conversation.lastMessage:
    // if it pointed to this message, the populated content now shows the placeholder.
    const conversationId = message.conversation;
    const conversation = await Conversation.findById(conversationId).populate(
      "lastMessage"
    );

    res.status(200).json({
      success: true,
      messageId,
      conversationId,
      message: "Message was deleted",
    });

    // Notify receiver in real-time
    const receiverId = conversation.members.find(
      (id) => id.toString() !== myId
    );
    const receiverSocketId = userSocketsMap[receiverId];

    if (receiverSocketId) {
      io.to(receiverSocketId).emit("message:delete", {
        conversationId: conversation._id,
        messageId,
      });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
