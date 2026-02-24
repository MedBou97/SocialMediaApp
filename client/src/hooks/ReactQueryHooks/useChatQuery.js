import * as api from "../../api/chat.js";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

export function useChatQuery(conversationId) {
  const qc = useQueryClient();

  // ************* QUERIES *************
  const conversationsQuery = useInfiniteQuery({
    queryKey: ["conversations"],
    queryFn: ({ pageParam }) =>
      api.getConversations({ cursor: pageParam, limit: 20 }),
    getNextPageParam: (last) => last?.nextCursor ?? undefined,
    select: (data) => {
      const conversations = data.pages.flatMap((p) => p.items ?? []);

      // always trust the newest page’s unseenCount (page 0)
      const totalUnseenMessages = data.pages.length
        ? data.pages[0].totalUnseenMessages || 0
        : 0;
      return { conversations, totalUnseenMessages, raw: data };
    },
  });

  const messagesQuery = useInfiniteQuery({
    queryKey: ["messages", conversationId],
    queryFn: ({ pageParam }) =>
      api.getMessages({ conversationId, cursor: pageParam, limit: 20 }),
    getNextPageParam: (last) => last?.nextCursor ?? undefined,
    enabled: !!conversationId,
    select: (data) => {
      const messages = data.pages.flatMap((p) => p.items ?? []);
      return { messages, raw: data };
    },
  });

  // ************* MUTATIONS *************
  const startConversation = useMutation({
    mutationFn: ({ receiverUserId }) =>
      api.startConversation({ receiverUserId }),
    onSuccess: (conversation) => {
      qc.setQueryData(["conversations"], (old) => {
        if (!old?.pages?.length) return old;
        const conversations = old.pages.flatMap((p) => p.items ?? []);
        const exists = conversations.some((c) => c._id === conversation._id);
        if (exists) return old;
        const newFirstPage = {
          ...old.pages[0],
          items: [conversation, ...old.pages[0].items],
        };
        return { ...old, pages: [newFirstPage, ...old.pages.slice(1)] };
      });
    },
  });

  const sendMessage = useMutation({
    mutationFn: ({ conversationId, content }) =>
      api.sendMessage({ conversationId, content }),
    onSuccess: (message) => {
      // update messages list
      qc.setQueryData(["messages", conversationId], (old) => {
        if (!old?.pages?.length) return old;
        const newFirstPage = {
          ...old.pages[0],
          items: [...old.pages[0].items, message], // ************* might change the order later *************
        };
        return { ...old, pages: [newFirstPage, ...old.pages.slice(1)] };
      });
      // update conversation lastMessage and updatedAt
      qc.setQueryData(["conversations"], (old) => {
        if (!old?.pages?.length) return old;
        const conversations = old.pages.flatMap((p) => p.items ?? []);
        const convIdx = conversations.findIndex(
          (c) => c._id === message.conversation
        );
        if (convIdx === -1) return old;
        const conv = conversations[convIdx];
        const updatedConv = {
          ...conv,
          lastMessage: message,
          updatedAt: message.createdAt,
        };
        // move this conversation to the top
        const newConversations = [
          updatedConv,
          ...conversations.slice(0, convIdx),
          ...conversations.slice(convIdx + 1),
        ];
        const newFirstPage = { ...old.pages[0], items: newConversations };
        return { ...old, pages: [newFirstPage, ...old.pages.slice(1)] };
      });
    },
  });

  // edit message
  const editMessage = useMutation({
    mutationFn: ({ messageId, content }) =>
      api.editMessage({ messageId, content }),
    onSuccess: (message) => {
      const conversationId = message.conversation;
      // update messages list
      qc.setQueryData(["messages", conversationId], (old) => {
        if (!old?.pages?.length) return old;
        const newPages = old.pages.map((pg) => {
          const newItems = pg.items?.map((m) =>
            m._id === message._id
              ? {
                  ...m,
                  content: message.content,
                  updatedAt: message.updatedAt,
                  isEdited: true,
                }
              : m
          );
          return { ...pg, items: newItems };
        });
        return { ...old, pages: newPages };
      });
      // update conversation lastMessage if needed
      qc.setQueryData(["conversations"], (old) => {
        if (!old?.pages?.length) return old;
        const conversations = old.pages.flatMap((p) => p.items ?? []);
        const convIdx = conversations.findIndex(
          (c) => c._id === conversationId
        );
        if (convIdx === -1) return old;
        const conv = conversations[convIdx];
        if (conv.lastMessage?._id !== message._id) return old;
        // update the content and editedAt of lastMessage
        const updatedConv = {
          ...conv,
          lastMessage: {
            ...conv.lastMessage,
            content: message.content,
            updatedAt: message.updatedAt,
          },
        };
        const newConversations = [
          ...conversations.slice(0, convIdx),
          updatedConv,
          ...conversations.slice(convIdx + 1),
        ];
        const newFirstPage = { ...old.pages[0], items: newConversations };
        return { ...old, pages: [newFirstPage, ...old.pages.slice(1)] };
      });
    },
  });

  // mark messages as seen
  const markMessagesAsSeen = useMutation({
    mutationFn: (conversationId) => api.markMessagesAsSeen(conversationId),
    onSuccess: ({ userId }) => {
      // update messages list
      qc.setQueryData(["messages", conversationId], (old) => {
        if (!old?.pages?.length) return old;
        const newPages = old.pages.map((pg) => {
          // mark messages from other members as seen
          const newItems = pg.items?.map((m) => {
            if (m.isSeen) return m;
            if (m.sender?._id === userId) return m; // skip my own messages
            return { ...m, isSeen: true };
          });
          return { ...pg, items: newItems };
        });
        return { ...old, pages: newPages };
      });
      // update conversations unseenCount
      qc.setQueryData(["conversations"], (old) => {
        if (!old?.pages?.length) return old;
        const conversations = old.pages.flatMap((p) => p.items ?? []);
        const convIdx = conversations.findIndex(
          (c) => c._id === conversationId
        );
        if (convIdx === -1) return old;
        const conv = conversations[convIdx];
        if ((conv.unseenCount || 0) <= 0) return old;
        const updatedConv = { ...conv, unseenCount: 0 };

        // adjust totalUnseenMessages in page 0
        const totalUnseenMessages =
          (old.pages[0].totalUnseenMessages || 0) - (conv.unseenCount || 0);
        old.pages[0].totalUnseenMessages = Math.max(0, totalUnseenMessages);

        // update this conversation in place (no reordering)
        const newConversations = [
          ...conversations.slice(0, convIdx),
          updatedConv,
          ...conversations.slice(convIdx + 1),
        ];
        const newFirstPage = { ...old.pages[0], items: newConversations };
        return { ...old, pages: [newFirstPage, ...old.pages.slice(1)] };
      });
    },
  });

  // delete message (soft delete)
  const deleteMessage = useMutation({
    mutationFn: ({ messageId }) => api.deleteMessage({ messageId }),
    onSuccess: ({ messageId, conversationId }) => {
      // update messages list
      qc.setQueryData(["messages", conversationId], (old) => {
        if (!old?.pages?.length) return old;
        const newPages = old.pages.map((pg) => {
          const newItems = pg.items?.map((m) =>
            m._id === messageId
              ? { ...m, content: "This message was deleted", isDeleted: true }
              : m
          );
          return { ...pg, items: newItems };
        });
        return { ...old, pages: newPages };
      });
      // update conversation lastMessage if needed
      qc.setQueryData(["conversations"], (old) => {
        if (!old?.pages?.length) return old;
        const conversations = old.pages.flatMap((p) => p.items ?? []);
        const convIdx = conversations.findIndex(
          (c) => c._id === conversationId
        );
        if (convIdx === -1) return old;
        const conv = conversations[convIdx];
        if (conv.lastMessage?._id !== messageId) return old;
        // add the text "This message was deleted" to lastMessage
        const updatedConv = {
          ...conv,
          lastMessage: {
            ...conv.lastMessage,
            isDeleted: true,
            content: "This message was deleted",
          },
        };
        const newConversations = [
          ...conversations.slice(0, convIdx),
          updatedConv,
          ...conversations.slice(convIdx + 1),
        ];
        const newFirstPage = { ...old.pages[0], items: newConversations };
        return { ...old, pages: [newFirstPage, ...old.pages.slice(1)] };
      });
    },
  });

  return {
    conversationsQuery,
    messagesQuery,
    startConversation,
    sendMessage,
    markMessagesAsSeen,
    deleteMessage,
    editMessage,
  };
}
