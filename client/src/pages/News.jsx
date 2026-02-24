import { fromNowOrAbsolute } from "../utils/date";
import { useNotificationQuery } from "../hooks/ReactQueryHooks/useNoficationQuery";
import LoadingSpinner from "../components/LoadingSpinner";
import PostModal from "../components/postComponents/PostModal";
import { useState } from "react";

function typeLabel(t) {
  switch (t) {
    case "post_like":
      return "liked your post";
    case "post_comment":
      return "commented on your post";
    case "post_delete":
      return "deleted your comment";
    case "comment_reply":
      return "replied to your comment";
    case "comment_like":
      return "liked your comment";
    default:
      return "activity";
  }
}

export default function Notifications() {
  const { notificationQuery, markRead, markAllRead } = useNotificationQuery(20);

  const {
    data,
    isLoading,
    error,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = notificationQuery;

  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;

  const [selectedPost, setSelectedPost] = useState(null);

  function handleNotifClick(notif, isUnread) {
    if (isUnread && !markRead.isPending) markRead.mutate(notif._id);
    const postId = notif.snapshot?.postId;
    const focusCommentId =
      notif?.targetType === "Comment" ? notif?.targetId : null; // if we want to focus a comment

    const focusParentId =
      notif.type === "post_comment"
        ? notif.snapshot?.commentId
        : notif.snapshot?.parentCommentId || null; // if it's a reply, focus the parent comment
    setSelectedPost({
      postId,
      focusCommentId,
      focusParentId,
    });
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:mt-16">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Notifications</h1>
        <button
          className="text-sm font-medium text-blue-600 hover:underline disabled:text-gray-400"
          disabled={!unread || markAllRead.isPending}
          onClick={() => markAllRead.mutate()}
        >
          Mark all as read
        </button>
      </div>

      {/* Loading / error */}
      {isLoading && <LoadingSpinner />}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-700">
          Failed to load notifications.
        </div>
      )}

      {/* List */}
      {!isLoading && !error && (
        <>
          {items.length === 0 ? (
            <div className="rounded-lg border bg-white p-6 text-center text-gray-600">
              You’re all caught up 🎉
            </div>
          ) : (
            <ul className="divide-y divide-gray-300 rounded-lg border bg-white">
              {items.map((n, index) => {
                const isUnread = !n.isRead;
                const name = n.snapshot?.actorName ?? "Someone";
                const label = typeLabel(n.type);
                const role = n.meta?.role ? ` (${n.meta.role})` : "";
                const follow = n.meta?.following ? " (following)" : "";
                const flair = n.meta?.flair ? ` ${n.meta.flair}` : "";

                return (
                  <li
                    key={n._id}
                    className={`flex items-center justify-between gap-3 px-4 py-3 transition ${
                      isUnread ? "hover:bg-gray-100" : "hover:bg-gray-50"
                    }`}
                    role="button"
                    onClick={() => handleNotifClick(n, isUnread)}
                  >
                    <div className="flex">
                      <img
                        src={n.snapshot?.actorAvatar}
                        className={`w-9 h-9 rounded-full object-cover mr-3 ${!isUnread && "opacity-65"}`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 text-sm">
                          <span
                            className={`font-semibold ${
                              isUnread ? "text-gray-900" : "text-gray-400"
                            }`}
                          >
                            {name}
                            {flair}
                          </span>
                          <span
                            className={`${isUnread ? "text-gray-700" : "text-gray-400"}`}
                          >
                            {role}
                            {follow} {label}
                          </span>
                          <span
                            className={`${isUnread ? "text-gray-400" : "text-gray-300"}`}
                          >
                            • {fromNowOrAbsolute(n.createdAt)}
                          </span>
                        </div>
                        <div
                          className={`mt-1 line-clamp-1 text-[13px] ${
                            isUnread ? "text-gray-600" : "text-gray-400"
                          }`}
                        >
                          {n.snapshot?.commentSnippet ||
                            n.snapshot?.postTitle ||
                            ""}
                        </div>
                      </div>
                    </div>

                    {/* Unread dot */}
                    <div
                      className={`ml-3 h-3 w-3 shrink-0 rounded-full ${
                        isUnread ? "bg-blue-600" : "bg-transparent"
                      }`}
                      aria-label={isUnread ? "unread" : "read"}
                    />
                  </li>
                );
              })}
            </ul>
          )}

          {/* Pager */}
          {hasNextPage && (
            <div className="mt-3 flex justify-center">
              <button
                className={`text-blue-600 px-2 pt-0.5 pb-1 font-semibold disabled:text-gray-400`}
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
              >
                {isFetchingNextPage ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </>
      )}

      {selectedPost && (
        <PostModal
          postId={selectedPost.postId}
          focusCommentId={selectedPost.focusCommentId}
          focusParentId={selectedPost.focusParentId}
          onClose={() => setSelectedPost(null)}
        />
      )}
    </div>
  );
}
