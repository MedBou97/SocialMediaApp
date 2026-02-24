import { useState } from "react";
import { FiThumbsUp } from "react-icons/fi";

const Comment = ({ comment, isReply = false, onReply, onSubmitReply }) => {
  const [replyInput, setReplyInput] = useState("");
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [visibleReplies, setVisibleReplies] = useState(1); // show first reply by default
  const REPLIES_INCREMENT = 3;

  const handleReply = (e) => {
    e.preventDefault();
    if (!replyInput.trim()) return;
    onSubmitReply(comment.id, replyInput.trim());
    setReplyInput("");
    setShowReplyInput(false);
  };

  const loadMoreReplies = () => {
    setVisibleReplies((prev) => prev + REPLIES_INCREMENT);
  };

  return (
    <div className="flex gap-3">
      <img
        src={comment.profilePic}
        alt={comment.name}
        className={`rounded-full mt-1 ${isReply ? "w-6 h-6" : "w-8 h-8"}`}
      />
      <div className="flex-1">
        <div className="bg-[#7a75753d] border rounded-2xl px-4 py-3 text-sm w-full">
          <div className="flex items-center justify-between">
            <span className="font-semibold">{comment.name}</span>
            <span className="text-xs text-gray-400">{comment.time}</span>
          </div>
          <div
            className="text-gray-700 mt-1"
            dangerouslySetInnerHTML={{ __html: comment.content }}
          />
        </div>

        <div className="text-sm text-gray-500 mt-2 flex gap-4">
          <FiThumbsUp className="w-5 h-5 cursor-pointer" />
          <span>{comment.likes ?? 0}</span>
          <button
            className="cursor-pointer"
            onClick={() => setShowReplyInput(true)}
          >
            Reply
          </button>
        </div>

        {showReplyInput && (
          <form onSubmit={handleReply} className="flex gap-2 mt-2 items-center">
            <input
              value={replyInput}
              onChange={(e) => setReplyInput(e.target.value)}
              placeholder="Write a reply..."
              className="flex-1 border border-gray-300 rounded-full px-3 py-1 text-sm"
            />
            <button
              type="submit"
              className="text-blue-500 hover:text-blue-700 cursor-pointer font-medium"
            >
              Reply
            </button>
            <button
              type="button"
              onClick={() => {
                setShowReplyInput(false);
                setReplyInput("");
              }}
              className="text-gray-500 cursor-pointer hover:text-red-400"
            >
              Cancel
            </button>
          </form>
        )}

        {/* Show replies with "View X more" logic */}
        {comment.replies?.length > 0 && (
          <div className="mt-4 flex flex-col gap-4">
            {comment.replies.slice(0, visibleReplies).map((reply) => (
              <Comment
                key={reply.id}
                comment={reply}
                isReply={true}
                onReply={onReply}
                onSubmitReply={onSubmitReply}
              />
            ))}

            {visibleReplies < comment.replies.length && (
              <button
                onClick={loadMoreReplies}
                className="text-blue-500 text-sm ml-2 hover:underline w-fit"
              >
                View{" "}
                {Math.min(
                  REPLIES_INCREMENT,
                  comment.replies.length - visibleReplies
                )}{" "}
                more repl
                {Math.min(
                  REPLIES_INCREMENT,
                  comment.replies.length - visibleReplies
                ) > 1
                  ? "ies"
                  : "y"}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Comment;
