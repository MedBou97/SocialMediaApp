import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getActivitySummary,
  getActivityTimeSeries,
  getTopUsers,
  getRecentActivity,
  getSignupToPostFunnel,
} from "../../api/activity";

export function useActivitySummary(range = "7d", opts = {}) {
  return useQuery({
    queryKey: ["activity", "summary", range],
    queryFn: () => getActivitySummary(range),
    ...opts,
  });
}

export function useActivityTimeSeries(range = "30d", opts = {}) {
  return useQuery({
    queryKey: ["activity", "timeseries", range],
    queryFn: () => getActivityTimeSeries(range),
    ...opts,
  });
}

export function useTopUsers(
  { type = "post", range = "30d", limit = 8 } = {},
  opts = {}
) {
  return useQuery({
    queryKey: ["activity", "top-users", { type, range, limit }],
    queryFn: () => getTopUsers({ type, range, limit }),
    staleTime: 300_000, // cache longer if you like
    ...opts,
  });
}

export function useRecentActivity(limit = 12, opts = {}) {
  return useQuery({
    queryKey: ["activity", "recent", limit],
    queryFn: () => getRecentActivity(limit),
    ...opts,
  });
}

export function useSignupToPostFunnel(range = "30d", opts = {}) {
  return useQuery({
    queryKey: ["activity", "funnel", range],
    queryFn: () => getSignupToPostFunnel(range),
    ...opts,
  });
}

/** Optional helpers to invalidate after mutations (ban/unban etc.) */
export function useInvalidateActivity() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["activity"] });
}
