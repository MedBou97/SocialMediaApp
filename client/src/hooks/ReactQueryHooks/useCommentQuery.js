import {
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from "@tanstack/react-query";
import * as api from "../../api/comment.js";
import toast from "react-hot-toast";

export function useCommentsWithPaginationQuery({ postId, parentCommentId }) {
  const qc = useQueryClient();

  // ---------- Helpers ----------
  // Update any cached comments pages for a post with a mapper fn
  const mapAllCommentPages = (postId, mapper) => {
    qc.setQueryData(["comments", postId], (old) => {
      if (!old?.pages?.length) return old;
      const pages = old.pages.map((page) => ({
        ...page,
        comments: page.comments.map(mapper),
      }));
      return { ...old, pages };
    });
  };

  // Remove a comment from any cached page for a post
  const removeCommentFromAllPages = (postId, commentId) => {
    const all = qc.getQueriesData({ queryKey: ["comments", postId] });
    for (const [key, data] of all) {
      if (!data?.comments) continue;
      qc.setQueryData(key, {
        ...data,
        comments: data.comments.filter((c) => c._id !== commentId),
      });
    }
  };

  // Invalidate all comments pages for a post (not just current page)
  const invalidateAllCommentPages = (postId) => {
    const all = qc.getQueriesData({ queryKey: ["comments", postId] });
    for (const [key] of all) qc.invalidateQueries({ queryKey: key });
  };

  // Replies (by parent comment)
  const mapAllReplyPages = (parentId, mapper) => {
    const all = qc.getQueriesData({ queryKey: ["replies", String(parentId)] });
    for (const [key, data] of all) {
      if (!data?.replies) continue;
      qc.setQueryData(key, {
        ...data,
        replies: data.replies.map(mapper),
      });
    }
  };

  const removeReplyFromAllPages = (parentId, replyId) => {
    const all = qc.getQueriesData({ queryKey: ["replies", String(parentId)] });
    for (const [key, data] of all) {
      if (!data?.replies) continue;
      qc.setQueryData(key, {
        ...data,
        replies: data.replies.filter((r) => r._id !== replyId),
      });
    }
  };

  // Invalidate all reply pages for a parent comment
  const invalidateAllReplyPages = (parentId) => {
    const all = qc.getQueriesData({ queryKey: ["replies", String(parentId)] });
    for (const [key] of all) qc.invalidateQueries({ queryKey: key });
  };

  // ---------- Queries ----------
  const commentsQuery = useInfiniteQuery({
    queryKey: ["comments", postId],
    enabled: !!postId,
    queryFn: ({ pageParam }) =>
      api.getCommentsByPost({
        postId,
        cursor: pageParam,
        limit: 30,
      }),
    getNextPageParam: (lastPage) => lastPage?.pageInfo?.nextCursor ?? undefined,
    select: (data) => ({
      // convenient flatten
      comments: data.pages.flatMap((p) => p.comments),
      pageInfo: data.pages[data.pages.length - 1]?.pageInfo,
      raw: data, // keep if you need
    }),
  });

  // ------ Infinite Replies (for a top-level parent) ------
  const repliesQuery = useInfiniteQuery({
    queryKey: ["replies", parentCommentId],
    enabled: !!parentCommentId,
    queryFn: ({ pageParam }) =>
      api.getRepliesByComment({
        commentId: parentCommentId,
        cursor: pageParam,
        limit: 20,
      }),
    getNextPageParam: (lastPage) => lastPage?.pageInfo?.nextCursor ?? undefined,
    select: (data) => ({
      replies: data.pages.flatMap((p) => p.replies),
      pageInfo: data.pages[data.pages.length - 1]?.pageInfo,
      raw: data,
    }),
  });

  // ---------- Mutations ----------

  const createComment = useMutation({
    mutationFn: ({ postId, content }) => api.createComment({ postId, content }),
    onSuccess: (newComment, vars) => {
      qc.setQueryData(["comments", vars.postId], (old) => {
        if (!old?.pages?.length) return old;
        const pages = [...old.pages];
        const last = pages[pages.length - 1];
        pages[pages.length - 1] = {
          ...last,
          comments: [...(last.comments ?? []), newComment],
        };
        return { ...old, pages };
      });

      // Update posts list card
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old?.pages?.length) return old;
        const pages = old.pages.map((page) => {
          if (!Array.isArray(page?.items)) return page;
          const items = page.items.map((p) =>
            p._id === vars.postId
              ? { ...p, commentsCount: (p.commentsCount ?? 0) + 1 }
              : p
          );
          return { ...page, items };
        });
        return { ...old, pages };
      });

      // Update single post cache
      qc.setQueryData(["post", vars.postId], (old) =>
        old ? { ...old, commentsCount: (old.commentsCount ?? 0) + 1 } : old
      );
    },
    onError: (err) => {
      toast.error((err?.message || "Error") + " — Failed to create comment");
    },
  });

  const updateComment = useMutation({
    mutationFn: ({ commentId, content }) =>
      api.updateComment({ commentId, content }),

    onSuccess: ({ comment, postId }, vars) => {
      if (postId) {
        mapAllCommentPages(postId, (c) =>
          c._id === comment._id ? comment : c
        );
      }

      const parentId = vars?.parentCommentId ?? comment?.parentComment ?? null;
      if (parentId) {
        mapAllReplyPages(parentId, (r) =>
          r._id === comment._id ? comment : r
        );
      }
    },

    onError: (err) => {
      toast.error((err?.message || "Error") + " — Failed to update comment");
    },

    onSettled: (_d, _e, vars) => {
      const pId = _d?.postId ?? vars?.postId;
      if (pId) invalidateAllCommentPages(pId);

      const parentId =
        vars?.parentCommentId ?? _d?.comment?.parentComment ?? null;
      if (parentId) invalidateAllReplyPages(parentId);
    },
  });

  const deleteComment = useMutation({
    mutationFn: ({ commentId }) => api.deleteComment({ commentId }),

    onMutate: async ({ commentId, postId, parentCommentId }) => {
      // Cancel all matching comments queries
      const all = qc.getQueriesData({ queryKey: ["comments", postId] });
      await Promise.all(
        all.map(([key]) => qc.cancelQueries({ queryKey: key }))
      );

      // Snapshot comments caches (selected shape)
      const snapshots = all.map(([key, data]) => [key, data]);

      // Optimistic remove from comments flat lists
      removeCommentFromAllPages(postId, commentId);

      // Update posts list card + single post count (-1)
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old?.pages?.length) return old;
        const pages = old.pages.map((page) => {
          if (!Array.isArray(page?.items)) return page;
          const items = page.items.map((p) =>
            p._id === postId
              ? { ...p, commentsCount: Math.max(0, (p.commentsCount ?? 0) - 1) }
              : p
          );
          return { ...page, items };
        });
        return { ...old, pages };
      });
      qc.setQueryData(["post", postId], (old) =>
        old
          ? { ...old, commentsCount: Math.max(0, (old.commentsCount ?? 0) - 1) }
          : old
      );

      // Replies caches if this was a reply
      let replySnapshots = [];
      if (parentCommentId) {
        const allR = qc.getQueriesData({
          queryKey: ["replies", String(parentCommentId)],
        });
        replySnapshots = allR.map(([key, data]) => [key, data]);
        removeReplyFromAllPages(parentCommentId, commentId);
      }

      return { snapshots, replySnapshots, postId, parentCommentId };
    },

    onError: (err, _vars, ctx) => {
      if (ctx?.snapshots)
        ctx.snapshots.forEach(([key, data]) => qc.setQueryData(key, data));
      if (ctx?.replySnapshots)
        ctx.replySnapshots.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error((err?.message || "Error") + " — Failed to delete comment");
    },

    onSuccess: (data, _vars, ctx) => {
      const postId = data?.postId ?? ctx?.postId;
      const parentId = data?.parentCommentId ?? ctx?.parentCommentId;
      const delta = Number.isFinite(data?.delta) ? data.delta : 1;

      // If server says this removal took out a whole thread (delta>1),
      // we already did -1 optimistically; subtract the extra (delta - 1)
      if (postId && delta > 1) {
        const extra = delta - 1;

        qc.setQueryData(["posts", "infinite"], (old) => {
          if (!old?.pages?.length) return old;
          const pages = old.pages.map((page) => {
            if (!Array.isArray(page?.items)) return page;
            const items = page.items.map((p) =>
              p._id === postId
                ? {
                    ...p,
                    commentsCount: Math.max(0, (p.commentsCount ?? 0) - extra),
                  }
                : p
            );
            return { ...page, items };
          });
          return { ...old, pages };
        });

        qc.setQueryData(["post", postId], (old) =>
          old
            ? {
                ...old,
                commentsCount: Math.max(0, (old.commentsCount ?? 0) - extra),
              }
            : old
        );
      }

      // If we deleted a top-level thread entirely, drop its replies caches
      const isTopLevelDelete =
        parentId && data?.commentId && parentId === data.commentId;
      if (isTopLevelDelete) {
        qc.removeQueries({ queryKey: ["replies", String(parentId)] });
      }
    },

    onSettled: (_data, _err, _vars, ctx) => {
      if (ctx?.postId) invalidateAllCommentPages(ctx.postId);
      const parentId = _data?.parentCommentId ?? ctx?.parentCommentId;
      if (parentId) invalidateAllReplyPages(parentId);
    },
  });

  const likeComment = useMutation({
    mutationFn: (commentId) => api.likeComment(commentId),
    onSuccess: ({
      postId,
      commentId,
      parentCommentId,
      likesCount,
      userLiked,
    }) => {
      // Update in comments flat caches
      mapAllCommentPages(postId, (c) =>
        c._id === commentId ? { ...c, likesCount, userLiked } : c
      );

      // If it's a reply, also update replies caches
      if (parentCommentId && parentCommentId !== commentId) {
        mapAllReplyPages(parentCommentId, (r) =>
          r._id === commentId ? { ...r, likesCount, userLiked } : r
        );
        // Optional freshness
        invalidateAllReplyPages(parentCommentId);
      }
    },
    onError: (err) => {
      toast.error((err?.message || "Error") + " — Failed to like comment");
    },
  });

  const replyToComment = useMutation({
    mutationFn: ({ commentId, content }) =>
      api.replyToComment({ commentId, content }),

    onSuccess: (newReply) => {
      const parentId = newReply?.parentComment;
      if (!parentId) return;
      const postId = newReply?.post;

      // Append to replies flat cache (if present)
      const all = qc.getQueriesData({
        queryKey: ["replies", String(parentId)],
      });
      for (const [key, data] of all) {
        if (!data?.replies) continue;
        qc.setQueryData(key, {
          ...data,
          replies: [...data.replies, newReply],
        });
      }

      // bump counts in lists and single post
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old?.pages?.length) return old;
        const pages = old.pages.map((page) => {
          if (!Array.isArray(page?.items)) return page;
          const items = page.items.map((p) =>
            p._id === postId
              ? { ...p, commentsCount: (p.commentsCount ?? 0) + 1 }
              : p
          );
          return { ...page, items };
        });
        return { ...old, pages };
      });
      qc.setQueryData(["post", postId], (old) =>
        old ? { ...old, commentsCount: (old.commentsCount ?? 0) + 1 } : old
      );

      // Refresh full thread (cursor can change)
      invalidateAllReplyPages(parentId);
    },
    onError: (err) => {
      toast.error((err?.message || "Error") + " — Failed to reply");
    },
  });

  return {
    // queries
    commentsQuery, // { data: { comments, pageInfo, raw }, ... }
    repliesQuery, // { data: { replies, pageInfo, raw }, ... }

    // pagination functions for loading more --- comments
    fetchNextCommentPage: commentsQuery.fetchNextPage,
    hasNextCommentPage: commentsQuery.hasNextPage,
    isFetchingNextCommentPage: commentsQuery.isFetchingNextPage,

    // pagination functions for loading more comments
    fetchNextReplyPage: repliesQuery.fetchNextPage,
    hasNextReplyPage: repliesQuery.hasNextPage,
    isFetchingNextReplyPage: repliesQuery.isFetchingNextPage,

    // mutations
    createComment,
    updateComment,
    deleteComment,
    likeComment,
    replyToComment,
  };
}
