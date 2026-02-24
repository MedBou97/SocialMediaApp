import { memo } from "react";
import PeerTyping from "../../components/PeerTyping";
import usePeerTyping from "../../hooks/usePeerTyping";
import { isUserOnline } from "../../utils/userUtils";

function ConversationRow({ conv, authUser, onlineUsers, onOpen }) {
  const isPeerTyping = usePeerTyping(conv._id);

  const otherMember = conv.members?.find((m) => m._id !== authUser?.id);
  const isOtherMemberOnline = isUserOnline(otherMember?._id, onlineUsers);

  return (
    <div className="mx-2">
      <button
        className="flex w-full items-center px-3 py-2 my-2 bg-white border border-gray-300 rounded-xl hover:bg-gray-100 cursor-pointer"
        onClick={() => onOpen?.(conv._id)}
      >
        <div className="relative mr-2">
          <img
            src={otherMember?.profilePic?.url}
            alt={otherMember?.name}
            className="w-12 h-12 rounded-full mr-3 object-cover"
          />
          {isOtherMemberOnline && (
            <div className="absolute bottom-0.5 left-8.5 bg-green-600 opacity-95 text-white text-xs font-semibold px-2 py-2 mr-4 rounded-full" />
          )}
        </div>

        <div className="flex justify-between w-full border-b border-gray-300 pb-0.5">
          <div className="flex flex-col gap-1 items-start">
            <p className="font-semibold">{otherMember?.name}</p>
            <div
              className={`text-gray-600 text-sm truncate ${
                conv.lastMessage?.isDeleted ? "italic" : ""
              }`}
            >
              {isPeerTyping ? (
                <PeerTyping />
              ) : (
                (conv.lastMessage?.content ?? "Say hi 👋")
              )}
            </div>
          </div>

          <div className="flex flex-col gap-1 pb-0.5 items-end pr-1.5">
            <span className="text-sm text-gray-500">
              {conv.lastMessage?.createdAt
                ? new Date(conv.lastMessage.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : ""}
            </span>
            {conv.unseenCount > 0 && (
              <div className="bg-blue-500 text-white text-xs font-semibold px-2 py-1 mr-4 rounded-full">
                {conv.unseenCount}
              </div>
            )}
          </div>
        </div>
      </button>
    </div>
  );
}

export default memo(ConversationRow);
