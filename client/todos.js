// add the post submitting feature                   done
// add the comment submitting logic                   done
// add the reply submitting logic                     done
// add the post/ comment delete/delete logic              done
// add pagination for posts and comments                done

// didn test post update and delete yet            done
// comment input might need to be positioned absolute       done

// dont forget to update the test for the footer of the home page

// when a comment is edited, put edited mark on it       abort

// when replying send notification to the tagged user

// creating and liking a reply is not being updated in the post modal     fixed

import { useState, useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import UserSearch from "./UserSearch";
import { useChatQuery } from "../../hooks/useChatQuery";

const Chat = () => {
  const { authUser } = useContext(AuthContext);

  // NEW: keep selected conversation
  const [activeConversationId, setActiveConversationId] = useState(null);

  // NEW: pass the active id to the hook so messages query enables for it
  const {
    conversationsQuery,
    messagesQuery,
    startConversation, // <-- we’ll use this
    // sendMessage, markMessagesAsSeen, ...
  } = useChatQuery(activeConversationId);

  // NEW: this is called by UserSearch
  const handleStartConversation = (receiverUserId) => {
    startConversation.mutate(
      { receiverUserId },
      {
        onSuccess: (conversation) => {
          // select/open the conversation that server returned (existing or new)
          setActiveConversationId(conversation._id);
        },
      }
    );
  };

  // You can still render your dummy list while backend is WIP,
  // or switch to conversationsQuery.data?.conversations
  const conversations =
    conversationsQuery.data?.conversations /* real data */ ?? [];

  return (
    <div className="flex flex-col lg:flex-row rounded-md mt-4 bg-white h-[85vh] shadow-lg sm:mt-10 lg:mt-25">
      {/* header */}
      <div className="flex flex-col sm:flex-row gap-3 p-3">
        <p className="text-3xl font-semibold">Chats</p>
        {/* NEW: pass the handler */}
        <div className="min-w-[260px]">
          <UserSearch onConversationClick={handleStartConversation} />
        </div>
      </div>

      {/* body */}
      <div className="flex flex-col lg:flex-row w-full mt-6">
        {/* conversations list */}
        <div className="w-full lg:w-1/3">
          {(conversations.length ? conversations : []).map((conv) => {
            const otherMember = conv.members.find(
              (m) => m._id !== authUser?.id
            );
            const isActive = activeConversationId === conv._id;

            return (
              <button
                key={conv._id}
                className={`flex w-full items-center px-3 pb-4 hover:bg-gray-100 cursor-pointer ${
                  isActive ? "bg-gray-50" : ""
                }`}
                onClick={() => setActiveConversationId(conv._id)} // select existing conv
              >
                <img
                  src={otherMember?.profilePic || authUser?.profilePic?.url}
                  alt={otherMember?.name}
                  className="w-12 h-12 rounded-full mr-3 object-cover"
                />
                <div className="flex justify-between w-full border-b border-gray-200 pb-2">
                  <div className="flex flex-col">
                    <p className="font-semibold">{otherMember?.name}</p>
                    <p className="text-gray-600 text-sm truncate">
                      {conv.lastMessage?.content ?? "Say hi 👋"}
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5 items-end pr-1.5">
                    <span className="text-sm text-gray-500">
                      {conv.lastMessage?.createdAt
                        ? new Date(
                            conv.lastMessage.createdAt
                          ).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </span>
                    {conv.unseenCount > 0 && (
                      <div className="bg-blue-500 text-white text-xs font-semibold px-2 py-1 mr-1 rounded-full">
                        {conv.unseenCount}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* messages pane (example placeholder) */}
        <div className="flex-1 hidden lg:block px-4">
          {activeConversationId ? (
            <div className="h-full">
              {" "}
              {/* render messages using messagesQuery */}
            </div>
          ) : (
            <div className="text-gray-500 p-6">
              Select or start a conversation
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;
