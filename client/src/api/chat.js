import axios from "axios";

// get conversations
export const getConversations = async ({ cursor, limit = 20 }) => {
  const params = {};
  if (cursor) params.cursor = cursor;
  if (limit) params.limit = limit;

  const { data } = await axios.get("/api/chat/list", { params });
  if (!data?.success)
    throw new Error(data?.message || "--- Failed to fetch conversations");

  // { conversations, nextCursor, totalUnseenMessages}
  return {
    items: data.items,
    nextCursor: data.nextCursor,
    totalUnseenMessages: data.totalUnseenMessages || 0,
  };
};

// get messages in a conversation
export const getMessages = async ({ conversationId, cursor, limit = 20 }) => {
  const params = {};
  if (cursor) params.cursor = cursor;
  if (limit) params.limit = limit;
  const { data } = await axios.get(`/api/chat/${conversationId}/messages`, {
    params,
  });
  if (!data?.success)
    throw new Error(data?.message || "--- Failed to fetch messages");
  return {
    items: data.items,
    nextCursor: data.nextCursor,
  };
};

// create conversation
export const startConversation = async ({ receiverUserId }) => {
  try {
    const { data } = await axios.post("/api/chat/start", { receiverUserId });
    if (!data?.success) {
      throw new Error(data?.message || "Failed to create conversation");
    }
    return data.conversation;
  } catch (err) {
    console.error("Error creating conversation:", err.message);
  }
};

// create message
export const sendMessage = async ({ conversationId, content }) => {
  try {
    const { data } = await axios.post(`/api/chat/${conversationId}/send`, {
      content,
    });
    if (!data?.success) {
      throw new Error(data?.message || "Failed to send message");
    }
    return data.message;
  } catch (err) {
    console.error("Error sending message:", err.message);
  }
};

// edit message
export const editMessage = async ({ messageId, content }) => {
  try {
    const { data } = await axios.post(`/api/chat/${messageId}/edit`, {
      content,
    });
    if (!data?.success) {
      throw new Error(data?.message || "Failed to edit message");
    }
    return data.message;
  } catch (err) {
    console.error("Error editing message:", err.message);
  }
};

// mark messages as seen in a conversation
export const markMessagesAsSeen = async (conversationId) => {
  try {
    const { data } = await axios.post(`/api/chat/${conversationId}/markSeen`);
    if (!data?.success) {
      throw new Error(data?.message || "Failed to mark messages as seen");
    }
    return data;
  } catch (err) {
    console.error("Error marking messages as seen:", err.message);
  }
};

// delete message
export const deleteMessage = async ({ messageId }) => {
  try {
    const { data } = await axios.delete(`/api/chat/${messageId}/delete`);
    if (!data?.success) {
      throw new Error(data?.message || "Failed to delete message");
    }
    return data; // { messageId, conversationId }
  } catch (err) {
    console.error("Error deleting message:", err.message);
  }
};
