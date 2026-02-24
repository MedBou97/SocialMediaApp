// components/chat/MessageBubble.jsx
import { useState, useMemo, useEffect, useRef } from "react";
import { BsCheck, BsCheckAll } from "react-icons/bs";
import { FiEdit2, FiTrash2, FiInfo } from "react-icons/fi";
import useLongPress from "../../hooks/useLongPress";
import MessageInfoModal from "./MessageInfoModal";
import confirm from "../../utils/confirm";

export default function MessageBubble({
  message,
  isMine,
  onEditRequest, // ⬅ new: (message) => void
  onDelete, // existing
}) {
  const [showActions, setShowActions] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  // const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleDelete() {
    if (
      !(await confirm({
        title: "Delete Message!",
        text: "",
        confirmText: "Confirm",
      }))
    )
      return;
    setShowActions(false);
    onDelete?.(message._id);
  }

  const isDeleted = message.isDeleted;
  const canEdit = isMine && !isDeleted;
  const canDelete = isMine;

  const time = useMemo(
    () =>
      message.createdAt &&
      new Date(message.createdAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    [message.createdAt]
  );

  const lp = useLongPress(() => setShowActions(true), { delay: 350 });

  const handleDoubleClick = () => {
    if (canEdit) onEditRequest?.(message);
    else setShowInfo(true);
  };

  const actionsRef = useRef(null);
  const bubbleRef = useRef(null);

  useEffect(() => {
    if (!showActions) return;

    const onOutside = (e) => {
      // close if click is outside the actions pill
      if (actionsRef.current && !actionsRef.current.contains(e.target)) {
        setShowActions(false);
        // setConfirmDelete(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setShowActions(false);
        // setConfirmDelete(false);
      }
    };

    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [showActions]);

  return (
    <div
      className={`flex ${isMine ? "justify-end" : "justify-start"} w-full items-start gap-1`}
    >
      <div
        {...lp}
        onDoubleClick={handleDoubleClick}
        className={`max-w-[78%] rounded-xl px-0.5 pt-1 pb-0.5 shadow-sm select-text
      ${isMine ? "bg-blue-600 text-white rounded-br-md order-2" : "bg-white text-gray-900 rounded-bl-md order-1"}
      ${showActions ? (isMine ? "ring-2 ring-blue-300" : "ring-2 ring-gray-300") : ""}`}
      >
        <p
          className={`whitespace-pre-wrap break-words ${isDeleted ? "italic opacity-70" : ""} px-2`}
        >
          {message.content}
        </p>

        <div
          className={`text-[10px] mt-1 flex gap-1 ${
            isMine ? "text-blue-100 flex-row-reverse" : "text-gray-500"
          }`}
        >
          <div className="flex gap-0.5">
            {isMine &&
              !isDeleted &&
              (message.seen ? (
                <BsCheckAll className="w-4 h-4 text-blue-100" title="Seen" />
              ) : (
                <BsCheck className="w-4 h-4 text-blue-100/70" title="Sent" />
              ))}
            {!isDeleted && (
              <div className={`${isMine ? "pr-1" : "pl-1"}`}>{time}</div>
            )}
          </div>
          {message.isEdited && !isDeleted && (
            <span
              className={`text-[10px] ${isMine ? "text-blue-100/80 pr-1" : "text-gray-500/80 pl-1"}`}
            >
              (edited)
            </span>
          )}
        </div>
      </div>

      {showActions && !isDeleted && (
        <div
          ref={actionsRef}
          className={`${isMine ? "order-1 text-right pr-1" : "order-2 text-left pl-1"} mt-1 shrink-0`}
        >
          <div className="inline-flex items-center gap-0.5 bg-black/5 rounded-full px-1 py-1">
            {canEdit && (
              <button
                onClick={() => {
                  setShowActions(false);
                  onEditRequest?.(message);
                }}
                className="text-xs flex items-center gap-1 px-1 py-1 rounded-full hover:bg-black/10"
              >
                <FiEdit2 className="w-4 h-4" /> Edit
              </button>
            )}
            {canDelete && (
              <button
                onClick={handleDelete}
                className="text-xs flex items-center gap-1 px-1 py-1 rounded-full hover:bg-black/10"
              >
                <FiTrash2 className="w-4 h-4" /> Delete
              </button>
            )}
            <button
              onClick={() => {
                setShowInfo(true);
                setShowActions(false);
              }}
              className="text-xs flex items-center gap-1 px-1 py-1 rounded-full hover:bg-black/10"
            >
              <FiInfo className="w-4 h-4" /> Info
            </button>
          </div>
        </div>
      )}

      {showInfo && (
        <MessageInfoModal
          message={message}
          onClose={() => setShowInfo(false)}
        />
      )}
    </div>
  );
}
