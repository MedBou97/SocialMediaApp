import { useState, useContext, useEffect } from "react";
import { FiX } from "react-icons/fi";
import { AuthContext } from "../../context/AuthContext";
import { usePostQuery } from "../../hooks/ReactQueryHooks/usePostQuery";

const NewPostModal = ({
  isOpen,
  onClose,
  mode = "create",
  initialPost = null,
}) => {
  // const { createPost } = usePosts();
  const { createPost, updatePost } = usePostQuery();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [images, setImages] = useState([]); // File[]
  const [video, setVideo] = useState(null); // File | null
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // auth user
  const { authUser } = useContext(AuthContext);
  // Prefill on open in edit mode
  useEffect(() => {
    if (mode === "edit" && initialPost) {
      setTitle(initialPost.title || "");
      setContent(initialPost.content || "");
      // We don't automatically convert existing server media into File objects.
      // If your API supports "no new media = keep old", just leave images/video empty.
      setImages([]);
      setVideo(null);
    }
  }, [mode, initialPost]);

  const resetForm = () => {
    setTitle("");
    setContent("");
    setImages([]);
    setVideo(null);
    setError("");
  };

  const onPickImages = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    // If choosing images, clear video
    setVideo(null);

    const next = [...images, ...files].slice(0, 4); // max 4
    setImages(next);
  };

  const onPickVideo = (e) => {
    const file = (e.target.files || [])[0];
    if (!file) return;

    // If choosing video, clear images
    setImages([]);
    setVideo(file);
  };

  const removeImageAt = (idx) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const removeVideo = () => setVideo(null);

  const canSubmit = content.trim().length > 0 && !submitting;

  const handleSubmit = async () => {
    setError("");
    if (!content.trim()) {
      setError("Content is required.");
      return;
    }

    try {
      setSubmitting(true);
      const fd = new FormData();
      if (title.trim()) fd.append("title", title.trim());
      fd.append("content", content.trim());
      if (images.length) {
        images.forEach((file) => fd.append("images", file));
      }
      if (video) {
        fd.append("video", video);
      }

      if (mode === "edit" && initialPost?._id) {
        // UPDATE
        //await updatePost.mutateAsync({ postId: initialPost._id, fd });
        await updatePost.mutateAsync({ postId: initialPost._id, formData: fd });
      } else {
        // CREATE
        await createPost.mutateAsync(fd);
      }

      //await createPost.mutateAsync(fd);
      resetForm();
      onClose();
    } catch (e) {
      // createPost already toasts; keep local message minimal
      setError(
        e?.message || `Failed to ${mode === "edit" ? "update" : "create"} post.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-[#333131db] flex justify-center items-center z-50 p-4"
      onClick={() => {
        resetForm();
        onClose();
      }}
    >
      <div
        className="relative bg-white rounded-xl p-6 w-full max-w-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={() => {
            resetForm();
            onClose();
          }}
          className="absolute top-3 right-3 text-gray-500 hover:text-red-400"
          aria-label="Close"
        >
          <FiX className="w-6 h-6" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <img
            src={authUser?.profilePic?.url}
            alt="Profile"
            className="w-10 h-10 rounded-full object-cover"
          />
          <p className="text-2xl">
            {authUser?.name} {mode === "edit" ? "— Edit Post" : ""}
          </p>
        </div>

        {/* Inputs */}
        <input
          type="text"
          placeholder="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full text-2xl font-bold text-gray-800 mb-1 outline-none border-none placeholder-gray-400"
        />
        <hr className="text-gray-400 mb-4" />

        <textarea
          placeholder="Write something..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full h-40 resize-none text-gray-700 placeholder-gray-400 outline-none border-none"
        />

        {/* Error */}
        {error && <div className="mt-2 text-sm text-red-600">{error}</div>}

        {/* Media pickers */}
        <div className="mt-4 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <label
              className={`cursor-pointer text-sm font-medium text-blue-600 ${!!video ? "text-gray-400" : ""} hover:underline`}
            >
              Add images (max 4)
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={onPickImages}
                disabled={!!video}
              />
            </label>

            <label
              className={`cursor-pointer text-sm font-medium text-blue-600 ${images.length > 0 ? "text-gray-400" : ""} hover:underline`}
            >
              Add video (1)
              <input
                type="file"
                accept="video/*"
                className="hidden"
                onChange={onPickVideo}
                disabled={images.length > 0}
              />
            </label>

            {(images.length > 0 || video) && (
              <span className="text-xs text-gray-500">
                {images.length > 0
                  ? `${images.length}/4 images selected`
                  : "1 video selected"}
              </span>
            )}
          </div>

          {/* Previews */}

          {/* inform the user about old media if exists */}
          {mode === "edit" && images?.length === 0 && (
            <div className="text-gray-500 text-sm italic">
              Uploading new media will replace the old one if existed
            </div>
          )}
          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((file, idx) => (
                <div key={idx} className="relative">
                  <img
                    src={URL.createObjectURL(file)}
                    alt={`preview-${idx}`}
                    className="w-full h-28 object-cover rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => removeImageAt(idx)}
                    className="absolute top-1 right-1 bg-gray-200 text-2xl rounded-full px-2 py-0.5 font-extrabold cursor-pointer"
                  >
                    <FiX className="w-4 h-4 text-red-500 text-2xl" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {video && (
            <div className="relative">
              <video
                src={URL.createObjectURL(video)}
                className="w-full max-h-64 rounded-md"
                controls
              />
              <button
                type="button"
                onClick={removeVideo}
                className="absolute top-1 right-1 bg-white/80 rounded-full px-2 py-0.5 text-xs"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {/* Bottom bar */}
        <div className="flex justify-between items-center mt-5">
          <div className="flex justify-end w-full gap-3 items-center">
            <button
              className="text-red-500 hover:underline"
              onClick={() => {
                resetForm();
                onClose();
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!canSubmit}
              className={`px-4 py-1 rounded-full font-semibold ${canSubmit ? "bg-blue-500 text-white hover:opacity-90" : "bg-gray-300 text-gray-700 cursor-not-allowed"}`}
            >
              {mode === "edit" ? "Save" : "Post"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewPostModal;
