// pages/ConversationPage.jsx
import { useParams, useNavigate } from "react-router-dom";
import { useContext, useEffect, useMemo } from "react";
import { AuthContext } from "../../context/AuthContext";
import { useChatQuery } from "../../hooks/ReactQueryHooks/useChatQuery.js";
import MessagesPane from "./MessagesPane.jsx";
import { FiChevronLeft } from "react-icons/fi";
import { isUserOnline } from "../../utils/userUtils.js";
import { useState } from "react";
import Profile from "../Profile.jsx";
import usePeerTyping from "../../hooks/usePeerTyping.js";
import PeerTyping from "../../components/PeerTyping.jsx";

export default function ConversationPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { authUser, socket, onlineUsers } = useContext(AuthContext);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const {
    conversationsQuery,
    messagesQuery,
    sendMessage,
    editMessage,
    deleteMessage,
    markMessagesAsSeen,
  } = useChatQuery(conversationId);

  // Try to get header info from cached conversations
  const { otherMember, title, avatar, isOnline } = useMemo(() => {
    const conv = conversationsQuery.data?.conversations?.find(
      (c) => c._id === conversationId
    );
    const other = conv?.members?.find((m) => m._id !== authUser?.id);
    return {
      otherMember: other, // get other member full data from db
      title: other?.name || "Chat",
      avatar: other?.profilePic?.url,
      isOnline: isUserOnline(other?._id, onlineUsers),
    };
  }, [conversationsQuery.data, conversationId, authUser?.id]);

  // notify is other user is typing
  const isPeerTyping = usePeerTyping(conversationId);

  // realtime room subscription (guard inside the effect, not by skipping the effect)
  useEffect(() => {
    if (!socket || !conversationId) return;

    const subscribe = () =>
      socket.emit("conversation:subscribe", conversationId);
    subscribe(); // initial
    socket.on("connect", subscribe); // re-subscribe after reconnect

    return () => {
      socket.off("connect", subscribe);
      socket.emit("conversation:unsubscribe", conversationId);
    };
  }, [socket, conversationId]);

  return (
    <div className="h-[100dvh] lg:w-[50vw] lg:m-auto lg:border-2 lg:rounded-xl lg:border-gray-400 flex flex-col bg-white/75">
      {/* Sticky header (WhatsApp-ish) */}
      <div className="sticky top-0 z-10 flex items-center gap-3 px-3 py-2 border-b border-gray-400 bg-white">
        <button
          onClick={() => navigate(-1)}
          className="p-2 -ml-2 rounded-full hover:bg-gray-100"
          aria-label="Back"
        >
          <FiChevronLeft className="w-6 h-6" />
        </button>
        <div
          className="relative flex items-center gap-2"
          onClick={() => setIsProfileOpen(true)}
        >
          <img
            src={avatar || "/avatars/default.png"}
            alt=""
            className="w-9 h-9 rounded-full object-cover"
          />
          {isOnline && (
            <div
              className="absolute bottom-0.5 left-6.5 bg-green-600 opacity-95 text-white text-xs 
              font-semibold px-1.5 py-1.5 mr-4 rounded-full"
            ></div>
          )}
          <div className="flex flex-col gap-1">
            <span className="font-semibold text-xl leading-4">{title}</span>
            {/* {isPeerTyping && (
              <span className="text-xs tracking-wider pl-0.5">Typing...</span>
            )} */}
            {isPeerTyping && <PeerTyping />}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 min-h-0 bg-[#faebd7a5]">
        <MessagesPane
          conversationId={conversationId}
          messagesQuery={messagesQuery}
          sendMessage={sendMessage}
          editMessage={editMessage}
          deleteMessage={deleteMessage}
          markMessagesAsSeen={markMessagesAsSeen}
          otherMemberId={otherMember?._id}
        />
      </div>

      {/* Other user Profile modal */}
      {isProfileOpen && (
        <Profile
          otherUser={otherMember}
          onClose={() => setIsProfileOpen(false)}
        />
      )}
    </div>
  );
}
