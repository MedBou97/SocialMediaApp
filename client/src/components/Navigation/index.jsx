import { useEffect, useState } from "react";
import DesKTopNavBar from "./DeskTopNavBar";
import MobileBottomTabs from "./TabsBar";
import { useNotificationQuery } from "../../hooks/ReactQueryHooks/useNoficationQuery";
import { useChatQuery } from "../../hooks/ReactQueryHooks/useChatQuery";

const NavBar = () => {
  const [showNav, setShowNav] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const { notificationQuery } = useNotificationQuery({});
  const { conversationsQuery } = useChatQuery();
  const { data } = notificationQuery;

  const unreadNotifications = data?.unread ?? 0;
  const totalUnseenMessages =
    conversationsQuery?.data?.totalUnseenMessages ?? 0;

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      setShowNav(currentY < lastScrollY);
      setLastScrollY(currentY);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lastScrollY]);

  const notifications = {
    Chat: totalUnseenMessages,
    News: unreadNotifications,
  };

  return (
    <>
      <DesKTopNavBar notifications={notifications} showNav={showNav} />

      {/* Mobile bottom tabs (replaces sidebar) */}
      <MobileBottomTabs notifications={notifications} showNav={showNav} />
    </>
  );
};

export default NavBar;
