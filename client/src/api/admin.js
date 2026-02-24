import axios from "axios";

export const banUser = async ({ userId, reason }) => {
  try {
    const { data } = await axios.post(`/api/admin/ban/${userId}`, {
      reason,
    });
    if (!data?.success) {
      throw new Error(data?.message || "Failed to ban user");
    }
    return data;
  } catch (err) {
    console.error("Error banning user:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to ban user";
    throw new Error(msg);
  }
};

export const unbanUser = async (userId) => {
  try {
    const { data } = await axios.post(`/api/admin/unban/${userId}`);
    if (!data?.success) {
      throw new Error(data?.message || "Failed to unban user");
    }
    return data;
  } catch (err) {
    console.error("Error unbanning user:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to unban user";
    throw new Error(msg);
  }
};
