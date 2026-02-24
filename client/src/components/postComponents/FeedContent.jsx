import { useState, useContext } from "react";
import { FiThumbsUp, FiMessageCircle } from "react-icons/fi";
import PostModal from "./PostModal";
import NewPostModal from "./NewPostModal";
import LoadingSpinner from "../LoadingSpinner";
import ShowMoreVertical from "../ShowMoreVertical";
import { AuthContext } from "../../context/AuthContext";
import ImageSliderModal from "../ImageSliderModal";
import { usePostQuery } from "../../hooks/ReactQueryHooks/usePostQuery.js";
import { fromNowOrAbsolute } from "../../utils/date.js";
import confirm from "../../utils/confirm.js";
import Profile from "../../pages/Profile.jsx";

const FeedContent = () => {
  // get the auth user
  const { authUser } = useContext(AuthContext);
  const {
    postsInfinite,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    likePost,
    deletePost,
  } = usePostQuery();
  const [selectedPostId, setSelectedPostId] = useState(null);

  async function handleDeletePost(postId) {
    if (!(await confirm())) return;
    await deletePost.mutateAsync(postId);
  }

  // when user press on edit post
  const [editState, setEditState] = useState({ open: false, post: null });
  // open edit modal with this post
  const openEdit = (post) => setEditState({ open: true, post });
  const closeEdit = () => setEditState({ open: false, post: null });

  // viewing other user profile
  const [isProfileOpen, setProfileOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  function handleProfileClick(user) {
    // find user
    setSelectedUser(user);
    setProfileOpen(true);
  }

  // expanding the text if it is long
  const [expandedId, setExpandedId] = useState(null);
  const toggleExpand = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  // open/close image modal in a post
  const [imageModal, setImageModal] = useState({
    open: false,
    images: [],
    index: 0,
  });

  // helper to open image modal at a given index
  const openImages = (images, index = 0) =>
    setImageModal({ open: true, images, index });
  const closeImages = () => setImageModal((s) => ({ ...s, open: false }));

  // loading part
  if (postsInfinite.isLoading) return <LoadingSpinner />;
  if (!postsInfinite.isLoading && postsInfinite.data.length === 0)
    return <p className="text-center py-4">No posts yet</p>;

  const posts = postsInfinite.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <div className="flex flex-col gap-6">
      {posts.map((post) => {
        // const isExpanded = expandedIds.has(post._id);
        const isExpanded = expandedId === post._id;

        return (
          <div
            className="bg-white rounded-xl p-4 shadow hover:bg-gray-50 transition flex flex-col relative"
            key={post._id}
          >
            {/* Profile */}
            <div className="flex justify-between">
              <div className="flex items-center gap-3 mb-2">
                <div onClick={() => handleProfileClick(post.user)}>
                  <img
                    src={post.user?.profilePic?.url}
                    alt={post.user?.name}
                    loading="lazy"
                    className="w-10 h-10 rounded-full object-cover"
                  />
                </div>
                <div>
                  <p className="font-semibold">{post.user?.name}</p>
                  <p className="text-sm text-gray-500">
                    {fromNowOrAbsolute(post.createdAt)}
                  </p>
                </div>
              </div>

              <div className="z-30">
                {(authUser?.id === post.user?._id ||
                  authUser?.role === "admin") && (
                  <ShowMoreVertical
                    top={"top-9"}
                    right={"right-9"}
                    handler1={() => openEdit(post)}
                    handler2={() => handleDeletePost(post._id)}
                    isOwner={authUser?.id === post.user?._id ? true : false}
                  />
                )}
              </div>
            </div>
            {/* content */}
            <div className="flex flex-col sm:flex-row sm:justify-between gap-2">
              <div className="p-1 flex flex-col">
                <div
                  className={`${!post.media || post.media.length === 0 ? "mb-5" : ""}`}
                >
                  {post.title && (
                    <p className="font-semibold text-2xl break-words mb-1">
                      {post.title}
                    </p>
                  )}

                  <p
                    className={`text-gray-800 sm:max-w-lg break-words transition-all duration-200 ${
                      isExpanded ? "" : "line-clamp-5 sm:line-clamp-3"
                    }`}
                  >
                    {post.content}
                  </p>

                  {/* Show more/less button only if content is long */}
                  <div className="">
                    {post.content.length > 250 && (
                      <button
                        className="text-blue-500 text-sm hover:underline self-start pb-6 cursor-pointer"
                        onClick={() => toggleExpand(post._id ?? post.id)}
                        key={post._id ?? post.id}
                      >
                        {isExpanded ? "Show less" : "Show more"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Image */}
              <div className="flex items-center relative">
                {post.media && post.media.length > 0 && (
                  <>
                    {/* Phone grid (tap any to open at that index) */}
                    <div className="flex gap-3 w-full sm:hidden mb-5">
                      {post.media.slice(0, 4).map((m, i) => (
                        <img
                          key={m._id || i}
                          src={m.url}
                          alt={`Media ${i + 1}`}
                          className="w-24 h-28 object-cover rounded-md p-2"
                          draggable={false}
                          loading="lazy"
                          onClick={(e) => {
                            e.stopPropagation();
                            openImages(post.media, i);
                          }}
                        />
                      ))}
                    </div>

                    {/* Desktop single preview (click opens slider at 0) */}
                    <img
                      src={post.media[0].url}
                      alt="Post"
                      className="hidden sm:block w-auto max-h-40 object-cover rounded-md sm:w-36 sm:h-36 p-1 mb-5 sm:mb-0"
                      draggable={false}
                      onClick={(e) => {
                        e.stopPropagation();
                        openImages(post.media, 0);
                      }}
                    />
                  </>
                )}
              </div>
            </div>
            {/* Actions */}
            <div className="absolute bottom-2 left-3 sm:bottom-4 sm:left-5 flex items-center gap-4 text-gray-600 text-lg mt-auto">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  likePost.mutate(post._id);
                }}
                className="flex items-center gap-1 transition hover:text-gray-800"
              >
                <FiThumbsUp className="w-5 h-5 cursor-pointer" />
                {/* show likesCount if your context sets it; otherwise fallback to array length */}
                <span>{post.likesCount ?? post.likes?.length ?? 0}</span>
              </button>
              <div
                className="flex items-center gap-1 hover:text-gray-800 transition"
                onClick={() => setSelectedPostId(post._id)}
              >
                <FiMessageCircle className="w-5 h-5 cursor-pointer" />
                <span>{post?.commentsCount || 0}</span>
              </div>
            </div>
          </div>
        );
      })}
      {hasNextPage && (
        <div className="text-center">
          <button
            className={`border rounded-4xl ${isFetchingNextPage ? "bg-blue-300" : "bg-blue-500"} text-white px-2 pt-0.5 pb-1`}
            disabled={isFetchingNextPage}
            onClick={() => fetchNextPage()}
          >
            {isFetchingNextPage ? "Loading..." : "Load more"}
          </button>
        </div>
      )}

      {/* Modal */}
      {selectedPostId && (
        <PostModal
          postId={selectedPostId}
          onClose={() => setSelectedPostId(null)}
        />
      )}

      <ImageSliderModal
        isOpen={imageModal.open}
        images={imageModal.images}
        startIndex={imageModal.index}
        onClose={closeImages}
      />

      {editState.open && (
        <NewPostModal
          isOpen={editState.open}
          onClose={closeEdit}
          mode="edit"
          initialPost={editState.post}
        />
      )}

      {/* Other user Profile modal */}
      {isProfileOpen && (
        <Profile
          otherUser={selectedUser}
          onClose={() => setProfileOpen(false)}
        />
      )}
    </div>
  );
};

export default FeedContent;
