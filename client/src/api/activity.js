// src/api/activities.js
import axios from "axios";

const base = "/api/activity";

const handle = async (promise, fallbackMsg) => {
  try {
    const { data } = await promise;
    if (!data?.success) throw new Error(data?.message || fallbackMsg);
    return data;
  } catch (err) {
    const msg = err?.response?.data?.message || err.message || fallbackMsg;
    throw new Error(msg);
  }
};

// Summary: counts + DAU/WAU/MAU
export const getActivitySummary = (range = "7d") =>
  handle(
    axios.get(`${base}/summary`, { params: { range } }),
    "Failed to get activity summary"
  );

// Time series by day
export const getActivityTimeSeries = (range = "30d") =>
  handle(
    axios.get(`${base}/timeSeries`, { params: { range } }),
    "Failed to get activity time series"
  );

// Top users by type (post/comment/login/signup)
export const getTopUsers = ({
  type = "post",
  range = "30d",
  limit = 10,
} = {}) =>
  handle(
    axios.get(`${base}/topUsers`, { params: { type, range, limit } }),
    "Failed to get top users"
  );

// Signup → First post within 7 days
export const getSignupToPostFunnel = (range = "30d") =>
  handle(
    axios.get(`${base}/signupToPostFunnel`, { params: { range } }),
    "Failed to get signup→post funnel"
  );

// Recent activity feed
export const getRecentActivity = (limit = 20) =>
  handle(
    axios.get(`${base}/recent`, { params: { limit } }),
    "Failed to get recent activity"
  );
