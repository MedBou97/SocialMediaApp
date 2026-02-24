import axios from "axios";

// search users to start conversation
export const searchUsers = async ({ query, status = "active" }) => {
  try {
    const { data } = await axios.post("/api/query/searchUsers", {
      query,
      status,
    });
    if (!data?.success) {
      throw new Error(data?.message || "Failed to search users");
    }
    return data.users; // array of 20 users
  } catch (err) {
    console.error("Error searching users:", err.message);
  }
};
// search users to start conversation
export const findTotalNumOfUsers = async () => {
  try {
    const { data } = await axios.get("/api/query/countUsers");
    if (!data?.success) {
      throw new Error(data?.message || "Failed to count users");
    }
    return data.totalNumOfUsers; // number
  } catch (err) {
    console.error("Error counting users:", err.message);
  }
};
