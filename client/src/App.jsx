import NavBar from "./components/Navigation/index.jsx";
import { Routes, Route, Navigate, Outlet, useMatch } from "react-router-dom";
import Home from "./pages/Home";
import News from "./pages/News";
import Profile from "./pages/Profile";
import Chat from "./pages/chat/index.jsx";
import ConversationPage from "./pages/chat/ConversationPage.jsx";
import Login from "./pages/Login";
import Title from "./components/Title";
import { Toaster } from "react-hot-toast";
import { useContext, useEffect } from "react";
import { AuthContext } from "./context/AuthContext.jsx";
import { usePostRealtime } from "./hooks/socketHook/usePostSocket.js";
import { useChatRealTime } from "./hooks/socketHook/useChatSocket.js";
import Dashboard from "./pages/Dashboard.jsx";
import Welcome from "./pages/Welcome.jsx";

function App() {
  const { authUser, authChecked, authLoading, socket } =
    useContext(AuthContext);

  // implement real-time updates in the home page (posts, likes, comments)
  usePostRealtime();
  useChatRealTime();

  // connect the web socket once logged in
  useEffect(() => {
    if (!socket) return;
    const subscribe = () => socket.emit("app:subscribe");
    subscribe(); // initial subscribe
    socket.on("connect", subscribe); // subscribe when reconnect
    return () => {
      socket.off("connect", subscribe);
      socket.emit("app:unsubscribe");
    };
  }, [socket]);

  // Guard components
  // const RequireAuth = () => {
  //   if (!authUser) return <Navigate to="/login" replace />;

  //   // hide the navbar and the title inside a conversation page
  //   const inConversation = !!useMatch("/chat/:conversationId");

  //   return (
  //     <>
  //       <Toaster />
  //       {/* Render shell everywhere EXCEPT the single-conversation page */}
  //       {!inConversation && (
  //         <div>
  //           <Title className="lg:hidden" />
  //           <NavBar />
  //         </div>
  //       )}
  //       <Outlet />
  //     </>
  //   );
  // };
  const RequireAuth = () => {
    if (!authUser) return <Navigate to="/welcome" replace />; // go to guest page
    const inConversation = !!useMatch("/chat/:conversationId");
    return (
      <>
        <Toaster />
        {!inConversation && (
          <div>
            <Title className="lg:hidden" />
            <NavBar />
          </div>
        )}
        <Outlet />
      </>
    );
  };

  const RequireGuest = () => {
    const { authUser } = useContext(AuthContext);
    return !authUser ? (
      <>
        <Toaster />
        <Outlet />
      </>
    ) : (
      <Navigate to="/" replace />
    );
  };

  // Wait for auth status
  if (!authChecked || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Toaster />
      </div>
    );
  }

  return (
    <Routes>
      {/* Protected routes */}
      <Route element={<RequireAuth />}>
        <Route index element={<Home />} />
        <Route path="news" element={<News />} />
        <Route path="profile" element={<Profile />} />
        <Route path="chat">
          <Route index element={<Chat />} />
          <Route path=":conversationId" element={<ConversationPage />} />
        </Route>

        {/* dashboad viewed only by admin */}
        {authUser?.role === "admin" && (
          <Route path="dashboard" element={<Dashboard />} />
        )}
      </Route>

      {/* Public-only routes */}
      <Route element={<RequireGuest />}>
        <Route path="login" element={<Login />} />
      </Route>
      {/* Public-only routes */}
      <Route element={<RequireGuest />}>
        <Route path="welcome" element={<Welcome />} />
        <Route path="login" element={<Login />} />
      </Route>

      {/* Fallback */}
      <Route
        path="*"
        element={<Navigate to={authUser ? "/" : "/welcome"} replace />}
      />
    </Routes>
  );
}

export default App;
