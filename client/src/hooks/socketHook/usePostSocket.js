// features/posts/hooks/usePostRealtime.js
import { useEffect, useContext } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AuthContext } from "../../context/AuthContext";

export function usePostRealtime() {
  const { socket } = useContext(AuthContext);
  const qc = useQueryClient();

  useEffect(() => {
    if (!socket) return;

    const PAGE_LIMIT = 20; // keep this in sync with your query's ?limit
    const REBALANCE = false; // set true to pull items up from later pages after deletes

    const rebalancePages = (pages) => {
      if (!REBALANCE) return pages;
      const out = pages.map((pg) => ({ ...pg, items: [...(pg.items ?? [])] }));
      for (let i = 0; i < out.length - 1; i++) {
        while (
          out[i].items.length < PAGE_LIMIT &&
          (out[i + 1].items?.length ?? 0) > 0
        ) {
          out[i].items.push(out[i + 1].items.shift());
        }
      }
      return out;
    };

    const onCreatePost = (post) => {
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old?.pages?.length) return old;

        // ignore if it already exists
        for (const pg of old.pages) {
          if (
            Array.isArray(pg?.items) &&
            pg.items.some((p) => p._id === post._id)
          ) {
            return old;
          }
        }

        // prepend to first page and cap to PAGE_LIMIT
        const pages = old.pages.slice();
        const first = pages[0];
        if (Array.isArray(first?.items)) {
          pages[0] = {
            ...first,
            items: [post, ...first.items].slice(0, PAGE_LIMIT),
          };
        }
        return { ...old, pages };
      });

      qc.setQueryData(["post", post._id], (o) =>
        o ? { ...o, ...post } : post
      );
    };

    const onUpdatePost = (post) => {
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old?.pages?.length) return old;

        let found = false;
        const pages = old.pages.map((pg) => {
          if (!Array.isArray(pg?.items)) return pg;
          const i = pg.items.findIndex((p) => p._id === post._id);
          if (i === -1) return pg;
          found = true;
          const items = pg.items.slice();
          items[i] = { ...items[i], ...post };
          return { ...pg, items };
        });

        // If not found, do nothing (it’s an update for a post we haven’t loaded yet)
        if (!found) return old;

        return { ...old, pages };
      });

      qc.setQueryData(["post", post._id], (o) =>
        o ? { ...o, ...post } : post
      );
    };

    // Remove: delete from all pages; optional rebalance to keep page sizes steady
    const onRemovePost = ({ postId }) => {
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old?.pages?.length) return old;

        let changed = false;
        let pages = old.pages.map((pg) => {
          if (!Array.isArray(pg?.items)) return pg;
          const filtered = pg.items.filter((p) => p._id !== postId);
          if (filtered.length !== pg.items.length) changed = true;
          return { ...pg, items: filtered };
        });

        if (!changed) return old; // nothing to do
        pages = rebalancePages(pages); // optional

        return { ...old, pages };
      });

      // drop single-post cache
      qc.removeQueries({ queryKey: ["post", postId], exact: true });
    };

    // Likes: update across all pages of the infinite cache
    const onLikePost = ({ postId, likesCount, userLiked }) => {
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old?.pages?.length) return old;

        const pages = old.pages.map((pg) => {
          if (!Array.isArray(pg?.items)) return pg;
          const items = pg.items.map((p) =>
            p._id === postId
              ? {
                  ...p,
                  likesCount,
                  ...(userLiked != null ? { userLiked } : {}),
                }
              : p
          );
          return { ...pg, items };
        });

        return { ...old, pages };
      });

      // keep single-post cache in sync (if open)
      qc.setQueryData(["post", postId], (o) =>
        o
          ? { ...o, likesCount, ...(userLiked != null ? { userLiked } : {}) }
          : o
      );
    };

    // --- helpers ---
    const isInFeed = (id) => {
      const data = qc.getQueryData(["posts", "infinite"]);
      return !!data?.pages?.some(
        (pg) => Array.isArray(pg?.items) && pg.items.some((p) => p._id === id)
      );
    };

    const hasSingle = (id) => !!qc.getQueryData(["post", id]);

    const bumpCommentsIfLoaded = (postId, delta = 1) => {
      const inFeed = isInFeed(postId);
      const inSingle = hasSingle(postId);

      // only touch feed if that post exists in the loaded pages
      if (inFeed) {
        qc.setQueryData(["posts", "infinite"], (old) => {
          if (!old?.pages?.length) return old;

          let changed = false;
          const pages = old.pages.map((pg) => {
            if (!Array.isArray(pg?.items)) return pg;
            let anyChanged = false;
            const items = pg.items.map((p) => {
              if (p._id !== postId) return p;
              anyChanged = true;
              return {
                ...p,
                commentsCount: Math.max(0, (p.commentsCount ?? 0) + delta),
              };
            });
            if (anyChanged) changed = true;
            return anyChanged ? { ...pg, items } : pg;
          });

          return changed ? { ...old, pages } : old;
        });
      }

      // only touch single-post cache if it's present
      if (inSingle) {
        qc.setQueryData(["post", postId], (o) =>
          o
            ? {
                ...o,
                commentsCount: Math.max(0, (o.commentsCount ?? 0) + delta),
              }
            : o
        );
      }
    };

    // --- events ---
    const onNewComment = ({ postId, parentCommentId = null }) => {
      const inFeed = isInFeed(postId);

      if (inFeed) {
        // only refetch active queries (no-op if the user isn't viewing them)

        parentCommentId
          ? qc.refetchQueries({
              queryKey: ["replies", parentCommentId],
            })
          : qc.refetchQueries({
              queryKey: ["comments", postId],
            });

        bumpCommentsIfLoaded(postId, +1);
      }
    };

    const onDeleteComment = ({ postId, delta = 1, parentCommentId = null }) => {
      const inFeed = isInFeed(postId);

      if (inFeed) {
        parentCommentId
          ? qc.refetchQueries({
              queryKey: ["replies", parentCommentId],
            })
          : qc.refetchQueries({
              queryKey: ["comments", postId],
            });

        bumpCommentsIfLoaded(postId, -Math.abs(delta));
      }
    };

    const onEditLikeComment = ({ postId, parentCommentId = null }) => {
      const inFeed = isInFeed(postId);

      if (inFeed) {
        parentCommentId
          ? qc.refetchQueries({
              queryKey: ["replies", parentCommentId],
            })
          : qc.refetchQueries({
              queryKey: ["comments", postId],
            });
      }
    };

    socket.on("post:created", onCreatePost);
    socket.on("post:updated", onUpdatePost);
    socket.on("post:deleted", onRemovePost);
    socket.on("post:liked", onLikePost);

    // updating the comments when a comment is proccessed and viewers aren in that post modal
    socket.on("post:newComment", onNewComment);
    socket.on("post:deleteComment", onDeleteComment);
    socket.on("post:editLikeComment", onEditLikeComment);

    // optional safety: catch-up on reconnect
    const onConnect = () =>
      qc.invalidateQueries({ queryKey: ["posts", "infinite"] });
    socket.on("reconnect", onConnect);

    return () => {
      socket.off("post:created", onCreatePost);
      socket.off("post:updated", onUpdatePost);
      socket.off("post:deleted", onRemovePost);
      socket.off("post:liked", onLikePost);
      socket.off("reconnect", onConnect);

      // comment events
      socket.off("post:newComment", onNewComment);
      socket.off("post:deleteComment", onDeleteComment);
      socket.off("post:editLikeComment", onEditLikeComment);
    };
  }, [socket, qc]);
}
