import { createContext, useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import confirm from "../utils/confirm";

const backEndUrl = import.meta.env.VITE_BACKEND_URL;
axios.defaults.baseURL = backEndUrl;

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(
    () => localStorage.getItem("token") || null
  );
  const [authUser, setAuthUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true); // ← NEW
  const [authChecked, setAuthChecked] = useState(false); // ← NEW
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [socket, setSocket] = useState(null);

  const connectSocket = (jwt) => {
    try {
      if (!jwt) return;
      // if an old socket exists, drop it before making a new one
      if (socket?.connected) return;

      const s = io(backEndUrl, {
        auth: { token: jwt },
        transports: ["websocket"],
        reconnection: true,
        reconnectionDelay: 500,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 7, // ************ might change this later
      });

      setSocket(s);

      // include the socket id in the request
      s.on("connect", () => {
        axios.defaults.headers.common["x-socket-id"] = s.id;
      });
      s.on("disconnect", () => {
        delete axios.defaults.headers.common["x-socket-id"];
      });

      s.on("getOnlineUsers", (userIds) => setOnlineUsers(userIds));

      s.on("connect_error", (err) => {
        console.error("Socket connect error:", err?.message || err);
        toast.error("Socket connection failed");
      });
    } catch (error) {
      console.error("Error connecting to socket:", error);
      toast.error("Socket connection failed");
    }
  };

  const checkAuth = async () => {
    try {
      if (!token) {
        setAuthUser(null);
        return;
      }
      axios.defaults.headers.common.Authorization = `Bearer ${token}`;
      const { data } = await axios.get("/api/user/check-auth");
      if (data.success) {
        setAuthUser(data.user);
        connectSocket(token);
      }
    } catch (error) {
      // clean up
      localStorage.removeItem("token");
      setToken(null);
      setAuthUser(null);
      delete axios.defaults.headers.common.Authorization;

      // is user banned
      const status = error.response?.status;
      const msg = error.response?.data?.message;

      if (status === 403 && error.response?.data?.isBanned) {
        toast.error(msg || "This account is banned");
        // force reload after a short delay,
        setTimeout(() => window.location.reload(), 1500); // still not working
        return;
      }
      console.error(
        "Error checking authentication:",
        error.response?.data?.message
      );
      toast.error(error.response?.data?.message || "Authentication failed");
    } finally {
      setAuthLoading(false); // done loading this round
      setAuthChecked(true); // first check completed at least once
    }
  };

  // Run on mount and whenever token changes
  useEffect(() => {
    setAuthLoading(true); // we’re about to check again
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const loginOrRegister = async (state, credentials) => {
    try {
      const { data } = await axios.post(`/api/user/${state}`, credentials);
      if (data.success) {
        localStorage.setItem("token", data.token);
        setToken(data.token); // triggers the effect above
        setAuthUser(data.user);
        connectSocket(data.token);
        axios.defaults.headers.common.Authorization = `Bearer ${data.token}`;
        toast.success(`Welcome To The Community ${data.user?.name}`);
      }
    } catch (error) {
      const { response } = error || {};
      // banned user case
      if (response?.status === 403 && response?.data?.isBanned) {
        await confirm({
          title: "Account Banned",
          text: response.data.message || "This account is banned.",
          confirmText: "Close",
          showCancel: false,
        });
        return; // stop further handling
      }
      throw error; // rethrow if you want upstream handling
    }
  };

  const logout = () => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
    localStorage.removeItem("token");
    setToken(null);
    setAuthUser(null);
    setOnlineUsers([]);
    delete axios.defaults.headers.common.Authorization;
    toast.success("Logged out successfully");
  };

  const updateUserProfile = async (profileData) => {
    try {
      const { data } = await axios.post(
        "/api/user/upload-profile-pic",
        profileData
      );
      if (data.success) {
        setAuthUser((prev) => ({ ...prev, profilePic: data.profilePic }));
        toast.success("Profile updated successfully");
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error(error.message || "Profile update failed");
    }
  };

  const removeProfilePic = async () => {
    try {
      const { data } = await axios.delete("/api/user/remove-profile-pic");
      if (data.success) {
        setAuthUser((prev) => ({ ...prev, profilePic: data.profilePic }));
        toast.success("Profile picture removed successfully");
      }
    } catch (error) {
      console.error("Error removing profile picture:", error);
      toast.error(error.message || "Failed to remove profile picture");
    }
  };

  const updateBio = async (bio) => {
    try {
      const { data } = await axios.patch("/api/user/bio", { bio });
      if (data.success) {
        setAuthUser((prev) => ({ ...(prev || {}), bio: data.bio }));
        toast.success("Bio updated");
      }
    } catch (error) {
      console.error("Error updating bio:", error);
      toast.error(error?.response?.data?.message || "Failed to update bio");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        axios,
        authUser,
        authLoading,
        authChecked,
        onlineUsers,
        socket,
        loginOrRegister,
        logout,
        updateUserProfile,
        updateBio,
        removeProfilePic,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
