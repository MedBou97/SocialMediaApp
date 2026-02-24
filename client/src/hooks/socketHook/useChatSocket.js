import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import { markMessagesAsSeen } from "../../api/chat";

export function useChatRealTime() {
  const qc = useQueryClient();
  const { socket } = useContext(AuthContext);

  // helpers
  const setAllMessagePages = (conversationId, mapper) => {
    qc.setQueryData(["messages", conversationId], (old) => {
      if (!old?.pages?.length) return old;
      const pages = old.pages.map((page) => ({
        ...page,
        items: page.items.map(mapper),
      }));
      return { ...old, pages };
    });
  };

  const removeFromAllMessagePages = (conversationId, messageId) => {
    qc.setQueryData(["messages", conversationId], (old) => {
      if (!old?.pages?.length) return old;
      const pages = old.pages.map((page) => ({
        ...page,
        items: page.items.filter((m) => m._id !== messageId),
      }));
      return { ...old, pages };
    });
  };

  useEffect(() => {
    if (!socket) return;

    const onNewConversation = (payload) => {
      // support either { conversation } or { conv }
      const conversation = payload?.conversation || payload?.conv;
      if (!conversation?._id) return;

      qc.setQueryData(["conversations"], (old) => {
        if (!old?.pages?.length) return old;

        // already present?
        const exists = old.pages.some(
          (pg) =>
            Array.isArray(pg.items) &&
            pg.items.some((c) => c._id === conversation._id)
        );
        if (exists) return old;

        const first = old.pages[0] ?? { items: [], totalUnseenMessages: 0 };
        const newFirst = {
          ...first,
          // put it on top of the first page
          items: [conversation, ...(first.items || [])],
        };
        return { ...old, pages: [newFirst, ...old.pages.slice(1)] };
      });
    };

    // --- MESSAGE SENT ---
    const onMessageSent = ({ conversationId, message, isReceiverViewing }) => {
      // add to messages list
      qc.setQueryData(["messages", conversationId], (old) => {
        if (!old) {
          return {
            pages: [{ items: [message], nextCursor: null }],
            pageParams: [undefined],
          };
        }

        if (!old?.pages?.length) return old;
        const newFirstPage = {
          ...old.pages[0],
          items: [message, ...old.pages[0].items],
        };
        return { ...old, pages: [newFirstPage, ...old.pages.slice(1)] };
      });
      // mark messages as seen if receiver is viewing this conversation
      if (isReceiverViewing) {
        socket.emit("message:markSeenOnSenderSocket", {
          conversationId,
        });
        // reconcile with the back end and mark them as seen
        markMessagesAsSeen(conversationId);
      }
      // update conversation last message + unseen count + move to top
      qc.setQueryData(["conversations"], (old) => {
        if (!old?.pages?.length) return old;
        const newPages = old.pages.map((pg) => {
          const newItems = pg.items?.map((c) => {
            if (c._id !== conversationId) return c;
            return {
              ...c,
              lastMessage: message,
              unseenCount: isReceiverViewing ? 0 : c.unseenCount + 1,
            };
          });
          // put conversation with new message on top of first page
          if (pg === old.pages[0]) {
            const sortedItems = [
              ...newItems.filter((c) => c._id === conversationId),
              ...newItems.filter((c) => c._id !== conversationId),
            ];
            return {
              ...pg,
              items: sortedItems,
              totalUnseenMessages: isReceiverViewing
                ? pg.totalUnseenMessages
                : (pg.totalUnseenMessages || 0) + 1,
            };
          }
          return { ...pg, items: newItems };
        });
        return { ...old, pages: newPages };
      });
    };

    // on message edited
    const onMessageEdited = ({ message }) => {
      const conversationId = message.conversation;
      setAllMessagePages(conversationId, (m) =>
        m._id === message._id
          ? {
              ...m,
              content: message.content,
              updatedAt: message.updatedAt,
              isEdited: true,
            }
          : m
      );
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
    };

    // on message deleted
    const onMessageDeleted = ({ conversationId, messageId }) => {
      // removeFromAllMessagePages(conversationId, messageId);
      setAllMessagePages(conversationId, (m) =>
        m._id === messageId
          ? { ...m, content: "This message was deleted", isDeleted: true }
          : m
      );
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
        // lastMessage was deleted + set last message content to "This message was deleted"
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
    };

    // on message seen
    const onMessageSeen = ({ conversationId }) => {
      // no need to find which messages were seen, just mark all as seen
      setAllMessagePages(conversationId, (m) => ({ ...m, seen: true }));
    };

    socket.on("conversation:new", onNewConversation);
    socket.on("message:new", onMessageSent);
    socket.on("message:edit", onMessageEdited);
    socket.on("message:delete", onMessageDeleted);
    socket.on("message:seen", onMessageSeen);

    return () => {
      socket.off("conversation:new", onNewConversation);
      socket.off("message:new", onMessageSent);
      socket.off("message:edit", onMessageEdited);
      socket.off("message:delete", onMessageDeleted);
      socket.off("message:seen", onMessageSeen);
    };
  }, [socket, qc]);
}
