// components/chat/MessageInput.jsx
import { forwardRef, useEffect, useRef, useState, useContext } from "react";
import { AuthContext } from "../../context/AuthContext";

const TYPING_STOP_DELAY = 1500; // ms after last keystroke

const MessageInput = forwardRef(function MessageInput(
  {
    conversationId, // <-- NEW: which convo are we typing in?
    mode = "compose", // "compose" | "edit"
    value,
    onChange,
    onSubmit, // (text) => void
    onCancel, // () => void
    disabled,
    otherMemberId,
  },
  forwardedRef
) {
  const internalRef = useRef(null);
  const ref = forwardedRef || internalRef;

  const { socket, authUser } = useContext(AuthContext);

  const [text, setText] = useState("");
  const [isTypingOut, setIsTypingOut] = useState(false); // whether we've announced "typing:true"
  const stopTimerRef = useRef(null);

  // preload/focus in edit mode
  useEffect(() => {
    if (mode === "edit") {
      setTimeout(() => {
        if (ref.current) {
          ref.current.focus();
          const v = value ?? "";
          ref.current.setSelectionRange?.(v.length, v.length);
        }
      }, 0);
    }
  }, [mode, value, ref]);

  const currentValue = mode === "edit" ? (value ?? "") : text;

  const emitTyping = (typing) => {
    if (!socket || !conversationId) return;
    socket.emit("chat:typing", {
      conversationId,
      typing,
      otherMemberId,
      userId: authUser?.id, // helps the receiver ignore self
    });
  };

  const startTyping = () => {
    if (!isTypingOut) {
      setIsTypingOut(true);
      emitTyping(true);
    }
    // reset the stop debounce
    clearTimeout(stopTimerRef.current);
    stopTimerRef.current = setTimeout(() => stopTyping(), TYPING_STOP_DELAY);
  };

  const stopTyping = () => {
    if (isTypingOut) {
      setIsTypingOut(false);
      emitTyping(false);
    }
    clearTimeout(stopTimerRef.current);
  };

  const handleChange = (e) => {
    if (mode === "edit") onChange?.(e.target.value);
    else setText(e.target.value);
    startTyping();
  };

  const submit = () => {
    const v = currentValue.trim();
    if (!v) return;
    onSubmit?.(v);
    stopTyping(); // we just sent the message
    if (mode === "compose") setText("");
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    } else if (e.key === "Escape" && mode === "edit") {
      e.preventDefault();
      stopTyping();
      onCancel?.();
    }
  };

  useEffect(() => {
    // stop typing on blur/unmount
    const el = ref.current;
    const onBlur = () => stopTyping();
    el?.addEventListener?.("blur", onBlur);
    return () => {
      el?.removeEventListener?.("blur", onBlur);
      stopTyping();
    };
  }, [ref, isTypingOut]);

  return (
    <div className="flex items-end gap-2">
      <textarea
        ref={ref}
        className="w-full resize-none bg-gray-100 rounded-full px-3 py-2 outline-none ring
         ring-gray-400 focus:ring-2 focus:ring-blue-400"
        rows={1}
        placeholder={mode === "edit" ? "Edit message" : "Type a message"}
        value={currentValue}
        onChange={handleChange}
        onKeyDown={onKeyDown}
        disabled={disabled}
      />
      <button
        onClick={submit}
        disabled={disabled || !currentValue.trim()}
        className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full
         disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {mode === "edit" ? "Save" : "Send"}
      </button>
    </div>
  );
});

export default MessageInput;
