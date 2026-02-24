import axios from "axios";

// fetch top level comment
export const getCommentsByPost = async ({ postId, cursor, limit = 20 }) => {
  const params = {};
  if (cursor) params.cursor = cursor;
  if (limit) params.limit = limit;

  const { data } = await axios.get(`/api/comment/${postId}`, { params });
  if (!data?.success)
    throw new Error(data?.message, "--- Failed to fetch comments");
  return {
    comments: data.comments,
    pageInfo: data.pageInfo, // { nextCursor, hasMore, limit }
  };
};

// get replies for a comment
export const getRepliesByComment = async ({
  commentId,
  cursor,
  limit = 20,
}) => {
  const params = {};
  if (cursor) params.cursor = cursor;
  if (limit) params.limit = limit;

  const { data } = await axios.get(`/api/comment/replies/${commentId}`, {
    params,
  });
  if (!data?.success)
    throw new Error(data?.message, "--- Failed to fetch replies");
  return {
    replies: data.replies,
    pageInfo: data.pageInfo, // { nextCursor, hasMore, limit }
  };
};

// create comment
export const createComment = async ({ postId, content }) => {
  try {
    const { data } = await axios.post("/api/comment/create", {
      postId,
      content,
    });
    if (!data?.success) {
      throw new Error(data?.message || "Failed to create comment");
    }
    return data.comment;
  } catch (err) {
    console.error("Error creating comment:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to create comment";
    throw new Error(msg);
  }
};

// update comment
export const updateComment = async ({ commentId, content }) => {
  try {
    const { data } = await axios.put("/api/comment/update", {
      commentId,
      content,
    });
    if (!data?.success) {
      throw new Error(data?.message || "Failed to update comment");
    }
    return { comment: data.comment, postId: data.postId };
  } catch (err) {
    console.error("Error updating comment:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to update comment";
    throw new Error(msg);
  }
};

// delete comment
export const deleteComment = async ({ commentId, postId }) => {
  try {
    const { data } = await axios.delete(`/api/comment/delete/${commentId}`);
    if (!data?.success) {
      throw new Error(data?.message || "Failed to delete comment");
    }
    return data;
  } catch (err) {
    console.error("Error deleting comment:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to delete comment";
    throw new Error(msg);
  }
};

// reply to comment
export const replyToComment = async ({ commentId, content }) => {
  try {
    const { data } = await axios.post("/api/comment/reply", {
      commentId,
      content,
    });
    if (!data?.success) {
      throw new Error(data?.message || "Failed to reply to comment");
    }
    return data.reply;
  } catch (err) {
    console.error("Error replying to comment:", err.message);
    const msg =
      err?.response?.data?.message ||
      err.message ||
      "Failed to reply to comment";
    throw new Error(msg);
  }
};

// like comment
export const likeComment = async (commentId) => {
  try {
    const { data } = await axios.patch(`/api/comment/like/${commentId}`);
    if (!data?.success) {
      throw new Error(data?.message || "Failed to like comment");
    }
    return {
      commentId,
      parentCommentId: data.parentCommentId,
      postId: data.postId,
      likesCount: data.likesCount,
      userLiked: data.userLiked,
    };
  } catch (err) {
    console.error("Error liking comment:", err.message);
    const msg =
      err?.response?.data?.message || err.message || "Failed to like comment";
    throw new Error(msg);
  }
};
