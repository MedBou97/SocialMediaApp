export default function MessageInfoModal({ message, onClose }) {
  if (!message) return null;
  const sentAt =
    message.createdAt && new Date(message.createdAt).toLocaleString();
  const editedAt =
    message.updatedAt && message.updatedAt !== message.createdAt
      ? new Date(message.updatedAt).toLocaleString()
      : null;
  const seen = !!message.seen;
  const seenAt =
    message.updatedAt && seen
      ? new Date(message.updatedAt).toLocaleString()
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white w-[90%] max-w-sm rounded-xl shadow-lg p-4">
        <h3 className="font-semibold text-lg mb-2">Message info</h3>
        <div className="space-y-1 text-sm">
          <div className="flex justify-between">
            <span>Sent</span>
            <span>{sentAt || "-"}</span>
          </div>
          <div className="flex justify-between">
            <span>Edited</span>
            <span>{editedAt || "No"}</span>
          </div>
          <div className="flex justify-between">
            <span>Seen</span>
            <span>{seen ? "Yes" : "No"}</span>
          </div>
          <div className="flex justify-between">
            <span>Seen at</span>
            <span>{seenAt || "-"}</span>
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
