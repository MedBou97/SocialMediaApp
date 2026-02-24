// api/notifications.js
import axios from "axios";

export const list = async ({ cursor, limit = 20 }) => {
  const params = {};
  if (cursor) params.cursor = cursor;
  if (limit) params.limit = limit;

  const { data } = await axios.get("/api/notification/list", { params });
  if (!data?.success)
    throw new Error(data?.message || "Failed to fetch notifications");
  return data; // { items, nextCursor, unread }
};

export const markRead = async (id) => {
  const { data } = await axios.patch(`/api/notification/markRead/${id}`);
  if (!data?.success) throw new Error("Failed to mark read" + data?.message);
  return data; // { notification }
};

export const markAllRead = async () => {
  const { data } = await axios.patch(`/api/notification/markAllRead`);
  if (!data?.success)
    throw new Error(data?.message || "Failed to mark all read");
  return data;
};
