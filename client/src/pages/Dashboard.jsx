import { useMemo, useRef, useState, useEffect } from "react";
import { IoSearchOutline } from "react-icons/io5";
import Profile from "./Profile";

// hooks you added
import useDebounce from "../hooks/useDebounce";
import {
  useUsersCount,
  useUserSearch,
} from "../hooks/ReactQueryHooks/useUserQuery";
import {
  useActivitySummary,
  useTopUsers,
  useRecentActivity,
} from "../hooks/ReactQueryHooks/useActivityQuery";

const Dashboard = () => {
  const [showSearch, setShowSearch] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("active"); // 'active' | 'banned' | 'all'
  const inputRef = useRef(null);
  const wrapperRef = useRef(null);

  // viewing user profile state
  const [isProfileOpen, setProfileOpen] = useState(false);
  const [selectedUser, setSeletedUser] = useState(null);
  const handleUserClicked = (user) => {
    setSeletedUser(user);
    setProfileOpen(true);
  };

  // Debounce the search text so we don't spam the server
  const debouncedQ = useDebounce(q, 300);
  const trimmedQ = debouncedQ.trim();

  // === Queries (cached via React Query) ===
  const { data: totalUsers, isLoading: totalLoading } = useUsersCount();
  const { data: summary, isLoading: summaryLoading } = useActivitySummary("7d");
  const { data: topRes, isLoading: topLoading } = useTopUsers({
    type: "post",
    range: "30d",
    limit: 8,
  });
  const { data: recentRes, isLoading: recentLoading } = useRecentActivity(12);

  // Search (enabled only when search is open and there is text)
  const { data: searchResults = [], isFetching: searching } = useUserSearch({
    q: trimmedQ,
    status,
    enabled: showSearch && trimmedQ.length > 0,
  });

  // Helpers
  const formatNum = (n) => (n ?? 0).toLocaleString();
  const timeAgo = (d) => {
    const t = new Date(d).getTime();
    const diff = Math.max(0, Date.now() - t);
    const s = Math.floor(diff / 1000);
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    const days = Math.floor(h / 24);
    return `${days}d ago`;
  };

  // derive countsByType map from summary
  const countsMap = useMemo(() => {
    const map = { post: 0, comment: 0, login: 0, signup: 0 };
    summary?.countsByType?.forEach((row) => {
      map[row._id] = row.count;
    });
    return map;
  }, [summary]);

  // autofocus when opening search
  useEffect(() => {
    if (showSearch) inputRef.current?.focus();
  }, [showSearch]);

  // close search when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (
        showSearch &&
        wrapperRef.current &&
        !wrapperRef.current.contains(e.target)
      ) {
        setShowSearch(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [showSearch]);

  const onKeyDown = (e) => {
    if (e.key === "Escape") setShowSearch(false);
  };

  const topUsers = topRes?.rows || [];
  const recent = recentRes?.rows || [];

  return (
    <div className="flex flex-col px-4 py-5 lg:pt-20">
      {/* Search bar */}
      <div ref={wrapperRef} className="flex flex-col gap-3">
        <div className="flex items-center justify-between p-3 shadow-lg border border-gray-300 rounded-full bg-white">
          {!showSearch ? (
            <p
              onClick={() => setShowSearch((s) => !s)}
              className="text-2xl pl-3 font-sans tracking-wider"
            >
              {totalLoading ? "…" : `${formatNum(totalUsers)} members`}
            </p>
          ) : (
            <div className="flex-1 mr-3">
              <div
                className="flex items-center gap-2 border rounded-full px-3 py-2 focus-within:ring-2
               focus-within:ring-blue-500 transition-all duration-200"
              >
                <input
                  ref={inputRef}
                  onKeyDown={onKeyDown}
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Name or email"
                  className="w-full outline-none bg-transparent"
                />
                {/* status segmented control */}
                <div
                  role="group"
                  aria-label="Filter by status"
                  className="shrink-0 ml-2 flex rounded-full border border-gray-300 overflow-hidden text-[12px]"
                >
                  {[
                    { v: "active", label: "Active" },
                    { v: "banned", label: "Banned" },
                    { v: "all", label: "All" },
                  ].map(({ v, label }) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setStatus(v)}
                      className={`pl-1.5 py-1 pr-2 focus:outline-none focus:ring-2 focus:ring-blue-500
                          ${status === v ? "bg-blue-600 text-white" : "bg-white hover:bg-gray-100"}`}
                      aria-pressed={status === v}
                    >
                      <span className="xs:hidden">{label}</span>
                      <span className="hidden xs:inline">{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            aria-label={showSearch ? "Close search" : "Open search"}
            onClick={() => setShowSearch((s) => !s)}
            className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-100 active:scale-95 transition"
          >
            <IoSearchOutline className="w-8 h-8" />
          </button>
        </div>

        {/* Results list */}
        {showSearch && q !== "" && (
          <div className="bg-white rounded-xl shadow border p-2">
            {searching && (
              <div className="p-3 text-sm text-gray-500">Searching…</div>
            )}
            {!searching && searchResults.length === 0 && trimmedQ && (
              <div className="p-3 text-sm text-gray-500">No results</div>
            )}
            {!searching &&
              searchResults.map((u) => (
                <div
                  key={u._id}
                  className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg"
                  onClick={() => handleUserClicked(u)}
                >
                  <img
                    src={u?.profilePic?.url}
                    alt={u.name}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <div className="text-sm">
                    <div className="font-medium">{u.name}</div>
                    <div className="text-gray-600">
                      {u.username ? `@${u.username}` : u.email}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* ===== Activity KPIs ===== */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-6 gap-3">
        <KpiCard
          label="Daily active users"
          value={summaryLoading ? "…" : (summary?.dau ?? 0)}
        />
        <KpiCard
          label="Weekly active users"
          value={summaryLoading ? "…" : (summary?.wau ?? 0)}
        />
        <KpiCard
          label="Monthly active users"
          value={summaryLoading ? "…" : (summary?.mau ?? 0)}
        />
        <KpiCard
          label="Posts (7d)"
          value={summaryLoading ? "…" : countsMap.post}
        />
        <KpiCard
          label="Comments (7d)"
          value={summaryLoading ? "…" : countsMap.comment}
        />
        <KpiCard
          label="Logins (7d)"
          value={summaryLoading ? "…" : countsMap.login}
        />
      </div>

      {/* ===== Top Users & Recent Activity ===== */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top posters */}
        <div className="bg-white rounded-2xl shadow border p-4 lg:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold">Top Posters (30d)</h3>
          </div>
          {topLoading ? (
            <div className="text-sm text-gray-500">Loading…</div>
          ) : (topUsers?.length ?? 0) === 0 ? (
            <div className="text-sm text-gray-500">No data</div>
          ) : (
            <ul className="divide-y">
              {topUsers.map((u) => (
                <li key={u.userId} className="py-2 flex items-center gap-3">
                  <img
                    src={u?.profilePic?.url}
                    alt={u.name}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium">{u.name}</div>
                    <div className="text-xs text-gray-500">{u.email}</div>
                  </div>
                  <div className="text-sm font-semibold">
                    {formatNum(u.count)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-2xl shadow border p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold">Recent Activity</h3>
          </div>
          {recentLoading ? (
            <div className="text-sm text-gray-500">Loading…</div>
          ) : (recent?.length ?? 0) === 0 ? (
            <div className="text-sm text-gray-500">No recent activity</div>
          ) : (
            <ul className="divide-y">
              {recent.map((row) => (
                <li key={row._id} className="py-2 flex items-center gap-3">
                  <img
                    src={row?.userId?.profilePic?.url}
                    alt={row?.userId?.name}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <div className="flex-1">
                    <div className="text-sm">
                      <span className="font-medium">{row?.userId?.name}</span>{" "}
                      <span className="text-gray-600">
                        {row.type === "post"
                          ? "posted"
                          : row.type === "comment"
                            ? "commented"
                            : row.type === "login"
                              ? "logged in"
                              : "signed up"}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">
                      {timeAgo(row.createdAt)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* user profile modal */}
      {isProfileOpen && (
        <Profile
          otherUser={selectedUser}
          onClose={() => setProfileOpen(false)}
        />
      )}
    </div>
  );
};

function KpiCard({ label, value }) {
  const display = typeof value === "number" ? value.toLocaleString() : value;
  return (
    <div className="bg-white rounded-2xl shadow border p-4">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-2xl font-semibold">{display}</div>
    </div>
  );
}

export default Dashboard;
