// hooks/usePeerTyping.js
import { useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "../context/AuthContext";

const GHOST_TIMEOUT = 2000; // safety timeout in case "stop" is missed

export default function usePeerTyping(conversationId) {
  const { socket, authUser } = useContext(AuthContext);
  const [isPeerTyping, setIsPeerTyping] = useState(false);
  const ghostTimerRef = useRef(null);

  useEffect(() => {
    if (!socket || !conversationId) return;

    const onTyping = ({ conversationId: cid, userId, typing }) => {
      if (cid !== conversationId) return;
      if (userId === authUser?.id) return; // ignore myself

      if (typing) {
        setIsPeerTyping(true);
        clearTimeout(ghostTimerRef.current);
        ghostTimerRef.current = setTimeout(
          () => setIsPeerTyping(false),
          GHOST_TIMEOUT
        );
      } else {
        setIsPeerTyping(false);
        clearTimeout(ghostTimerRef.current);
      }
    };

    socket.on("chat:typing", onTyping);
    return () => {
      socket.off("chat:typing", onTyping);
      clearTimeout(ghostTimerRef.current);
    };
  }, [socket, authUser?.id, conversationId]);

  return isPeerTyping;
}
