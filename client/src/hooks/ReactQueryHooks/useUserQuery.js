import { useQuery } from "@tanstack/react-query";
import { findTotalNumOfUsers, searchUsers } from "../../api/quererSearch";

/** Total users (number) */
export function useUsersCount(opts = {}) {
  return useQuery({
    queryKey: ["users", "count"],
    queryFn: findTotalNumOfUsers,
    staleTime: 300_000,
    ...opts,
  });
}

/**
 * User search
 *   params: {object}
 *   - q: string (debounced by caller)
 *   - status: "active" | "banned" | "all"
 *   - enabled: boolean (only fetch when true)
 */
export function useUserSearch({ q, status = "active", enabled }, opts = {}) {
  return useQuery({
    queryKey: ["users", "search", { q, status }],
    queryFn: () => searchUsers({ query: q, status }),
    enabled,
    keepPreviousData: true,
    ...opts,
  });
}
