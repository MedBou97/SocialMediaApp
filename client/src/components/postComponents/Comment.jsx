import ShowMoreVertical from "../ShowMoreVertical";
import { FiThumbsUp } from "react-icons/fi";
import { useState, useEffect, useContext, useRef } from "react";
import { useCommentsWithPaginationQuery } from "../../hooks/ReactQueryHooks/useCommentQuery.js";
import { fromNowOrAbsolute } from "../../utils/date.js";
import { AuthContext } from "../../context/AuthContext";
import confirm from "../../utils/confirm.js";

const Comment = ({
  comment,
  onReply,
  replyParent,
  setReplyParent,
  onEdit,
  postOwner,

  // NEW
  initialOpen = false, // open this thread when the modal is focused here
  focusReplyId = null, // a specific reply to scroll to
}) => {
  const {
    likeComment,
    deleteComment,
    repliesQuery,
    fetchNextReplyPage,
    hasNextReplyPage,
    isFetchingNextReplyPage,
  } = useCommentsWithPaginationQuery({
    parentCommentId: comment._id,
  });

  const replies = repliesQuery?.data?.replies ?? [];
  const totalReplies = replies.length;
  const hasReplies = totalReplies > 0;

  const { authUser } = useContext(AuthContext);

  // Ref to the parent comment container (for smooth scroll on "Hide replies")
  const parentRef = useRef(null);

  const scrollToEl = (id) => {
    const el = document.getElementById(`c-${id}`);
    if (!el) return;

    // Example: target a child element inside
    const target = el.querySelector("#content"); // change selector to whatever child you want
    const highlightEl = target || el; // fallback to main element if child not found

    highlightEl.scrollIntoView({ behavior: "smooth", block: "center" });
    highlightEl.classList.add("ring-3", "ring-blue-300");
    setTimeout(
      () => highlightEl.classList.remove("ring-3", "ring-blue-300"),
      1400
    );
  };

  // expanding the text if it is long
  const [isExpanded, setIsExpanded] = useState(false);

  // open thread when:
  // user is replying to this parent  OR  modal asked us to open (`initialOpen`)
  const [showReplies, setShowReplies] = useState(false);
  useEffect(() => {
    if (replyParent === comment._id || initialOpen) setShowReplies(true);
  }, [replyParent, comment._id, initialOpen]);

  // If a specific reply is targeted, fetch pages until it's present, then scroll to it.
  useEffect(() => {
    let cancelled = false;
    if (!showReplies || !focusReplyId) return;

    async function ensureReplyVisible() {
      const hasTarget = () => replies.some((r) => r._id === focusReplyId);
      if (hasTarget()) {
        requestAnimationFrame(() => scrollToEl(focusReplyId));
        return;
      }
      while (!cancelled && hasNextReplyPage && !hasTarget()) {
        await fetchNextReplyPage();
      }
      if (!cancelled && hasTarget()) {
        requestAnimationFrame(() => scrollToEl(focusReplyId));
      }
    }

    ensureReplyVisible();
    return () => {
      cancelled = true;
    };
  }, [
    showReplies,
    focusReplyId,
    replies,
    hasNextReplyPage,
    fetchNextReplyPage,
  ]);

  // reply → focus input in parent
  const handleReplyClick = (e) => {
    e.stopPropagation();
    onReply?.(comment);
  };

  // --- DELETE handler ---
  async function removeComment() {
    if (!(await confirm())) return;
    await deleteComment.mutateAsync({
      commentId: comment._id,
      postId: comment.post, // required by your onMutate
      parentCommentId: comment.parentComment || null, // so hook can drop from replies cache
    });
  }

  const canModifyOrDelete =
    authUser?.id === comment.user?._id ||
    authUser?.role === "admin" ||
    authUser?.id === postOwner;

  // toggle replies; if we’re closing, scroll parent into view after collapse
  const toggleReplies = () => {
    setShowReplies((prev) => {
      const closing = prev === true;
      const next = !prev;
      if (closing) {
        // wait a frame so the DOM collapses, then center-scroll the parent
        requestAnimationFrame(() => {
          parentRef.current?.scrollIntoView({
            behavior: "auto",
            block: "center",
          });
        });
      }
      return next;
    });
  };

  return (
    <div
      id={`c-${comment._id}`}
      ref={parentRef}
      className="flex flex-col rounded-2xl text-sm"
    >
      {/* header */}
      <div className="flex justify-between">
        <div className="flex items-center gap-2">
          <img
            src={comment.user?.profilePic?.url}
            alt={comment.user?.name}
            className="w-8 h-8 rounded-full object-cover"
          />
          <div>
            <p className="font-semibold">{comment.user?.name}</p>
          </div>
        </div>
      </div>

      {/* body */}
      <div
        id="content"
        className="bg-[#7a75753d] border rounded-2xl pl-4 pr-1.5 py-1.5 text-sm ml-9"
      >
        <div className="flex justify-between">
          <p className="text-sm text-gray-500">
            {fromNowOrAbsolute(comment.createdAt)}
          </p>
          <div className="relative pt-0.5">
            {canModifyOrDelete && (
              <ShowMoreVertical
                top="top-4"
                right="right-4"
                handler1={() => onEdit?.(comment)}
                handler2={removeComment}
                isOwner={authUser?.id === comment.user?._id}
              />
            )}
          </div>
        </div>

        {/* content */}
        <p
          className={`text-gray-800 sm:max-w-lg pr-2 transition-all duration-200 ${
            isExpanded ? "" : "line-clamp-5 sm:line-clamp-3"
          }`}
        >
          {comment.content}
        </p>
        {/* Show more/less button only if content is long */}
        <div>
          {comment.content.length > 100 && (
            <button
              className="text-blue-500 text-sm hover:underline pb-0.5 self-start cursor-pointer"
              onClick={() => setIsExpanded(!isExpanded)}
              key={comment._id}
            >
              {isExpanded ? "Show less" : "Show more"}
            </button>
          )}
        </div>
      </div>

      {/* actions */}
      <div className="text-sm text-gray-500 mt-1 pl-12 flex items-center gap-1.5">
        <div className="flex items-center gap-1 min-w-[64px] shrink-0">
          <button
            onClick={() => likeComment.mutate(comment._id)}
            aria-label="Like comment"
          >
            <FiThumbsUp className="w-5 h-5 shrink-0 cursor-pointer" />
          </button>
          <span className="tabular-nums">{comment?.likesCount ?? 0}</span>
        </div>
        <button
          type="button"
          onClick={handleReplyClick}
          className="cursor-pointer shrink-0 hover:underline"
        >
          Reply
        </button>
      </div>

      {/* replies (one-level view) */}
      <div className="ml-1 sm:ml-10 mt-2 flex flex-col gap-5">
        {hasReplies && showReplies && (
          <div className="ml-10 my-1.5 flex flex-col">
            {replies.map((reply) => (
              <div key={reply._id}>
                <Comment
                  comment={reply}
                  onReply={onReply}
                  setReplyParent={setReplyParent}
                  replyParent={replyParent}
                  onEdit={onEdit}
                  postOwner={postOwner}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* show/hide replies button */}
      <div
        className={`ml-14 flex gap-4 ${showReplies ? "ml-21.5 sm:ml-34" : ""}`}
      >
        {hasNextReplyPage && showReplies && (
          <div className="text-center">
            <button
              className={`text-blue-600 ${isFetchingNextReplyPage && "text-gray-700"} px-2 pt-0.5 pb-1 font-semibold`}
              disabled={isFetchingNextReplyPage}
              onClick={() => fetchNextReplyPage()}
            >
              Load more replies
            </button>
          </div>
        )}
        {hasReplies && (
          <button
            className="cursor-pointer shrink-0 hover:underline text-blue-600 font-semibold"
            onClick={toggleReplies}
          >
            {showReplies
              ? "Hide replies"
              : `Show ${totalReplies} more repl${totalReplies === 1 ? "y" : "ies"}`}
          </button>
        )}
      </div>
    </div>
  );
};

export default Comment;
