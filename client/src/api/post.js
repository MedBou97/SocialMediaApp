import axios from "axios";

// fetch posts ******* I know these comments are dumb but my codes my rules
export const fetchPosts = async ({ cursor, limit = 20 } = {}) => {
  try {
    const params = {};
    if (cursor) params.cursor = cursor;
    if (limit) params.limit = limit;

    const { data } = await axios.get("/api/post/list", { params });
    if (!data?.success)
      throw new Error(data?.message || "Failed to fetch posts");
    // shape: { items, nextCursor, hasMore }
    return data;
  } catch (err) {
    const msg =
      err?.response?.data?.message || err.message || "Failed to fetch posts";
    throw new Error(msg);
  }
};

// get post by id
export const getPost = async (postId) => {
  try {
    const { data } = await axios.get(`/api/post/get/${postId}`);
    if (!data?.success) {
      throw new Error(data?.message || "Failed to get post");
    }
    return data.post;
  } catch (err) {
    // console.error("Error getting post:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to get post";
    throw new Error(msg);
  }
};

// Create a post
export const createPost = async (formData) => {
  try {
    const { data } = await axios.post("/api/post/create", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    if (!data?.success) {
      throw new Error(data?.message || "Failed to create post");
    }
    return data.post;
  } catch (err) {
    console.error("Error creating post:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to create post";
    throw new Error(msg);
  }
};

// update post
export const updatePost = async ({ postId, formData }) => {
  try {
    const { data } = await axios.put(`/api/post/update/${postId}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    if (!data?.success) {
      throw new Error(data?.message || "Failed to update post");
    }
    return data.post;
  } catch (err) {
    console.error("Error updating post:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to update post";
    throw new Error(msg);
  }
};

// Delete a post
export const deletePost = async (postId) => {
  try {
    const { data } = await axios.delete(`/api/post/delete/${postId}`);
    if (!data?.success) {
      throw new Error(data?.message || "Failed to delete post");
    }
    return postId;
  } catch (err) {
    console.error("Error deleting post:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to delete post";
    throw new Error(msg);
  }
};

// Like/unlike a post
export const toggleLike = async (postId) => {
  try {
    const { data } = await axios.patch(`/api/post/like/${postId}`);
    if (!data?.success) {
      throw new Error(data?.message || "Failed to like post");
    }
    if (data.success) {
      return { postId, likesCount: data.likesCount, userLiked: data.userLiked };
    }
  } catch (err) {
    console.error("Error toggling like:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to (un)like post";
    throw new Error(msg);
  }
};
