import express from "express";
import requireAuth from "../middleware/requireAuth.js";
import {
  startConversation,
  getConversations,
  getMessages,
  sendMessage,
  deleteMessage,
  markMessagesAsSeen,
  editMessage,
} from "../controllers/chatController.js";

const router = express.Router();

router.get("/list", requireAuth, getConversations);

router.get("/:conversationId/messages", requireAuth, getMessages);

router.post("/start", requireAuth, startConversation);

router.post("/:conversationId/send", requireAuth, sendMessage);

router.post("/:messageId/edit", requireAuth, editMessage);

router.post("/:conversationId/markSeen", requireAuth, markMessagesAsSeen);

router.delete("/:messageId/delete", requireAuth, deleteMessage);

export default router;
