import { useEffect, useContext } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AuthContext } from "../../context/AuthContext";

export function useCommentRealTime() {
  const { socket } = useContext(AuthContext);
  const qc = useQueryClient();

  // helpers
  const setAllCommentPages = (postId, mapper) => {
    qc.setQueryData(["comments", postId], (old) => {
      if (!old?.pages?.length) return old;
      const pages = old.pages.map((page) => ({
        ...page,
        comments: page.comments.map(mapper),
      }));
      return { ...old, pages };
    });
  };

  const removeFromAllCommentPages = (postId, commentId) => {
    const all = qc.getQueriesData({ queryKey: ["comments", postId] });
    for (const [key, data] of all) {
      if (!data?.comments) continue;
      const next = data.comments.filter((c) => c._id !== commentId);
      qc.setQueryData(key, { ...data, comments: next });
    }
  };

  const setAllReplyPages = (parentId, mapper) => {
    const all = qc.getQueriesData({ queryKey: ["replies", String(parentId)] });
    for (const [key, data] of all) {
      if (!data?.replies) continue;
      const next = data.replies.map(mapper);
      qc.setQueryData(key, { ...data, replies: next });
    }
  };

  const removeFromAllReplyPages = (parentId, commentId) => {
    const all = qc.getQueriesData({ queryKey: ["replies", String(parentId)] });
    for (const [key, data] of all) {
      if (!data?.replies) continue;
      const next = data.replies.filter((r) => r._id !== commentId);
      qc.setQueryData(key, { ...data, replies: next });
    }
  };

  useEffect(() => {
    if (!socket) return;

    // --- CREATED (top-level or reply) ---
    const onCreated = ({ postId, comment, parentCommentId }) => {
      if (!parentCommentId) {
        // top-level comment created: pagination makes exact placement tricky → just refetch pages
        const all = qc.getQueriesData({ queryKey: ["comments", postId] });
        for (const [key] of all) qc.invalidateQueries({ queryKey: key });
        // qc.refetchQueries({ queryKey: ["comments", postId], type: "active" });
      } else {
        // reply created → invalidate reply pages for that thread
        const all = qc.getQueriesData({
          queryKey: ["replies", String(parentCommentId)],
        });
        for (const [key] of all) qc.invalidateQueries({ queryKey: key });
      }
    };

    // --- UPDATED ---
    const onUpdated = ({ postId, comment, parentCommentId }) => {
      // patch top-level lists if applicable
      setAllCommentPages(postId, (c) => (c._id === comment._id ? comment : c));

      // if it's a reply, patch replies caches too
      if (parentCommentId) {
        setAllReplyPages(parentCommentId, (r) =>
          r._id === comment._id ? comment : r
        );
      }
    };

    // --- DELETED ---
    const onDeleted = ({ postId, commentId, parentCommentId, delta }) => {
      // if it is a reply, also remove from replies caches
      if (parentCommentId && parentCommentId !== commentId) {
        removeFromAllReplyPages(parentCommentId, commentId);
      } else {
        // remove from top-level pages
        removeFromAllCommentPages(postId, commentId);
      }

      // if a top-level thread was deleted, nuke its replies caches
      const isTopLevel = parentCommentId && parentCommentId === commentId;
      if (isTopLevel) {
        qc.removeQueries({ queryKey: ["replies", String(parentCommentId)] });
      }

      // keep pages fresh
      const all = qc.getQueriesData({ queryKey: ["comments", postId] });
      for (const [key] of all) qc.invalidateQueries({ queryKey: key });
    };

    // --- LIKED ---
    const onLiked = ({
      postId,
      commentId,
      parentCommentId,
      likesCount /*, userLiked */,
    }) => {
      // Update likesCount (don't set userLiked globally unless personalized)
      parentCommentId
        ? setAllReplyPages(parentCommentId, (r) =>
            r._id === commentId ? { ...r, likesCount } : r
          )
        : setAllCommentPages(postId, (c) =>
            c._id === commentId ? { ...c, likesCount } : c
          );
    };

    socket.on("comment:created", onCreated);
    socket.on("comment:updated", onUpdated);
    socket.on("comment:deleted", onDeleted);
    socket.on("comment:liked", onLiked);

    return () => {
      socket.off("comment:created", onCreated);
      socket.off("comment:updated", onUpdated);
      socket.off("comment:deleted", onDeleted);
      socket.off("comment:liked", onLiked);
    };
  }, [socket, qc]);
}
