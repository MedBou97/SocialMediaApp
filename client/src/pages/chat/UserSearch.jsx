import { useEffect, useRef, useState } from "react";
import { searchUsers } from "../../api/quererSearch";

export default function UserSearch({ onConversationClick }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  // dropdown open
  const [open, setOpen] = useState(false);

  const wrapperRef = useRef(null);

  function handleConversationClick(receiverUserId) {
    onConversationClick(receiverUserId);
    setOpen(false);
    setQuery("");
    setResults([]);
  }

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (query.trim().length < 3) {
      setResults([]);
      setOpen(false);
      return;
    }

    const id = setTimeout(async () => {
      setLoading(true);
      try {
        const users = await searchUsers({ query: query.trim() });
        setResults(users ?? []);
        setOpen(true);
      } finally {
        setLoading(false);
      }
    }, 500);

    return () => clearTimeout(id);
  }, [query]);

  return (
    <div className="relative" ref={wrapperRef}>
      <input
        className="border rounded-full bg-white px-4 py-2 w-full"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search users by name"
        onFocus={() => results.length > 0 && setOpen(true)}
      />

      {loading && (
        <div className="absolute mt-1 ml-4 text-sm text-gray-500">
          Searching…
        </div>
      )}

      {open && results.length > 0 && (
        <div className="absolute z-10 top-8 w-full pt-3">
          {results.map((u) => (
            <button
              key={u._id}
              className="w-full text-left px-3 py-2 bg-white border-b border-gray-400 hover:bg-gray-50 flex items-center gap-2"
              onClick={() => handleConversationClick(u._id)}
            >
              <img
                src={u.profilePic?.url || "/avatars/default.png"}
                alt=""
                className="w-7 h-7 rounded-full"
              />
              <span>{u.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
