import { useContext, useEffect } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { AuthContext } from "../../context/AuthContext.jsx";
import * as api from "../../api/notification.js";
import toast from "react-hot-toast";

export function useNotificationQuery({ limit = 20 }) {
  const { socket, authUser } = useContext(AuthContext);
  const qc = useQueryClient();

  const notificationQuery = useInfiniteQuery({
    queryKey: ["notifications"],
    queryFn: ({ pageParam }) => api.list({ cursor: pageParam, limit }),
    getNextPageParam: (last) => last?.nextCursor ?? undefined,
    select: (data) => {
      const items = data.pages.flatMap((p) => p.items ?? []);

      // unread first, then newer first within each group
      const itemsSorted = items.slice().sort((a, b) => {
        const aUnread = !a.isRead;
        const bUnread = !b.isRead;
        if (aUnread !== bUnread) return aUnread ? -1 : 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      const unread = data.pages.length ? data.pages[0].unread : 0;
      return { items: itemsSorted, unread, raw: data };
    },
  });

  const markRead = useMutation({
    mutationFn: (id) => api.markRead(id),
    onSuccess: ({ notification }) => {
      qc.setQueryData(["notifications"], (old) => {
        if (!old?.pages?.length) return old;
        const pages = old.pages.map((pg, idx) => {
          const items = pg.items?.map((n) =>
            n._id === notification._id
              ? { ...n, isRead: true, readAt: notification.readAt }
              : n
          );
          // update unread only on the newest page (index 0)
          const nextUnread =
            idx === 0 ? Math.max(0, (pg.unread ?? 0) - 1) : pg.unread;
          return idx === 0
            ? { ...pg, items, unread: nextUnread }
            : { ...pg, items };
        });
        return { ...old, pages };
      });
    },
    onError: (e) => toast.error(e.message || "Failed to mark read"),
  });

  const markAllRead = useMutation({
    mutationFn: () => api.markAllRead(),
    onSuccess: () => {
      qc.setQueryData(["notifications"], (old) => {
        if (!old?.pages?.length) return old;
        const pages = old.pages.map((pg, idx) => {
          const items = pg.items?.map((n) => ({
            ...n,
            isRead: true,
            readAt: n.readAt ?? new Date().toISOString(),
          }));
          return idx === 0 ? { ...pg, items, unread: 0 } : { ...pg, items };
        });
        return { ...old, pages };
      });
    },
    onError: (e) => toast.error(e.message || "Failed to mark all read"),
  });

  // Realtime: prepend new notif + update unread
  useEffect(() => {
    if (!socket || !authUser) return;

    const onNew = ({ item }) => {
      qc.setQueryData(["notifications"], (old) => {
        if (!old?.pages?.length) return old;

        // is this notif already present in any page?
        const exists = old.pages.some(
          (pg) =>
            Array.isArray(pg.items) && pg.items.some((n) => n._id === item._id)
        );

        const pages = [...old.pages];
        const first = pages[0] ?? { items: [], unread: 0 };

        // only prepend if not already there
        const newItems = exists ? first.items : [item, ...(first.items || [])];

        // bump unread only if it’s new & unread
        const newUnread =
          (first.unread ?? 0) + (!exists && !item.isRead ? 1 : 0);

        pages[0] = { ...first, items: newItems, unread: newUnread };
        return { ...old, pages };
      });
    };

    socket.on("notification:new", onNew);
    return () => socket.off("notification:new", onNew);
  }, [socket, authUser, qc]);

  return {
    notificationQuery, // data: { items, unread, raw }, hasNextPage, fetchNextPage, ...
    markRead,
    markAllRead,
  };
}
