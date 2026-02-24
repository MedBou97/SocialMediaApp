// src/components/Navigation/MobileBottomTabs.jsx
import { NavLink } from "react-router-dom";
import { FiHome, FiMessageCircle, FiBell, FiUser } from "react-icons/fi";
import { RxDashboard } from "react-icons/rx";
import { AuthContext } from "../../context/AuthContext";
import { useContext } from "react";

export default function MobileBottomTabs({
  notifications = {},
  showNav = true,
}) {
  const { authUser } = useContext(AuthContext);
  const isAdmin = authUser?.role === "admin";

  // uniform sizing for all tabs
  const tabBase =
    "relative flex flex-col items-center justify-center h-16 w-full py-3 text-sm leading-none";

  const tabs = [
    { to: "/", label: "Home", Icon: FiHome, key: "Home" },
    { to: "/news", label: "News", Icon: FiBell, key: "News" },
    { to: "/chat", label: "Chat", Icon: FiMessageCircle, key: "Chat" },
    { to: "/profile", label: "Profile", Icon: FiUser, key: "Profile" },
  ];

  // add dashboard only for admins
  if (isAdmin) {
    tabs.push({
      to: "/dashboard",
      label: "Dashboard",
      Icon: RxDashboard,
      key: "Dashboard",
    });
  }

  return (
    <nav
      className={`lg:hidden fixed bottom-0 inset-x-0 z-40 transition-transform duration-300 ${
        showNav ? "translate-y-0" : "translate-y-full"
      }`}
      aria-label="Bottom Navigation"
    >
      <div
        className="mx-auto max-w-screen-lg bg-white backdrop-blur supports-[backdrop-filter]:bg-white
        shadow-[0_-6px_20px_rgba(0,0,0,0.08)] border-t relative"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className={`grid ${isAdmin ? "grid-cols-5" : "grid-cols-4"}`}>
          {tabs.map(({ to, label, Icon, key }) => (
            // Normal tabs
            <li key={key} className="contents">
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `${tabBase} ${isActive ? "text-blue-600" : "text-gray-600"}`
                }
              >
                <div className="relative">
                  <Icon className="text-2xl" />
                  {notifications[key] > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] leading-[18px] text-center">
                      {notifications[key]}
                    </span>
                  )}
                </div>
                <span className="mt-1">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
