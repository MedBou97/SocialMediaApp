import { useState, useContext, useRef, useEffect } from "react";
import { FiX, FiThumbsUp, FiMessageCircle, FiSend } from "react-icons/fi";
import Comment from "./Comment";
import { AuthContext } from "../../context/AuthContext";
import ImageSliderModal from "../ImageSliderModal";
import { usePostQuery } from "../../hooks/ReactQueryHooks/usePostQuery.js";
import { useCommentsWithPaginationQuery } from "../../hooks/ReactQueryHooks/useCommentQuery.js";
import toast from "react-hot-toast";
import { fromNowOrAbsolute } from "../../utils/date.js";
import { useCommentRealTime } from "../../hooks/socketHook/useCommentSocket.js";
import LoadingSpinner from "../LoadingSpinner.jsx";

const PostModal = ({ postId, onClose, focusCommentId, focusParentId }) => {
  // --- all hooks at the top, always called ---
  const { authUser, socket } = useContext(AuthContext);

  useCommentRealTime();

  const [newComment, setNewComment] = useState("");
  const inputRef = useRef(null);

  // reply state
  const [replyParent, setReplyParent] = useState(null);
  const [replyTo, setReplyTo] = useState(null);

  // edit state
  const [editTarget, setEditTarget] = useState(null);

  // image modal state
  const [imageModal, setImageModal] = useState({
    open: false,
    images: [],
    index: 0,
  });

  // data hooks
  const { postQuery, likePost } = usePostQuery(postId);
  const post = postQuery?.data;

  const {
    commentsQuery,
    fetchNextCommentPage,
    hasNextCommentPage,
    isFetchingNextCommentPage,
    createComment,
    updateComment,
    replyToComment,
  } = useCommentsWithPaginationQuery({ postId });

  // realtime room subscription (guard inside the effect, not by skipping the effect)
  useEffect(() => {
    if (!socket || !postId) return;

    const subscribe = () => socket.emit("post:subscribe", postId);
    subscribe(); // initial
    socket.on("connect", subscribe); // re-subscribe after reconnect

    return () => {
      socket.off("connect", subscribe);
      socket.emit("post:unsubscribe", postId);
    };
  }, [socket, postId]);

  // derive
  const comments = commentsQuery?.data?.comments || [];
  const likeCount =
    post?.likesCount ?? (Array.isArray(post?.likes) ? post.likes.length : 0);
  const commentCount = post?.commentsCount || comments.length || 0;

  // ---- helper to highlight & scroll when the post modal is opened from the news page ----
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

  // We’ll tell the specific Comment to auto-open & search for a reply if needed
  const [focusArmed, setFocusArmed] = useState(false);

  // Ensure the top-level parent comment is loaded, then scroll to it and arm focus
  useEffect(() => {
    let cancelled = false;
    if (!focusParentId) return;

    async function ensureParentVisible() {
      const hasParent = () => comments.some((c) => c._id === focusParentId);

      if (hasParent()) {
        // arm: children know to open replies / find the reply
        setFocusArmed(true);
        // scroll parent into view
        requestAnimationFrame(() => scrollToEl(focusParentId));
        return;
      }

      // paginate until found or no more pages
      while (!cancelled && hasNextCommentPage && !hasParent()) {
        await fetchNextCommentPage();
      }

      if (!cancelled && hasParent()) {
        setFocusArmed(true);
        requestAnimationFrame(() => scrollToEl(focusParentId));
      }
    }

    ensureParentVisible();
    return () => {
      cancelled = true;
    };
  }, [focusParentId, comments, hasNextCommentPage, fetchNextCommentPage]);

  // auto-close when the post is gone (prevents a blank modal)
  const postDeleted = postQuery.isSuccess && !post;
  useEffect(() => {
    if (postDeleted) onClose?.();
  }, [postDeleted, onClose]);

  const openImages = (images, index = 0) =>
    setImageModal({ open: true, images, index });
  const closeImages = () => setImageModal((s) => ({ ...s, open: false }));

  const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const normalize = (s) => s.replace(/\s+/g, " ").trim();

  const clearComposer = () => {
    setNewComment("");
    setReplyParent(null);
    setReplyTo(null);
    setEditTarget(null);
  };

  const handleCommentSubmit = async (pid, content) => {
    const text = content.trim();
    if (!text) return;

    // EDIT MODE
    if (editTarget) {
      const trimmedOriginal = (editTarget.original || "").trim();
      if (text === trimmedOriginal) {
        toast("No changes to save.");
        clearComposer();
        return;
      }
      try {
        await updateComment.mutateAsync({
          commentId: editTarget.id,
          content: text,
          postId: pid,
          parentCommentId: editTarget.parentCommentId || null,
        });
        clearComposer();
      } catch (err) {
        console.error("Failed to update comment:", err);
      }
      return;
    }

    // REPLY MODE: block messages that are only the mention
    if (replyParent && replyTo?.mention) {
      const onlyTag = new RegExp(
        `^\\s*${escapeRegExp(normalize(replyTo.mention))}\\s*$`,
        "i"
      ).test(normalize(text));
      if (onlyTag) {
        toast.error("Reply text is required.");
        return;
      }
    }

    try {
      if (replyParent) {
        await replyToComment.mutateAsync({
          commentId: replyParent,
          content: text,
        });
      } else {
        await createComment.mutateAsync({ postId: pid, content: text });
      }
      clearComposer();
    } catch (err) {
      console.error(
        `Failed to ${replyParent ? "reply to" : "create"} comment:`,
        err
      );
    }
  };

  const handleReplyClick = (c) => {
    const mention = c?.user?.name ? `@${c.user.name} ` : "";
    setEditTarget(null);
    setReplyTo({ id: c._id, name: c.user?.name, mention });
    setReplyParent(c._id);
    setNewComment((prev) => (prev.startsWith(mention) ? prev : mention + prev));
    inputRef.current?.focus();
  };

  const handleEditClick = (c) => {
    setReplyParent(null);
    setReplyTo(null);
    setEditTarget({
      id: c._id,
      parentCommentId: c.parentComment || null,
      original: c.content || "",
    });
    setNewComment(c.content || "");
    inputRef.current?.focus();
  };

  const isSubmitting =
    createComment.isPending ||
    replyToComment.isPending ||
    updateComment.isPending;

  // ----- RENDER -----
  return (
    <div
      className="fixed inset-0 flex justify-center items-center bg-[#333131db] z-50"
      onClick={() => {
        if (!imageModal.open) onClose();
      }}
    >
      <div
        className="bg-white rounded-xl relative shadow-lg w-[93vw] md:w-full max-w-2xl h-[80vh] sm:h-[90vh] flex flex-col min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-500 hover:text-black"
          aria-label="Close"
        >
          <FiX className="w-6 h-6 hover:text-red-400" />
        </button>

        <div className="flex-1 overflow-y-auto">
          <div className="px-6 pt-6 pb-24">
            {/* Loading / Deleted states */}
            {postQuery.isLoading ? (
              <LoadingSpinner />
            ) : !post ? (
              <p className="text-gray-500">
                This post was deleted by the admin or the post owner
              </p>
            ) : (
              <>
                {/* Profile */}
                <div className="flex justify-between">
                  <div className="flex items-center gap-3 mb-2">
                    <img
                      src={post.user?.profilePic?.url}
                      alt={post.user?.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div>
                      <p className="font-semibold">{post.user?.name}</p>
                      <p className="text-sm text-gray-500">
                        {fromNowOrAbsolute(post.createdAt)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Post content */}
                <div className="flex flex-col sm:flex-row sm:justify-between gap-2 cursor-pointer">
                  <div className="p-1 flex flex-col">
                    <div
                      className={`${!post.media || post.media.length === 0 ? "mb-5" : ""}`}
                    >
                      {post.title && (
                        <p className="font-semibold break-words text-2xl mb-1">
                          {post.title}
                        </p>
                      )}
                      <p className="text-gray-800 break-words mb-2 sm:max-w-lg">
                        {post.content}
                      </p>
                    </div>
                  </div>

                  {/* Image */}
                  <div className="flex items-center relative">
                    {post.media && post.media.length > 0 && (
                      <>
                        {/* Phone grid */}
                        <div className="flex gap-3 w-full sm:hidden mb-5">
                          {post.media.slice(0, 4).map((m, i) => (
                            <img
                              key={m._id || i}
                              src={m.url}
                              alt={`Media ${i + 1}`}
                              className="w-24 h-28 object-cover rounded-md p-2"
                              draggable={false}
                              onClick={(e) => {
                                e.stopPropagation();
                                openImages(post.media, i);
                              }}
                            />
                          ))}
                        </div>
                        {/* Desktop single preview */}
                        <img
                          src={post.media[0].url}
                          alt="Post"
                          className="hidden sm:block w-auto max-h-40 object-cover rounded-md sm:w-36 sm:h-36 p-1 mb-5 sm:mb-0"
                          draggable={false}
                          onClick={(e) => {
                            e.stopPropagation();
                            openImages(post.media, 0);
                          }}
                        />
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 text-gray-600 text-sm mt-2 pb-3 justify-start border-b">
                  <button
                    className="flex items-center gap-2 px-4 py-2 border rounded-md hover:bg-gray-100 transition"
                    onClick={(e) => {
                      e.stopPropagation();
                      likePost.mutate(post._id);
                    }}
                  >
                    <FiThumbsUp className="w-5 h-5" />
                    <span className="font-medium">{likeCount}</span>
                    <span className="text-sm text-gray-500">Like</span>
                  </button>
                  <button className="flex items-center gap-2 px-4 py-2 rounded-md hover:bg-gray-100 transition">
                    <FiMessageCircle className="w-5 h-5" />
                    <span className="font-medium">{commentCount}</span>
                    <span className="text-sm text-gray-500">Comments</span>
                  </button>
                </div>

                {/* Comments */}
                <div className="mt-4 flex flex-col">
                  {comments.length === 0 ? (
                    <div className="text-center">
                      {commentsQuery?.isFetching ? (
                        <LoadingSpinner width="w-10" height="h-10" />
                      ) : (
                        " No comment on this post"
                      )}
                    </div>
                  ) : (
                    comments.map((comment) => (
                      <Comment
                        key={comment._id}
                        comment={comment}
                        onReply={handleReplyClick}
                        onEdit={handleEditClick}
                        setReplyParent={setReplyParent}
                        replyParent={replyParent}
                        postOwner={post?.user?._id}
                        // NEW: pass focus instructions to the *matching* parent only
                        initialOpen={
                          focusArmed && comment._id === focusParentId
                        }
                        focusReplyId={focusArmed ? focusCommentId : null}
                      />
                    ))
                  )}

                  {hasNextCommentPage && (
                    <div className="pl-10">
                      <button
                        className="text-blue-600 px-2 pt-0.5 pb-1 font-semibold"
                        disabled={isFetchingNextCommentPage}
                        onClick={() => fetchNextCommentPage()}
                      >
                        {isFetchingNextCommentPage
                          ? "Loading..."
                          : "Load more comments"}
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Sticky input bar */}
          {!!post && (
            <form
              className="absolute bottom-0 left-0 right-0 bg-white border-t py-2 px-2 flex items-center gap-2 z-10 rounded-2xl"
              onSubmit={(e) => {
                e.preventDefault();
                handleCommentSubmit(postId, newComment);
              }}
            >
              <img
                src={authUser?.profilePic?.url}
                className="w-8 h-8 rounded-full"
                alt="you"
              />
              <input
                ref={inputRef}
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={
                  editTarget
                    ? "Edit your comment"
                    : replyParent
                      ? `Reply to @${replyTo?.name || ""}`
                      : "Your comment"
                }
                className="flex-1 border border-gray-600 rounded-full px-4 py-2 text-sm focus:outline-blue-400"
              />
              <button
                type="submit"
                disabled={!newComment.trim() || isSubmitting}
                className="bg-blue-500 py-1.5 rounded-xl font-semibold hover:bg-blue-400 px-4 disabled:opacity-60"
              >
                <FiSend className="text-2xl text-white mr-1" />
              </button>
              {(replyParent || editTarget) && (
                <button
                  type="button"
                  onClick={clearComposer}
                  className="text-red-400"
                  title="Clear"
                >
                  <FiX className="w-8 h-8" />
                </button>
              )}
            </form>
          )}
        </div>
      </div>

      <ImageSliderModal
        isOpen={imageModal.open}
        images={imageModal.images}
        startIndex={imageModal.index}
        onClose={closeImages}
      />
    </div>
  );
};

export default PostModal;
