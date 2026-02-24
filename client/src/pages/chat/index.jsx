import { useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
import UserSearch from "./UserSearch";
import { useChatQuery } from "../../hooks/ReactQueryHooks/useChatQuery";
import { useNavigate } from "react-router-dom";
import ConversationRow from "./ConvRow";

const Chat = () => {
  const { authUser, onlineUsers } = useContext(AuthContext);
  const navigate = useNavigate();
  const { conversationsQuery, startConversation } = useChatQuery();

  const conversations = conversationsQuery.data?.conversations ?? [];

  const handleStartConversation = (receiverUserId) => {
    startConversation.mutate(
      { receiverUserId },
      {
        onSuccess: (conversation) => {
          navigate(`/chat/${conversation._id}`);
        },
      }
    );
  };

  return (
    <div className="flex flex-col rounded-md bg-[#faebd721] h-[100vh] shadow-lg sm:mt-10 lg:mt-25 lg:items-center">
      {/* header */}
      <div className="flex flex-col sm:flex-row gap-3 p-3">
        <p className="text-3xl font-semibold">Chats</p>
        <div className="min-w-[260px]">
          <UserSearch onConversationClick={handleStartConversation} />
        </div>
      </div>

      {/* body */}
      <div className="flex flex-col lg:flex-row w-full mt-6 lg:justify-center">
        {/* conversations list */}
        <div className="w-full lg:w-1/3">
          {conversations.map((conv) => (
            <ConversationRow
              key={conv._id}
              conv={conv}
              authUser={authUser}
              onlineUsers={onlineUsers}
              onOpen={(id) => navigate(`/chat/${id}`)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Chat;
