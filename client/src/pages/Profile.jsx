import { useContext, useRef, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import ImageSliderModal from "../components/ImageSliderModal";
import { MdEdit } from "react-icons/md";
import ShowMoreVertical from "../components/ShowMoreVertical";
import { FiX } from "react-icons/fi";
import { isUserOnline } from "../utils/userUtils";
import { BsPersonFillSlash } from "react-icons/bs";
import { confirmBan } from "../utils/confirm";
import confirm from "../utils/confirm";
import { banUser, unbanUser } from "../api/admin";
import toast from "react-hot-toast";

const Profile = ({ otherUser = null, onClose }) => {
  const isViewingOtherUserProfile = !!otherUser;

  const {
    authUser,
    updateUserProfile,
    removeProfilePic,
    updateBio,
    onlineUsers,
  } = useContext(AuthContext);

  // if user if viewing his own or other person's profile
  const user = isViewingOtherUserProfile ? otherUser : authUser;
  const isOtherUserOnline = isViewingOtherUserProfile
    ? isUserOnline(user._id, onlineUsers)
    : null;

  // --- slider state for avatar ---
  const [imageModal, setImageModal] = useState({
    open: false,
    images: [],
    index: 0,
  });
  const openImages = (images, index = 0) =>
    setImageModal({ open: true, images, index });
  const closeImages = () => setImageModal((s) => ({ ...s, open: false }));

  const fileInputRef = useRef(null);

  const avatarUrl = user?.profilePic?.url;

  const onPickClick = () => fileInputRef.current?.click();
  const onFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("profilePic", file); // <-- must match multer field name
    try {
      await updateUserProfile(fd);
    } finally {
      e.target.value = "";
    }
  };
  const onRemoveClick = async () => {
    try {
      await removeProfilePic();
    } catch (err) {
      console.log(err);
    }
  };

  // banning a user by admins
  const onBanClick = async (userId) => {
    const { isConfirmed, reason } = await confirmBan();
    if (isConfirmed) {
      await banUser({ userId, reason });
      toast.success("User banned successfully");
      onClose();
    }
  };
  const onUnbanClick = async (userId) => {
    const isConfirmed = await confirm({
      title: "Unban this User",
      text: "",
      confirmText: "Confirm",
    });
    if (isConfirmed) {
      await unbanUser(userId);
      toast.success("User unbanned successfully");
      onClose();
    }
  };

  const [bioDraft, setBioDraft] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);
  const [isEdittingBio, setIsEdittingBio] = useState(false);

  const saveBio = async () => {
    setSaving(true);
    await updateBio(bioDraft);
    setSaving(false);
    setIsEdittingBio(false);
  };

  return (
    <div
      className={`${
        isViewingOtherUserProfile
          ? "fixed inset-0 flex flex-col justify-center bg-[#333131db] z-50 px-5"
          : "max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:mt-20"
      }`}
      onClick={isViewingOtherUserProfile ? onClose : undefined}
    >
      {/* Profile Section */}
      <div
        className="relative bg-white flex flex-col items-center lg:items-start text-center lg:text-left p-6 rounded-xl shadow-lg lg:ml-5"
        onClick={(e) => e.stopPropagation()}
      >
        {isViewingOtherUserProfile && (
          <FiX
            className="absolute top-4 right-3 w-7 h-7 hover:text-red-400"
            onClick={onClose}
          />
        )}
        {/* Admin moderation bar */}
        {isViewingOtherUserProfile && authUser?.role === "admin" && (
          <div
            className="absolute top-3 left-3 z-20"
            onClick={(e) => e.stopPropagation()} // don't bubble to overlay
          >
            {!otherUser?.isBanned ? (
              <button
                onClick={() => onBanClick(user._id)}
                className="inline-flex items-center gap-2 rounded-full border border-red-300 bg-red-50 text-red-700 px-3 py-1 text-xs font-medium hover:bg-red-100 active:scale-[0.98] transition"
                aria-label="Ban user"
              >
                <BsPersonFillSlash className="w-4 h-4" />
                <span className="hidden sm:inline">Ban</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 max-w-[92vw] sm:max-w-none rounded-full border border-red-300 bg-red-50 px-2.5 py-1">
                <span className="inline-flex items-center gap-1 text-red-700 text-xs font-semibold">
                  <BsPersonFillSlash className="w-4 h-4" />
                  Banned
                </span>

                {/* reason + admin (truncated on small screens) */}
                <span
                  className="min-w-0 max-w-[52vw] sm:max-w-[260px] text-[11px] text-red-700/90 truncate"
                  title={`Reason: ${otherUser?.banInfo?.reason || "-"} | by: ${otherUser?.banInfo?.by?.name || "-"}`}
                >
                  Reason: {otherUser?.banInfo?.reason || "-"} · by{" "}
                  {otherUser?.banInfo?.by?.name || "-"}
                </span>

                {/* Unban button */}
                <button
                  onClick={() => onUnbanClick(user._id)}
                  className="ml-1 rounded-full bg-white text-red-700 border border-red-300 px-2 py-0.5 text-xs hover:bg-red-100"
                >
                  Unban
                </button>
              </div>
            )}
          </div>
        )}

        <div className="relative p-1">
          {!isViewingOtherUserProfile && (
            <div className="flex gap-14 pr-3">
              <p className="text-transparent">wha</p>
              <ShowMoreVertical
                isOwner={true}
                right={"left-29"}
                top={"top-5"}
                action1="Upload"
                action2="Remove"
                handler1={onPickClick}
                handler2={onRemoveClick}
                icon1={"upload"}
              />
            </div>
          )}

          {/* Profile image */}
          <div className="relative">
            <img
              src={avatarUrl}
              alt="Profile"
              className="w-28 h-28 md:w-32 md:h-32 rounded-full object-cover border-4 border-white shadow cursor-zoom-in"
              draggable={false}
              onClick={() => {
                // only open if there’s an actual image URL
                if (user?.profilePic?.url) {
                  openImages([{ url: user.profilePic.url }], 0);
                }
              }}
            />
            {isOtherUserOnline && (
              <div
                className="absolute bottom-2.5 left-22 bg-green-600 opacity-95 text-white text-xs 
              font-semibold px-3 py-3 mr-4 rounded-full"
              ></div>
            )}
          </div>

          {/* Profile image input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onFileChange}
          />
        </div>

        <h2 className="mt-1 text-2xl font-bold">{user?.name}</h2>
        <p className="text-sm text-gray-500">{user?.email}</p>

        {/* bio display/input */}
        {!isEdittingBio ? (
          <div className="flex justify-between items-end mx-3 mt-5 border-b w-full pb-1 max-w-md">
            <p className="text-left">{user?.bio}</p>
            {!isViewingOtherUserProfile && (
              <button onClick={() => setIsEdittingBio(true)}>
                <MdEdit className="w-6 h-6" />
              </button>
            )}
          </div>
        ) : (
          <div className="mt-5 w-full max-w-md">
            <textarea
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder="Tell us more about your self"
              className="w-full border-b rounded-md p-2 text-sm"
              rows={5}
              maxLength={280}
            />
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-gray-500">
                {bioDraft.length}/280
              </span>
              <div className="flex gap-3">
                <button
                  className="text-red-500 hover:underline"
                  onClick={() => setIsEdittingBio(false)}
                >
                  Cancel
                </button>
                <button
                  onClick={saveBio}
                  disabled={saving}
                  className="px-3 py-1.5 rounded-full bg-blue-500 text-white text-sm disabled:opacity-60"
                >
                  {saving ? "Saving…" : "Save bio"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Reusing existing slider modal */}
      <ImageSliderModal
        isOpen={imageModal.open}
        images={imageModal.images}
        startIndex={imageModal.index}
        onClose={closeImages}
      />
    </div>
  );
};

export default Profile;
