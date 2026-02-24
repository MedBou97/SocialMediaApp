// components/chat/MessagesPane.jsx
import { useEffect, useMemo, useRef, useState, useContext } from "react";
import MessageBubble from "./MessageBubble.jsx";
import MessageInput from "./MessageInput.jsx";
import { AuthContext } from "../../context/AuthContext";
import LoadingSpinner from "../../components/LoadingSpinner.jsx";

export default function MessagesPane({
  conversationId,
  messagesQuery,
  sendMessage,
  editMessage, // ⬅ pass this in from useChatQuery
  deleteMessage, // ⬅ pass this too
  markMessagesAsSeen,
  otherMemberId,
}) {
  const { authUser } = useContext(AuthContext);
  const myId = authUser?.id;

  const scrollRef = useRef(null);
  const [atBottom, setAtBottom] = useState(true);

  // EDIT STATE (WhatsApp style)
  const [editing, setEditing] = useState(null);
  // editing = { id, original, draft }

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    status,
    error,
  } = messagesQuery || {};

  // Flatten and (safely) sort by createdAt ascending
  const messages = useMemo(() => {
    const items = data?.messages ?? [];
    return [...items].sort(
      (a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)
    );
  }, [data]);

  useEffect(() => {
    if (!conversationId) return;
    markMessagesAsSeen?.mutate(conversationId);
  }, [conversationId]); // eslint-disable-line

  useEffect(() => {
    const sc = scrollRef.current;
    if (!sc) return;
    if (atBottom) sc.scrollTop = sc.scrollHeight;
  }, [conversationId, messages.length, atBottom]);

  const handleScroll = async (e) => {
    const sc = e.currentTarget;
    if (sc.scrollTop < 80 && hasNextPage && !isFetchingNextPage) {
      const prevHeight = sc.scrollHeight;
      await fetchNextPage();
      const newHeight = sc.scrollHeight;
      sc.scrollTop = newHeight - prevHeight + sc.scrollTop;
    }
    const threshold = 40;
    setAtBottom(
      Math.abs(sc.scrollHeight - sc.clientHeight - sc.scrollTop) < threshold
    );
  };

  // Compose or Save (depending on mode)
  const handleSubmit = (text) => {
    const content = text.trim();
    if (!content) return;

    if (editing) {
      editMessage.mutate(
        { messageId: editing.id, content },
        { onSuccess: () => setEditing(null) }
      );
      return;
    }
    sendMessage.mutate({ conversationId, content });
  };

  const requestEditFromBubble = (m) => {
    if (!(m.sender === myId || m.sender?._id === myId) || m.isDeleted) return;
    setEditing({
      id: m._id,
      original: m.content || "",
      draft: m.content || "",
    });
  };

  const cancelEdit = () => setEditing(null);

  return (
    <div className="h-full flex flex-col">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-2 sm:px-4 py-3"
      >
        {status === "pending" && <LoadingSpinner />}
        {status === "error" && (
          <div className="text-red-500 text-sm">
            Failed to load messages: {String(error)}
          </div>
        )}

        {messages.length === 0 && status === "success" ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <p className="text-sm">No messages yet.</p>
            <p className="text-sm">Say hi 👋</p>
          </div>
        ) : (
          <ul className="space-y-2">
            {messages.map((m) => (
              <li key={m._id}>
                <MessageBubble
                  message={m}
                  isMine={m.sender === myId || m.sender?._id === myId}
                  onEditRequest={requestEditFromBubble}
                  onDelete={() => deleteMessage.mutate({ messageId: m._id })}
                />
              </li>
            ))}
          </ul>
        )}

        {isFetchingNextPage && (
          <div className="mt-3 text-center text-xs text-gray-500">
            Loading older…
          </div>
        )}
      </div>

      {/* Composer (compose OR edit) */}
      <div className="border-t border-gray-400 p-2 sm:p-3">
        {editing && (
          <div className="mb-1 flex items-center justify-between text-xs px-2">
            <span className="text-blue-600 font-medium">Editing</span>
            <button
              onClick={cancelEdit}
              className="px-2 py-0.5 rounded-md bg-gray-100 hover:bg-gray-200"
            >
              Cancel
            </button>
          </div>
        )}

        <MessageInput
          mode={editing ? "edit" : "compose"}
          value={editing ? editing.draft : undefined}
          onChange={
            editing ? (v) => setEditing((e) => ({ ...e, draft: v })) : undefined
          }
          onSubmit={handleSubmit}
          onCancel={editing ? cancelEdit : undefined}
          disabled={sendMessage.isPending || editMessage.isPending}
          conversationId={conversationId}
          otherMemberId={otherMemberId}
        />
      </div>
    </div>
  );
}
