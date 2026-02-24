import {
  useQuery,
  useMutation,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
import * as api from "../../api/post.js";
import toast from "react-hot-toast";

// Pass postId when you need the single-post query (modal/detail). Omit it on the list page.
export function usePostQuery(postId) {
  const qc = useQueryClient();

  // FEED (cursor pagination)
  const postsInfinite = useInfiniteQuery({
    queryKey: ["posts", "infinite"],
    queryFn: ({ pageParam }) =>
      api.fetchPosts({ cursor: pageParam, limit: 20 }),
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    staleTime: 90_000,
  });

  // SINGLE POST (instant from feed if present)
  const postQuery = useQuery({
    queryKey: ["post", postId],
    queryFn: () => api.getPost(postId),
    enabled: !!postId,
    initialData: () => {
      const data = qc.getQueryData(["posts", "infinite"]);
      if (!data) return undefined;
      // scan pages to find the post
      for (const page of data.pages ?? []) {
        const hit = page.items?.find((p) => p._id === postId);
        if (hit) return hit;
      }
      return undefined;
    },
  });

  // Create post
  const createPost = useMutation({
    mutationFn: (formData) => api.createPost(formData),
    onSuccess: (newPost) => {
      // Prepend to first page if present
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old) return old;
        const [first, ...rest] = old.pages;
        const updatedFirst = first
          ? { ...first, items: [newPost, ...(first.items ?? [])] }
          : {
              items: [newPost],
              nextCursor: first?.nextCursor ?? null,
              hasMore: true,
            };
        return { ...old, pages: [updatedFirst, ...rest] };
      });
      toast.success("Post created");
    },
    onError: (err) =>
      toast.error((err?.message || "Error") + " — Failed to create post"),
    onSettled: () => {
      // Optional: keep server truth in sync
      qc.invalidateQueries({ queryKey: ["posts", "infinite"] });
    },
  });

  // Update post
  const updatePost = useMutation({
    mutationFn: ({ postId, formData }) => api.updatePost({ postId, formData }),
    onSuccess: (updatedPost) => {
      // update across all pages
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old) return old;
        const pages = old.pages.map((pg) => ({
          ...pg,
          items: pg.items?.map((p) =>
            p._id === updatedPost._id ? updatedPost : p
          ),
        }));
        return { ...old, pages };
      });
      // update single
      qc.setQueryData(["post", updatedPost._id], updatedPost);
      toast.success("Post updated");
    },
    onError: (err) =>
      toast.error((err?.message || "Error") + " — Failed to update post"),
    onSettled: (_data, _err, vars) => {
      qc.invalidateQueries({ queryKey: ["posts", "infinite"] });
      if (vars?.postId)
        qc.invalidateQueries({ queryKey: ["post", vars.postId] });
    },
  });

  // Delete post (optimistic across infinite pages)
  const deletePost = useMutation({
    mutationFn: (postId) => api.deletePost(postId),
    onMutate: async (postId) => {
      await qc.cancelQueries({ queryKey: ["posts", "infinite"] });
      const previous = qc.getQueryData(["posts", "infinite"]);
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old) return old;
        const pages = old.pages.map((pg) => ({
          ...pg,
          items: pg.items?.filter((p) => p._id !== postId),
        }));
        return { ...old, pages };
      });
      qc.removeQueries({ queryKey: ["post", postId], exact: true });
      return { previous };
    },
    onSuccess: () => toast.success("Post deleted"),
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(["posts", "infinite"], ctx.previous);
      toast.error((err?.message || "Error") + " — Failed to delete post");
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["posts", "infinite"] });
    },
  });

  // Toggle like
  const likePost = useMutation({
    mutationFn: (postId) => api.toggleLike(postId),
    onSuccess: ({ postId, likesCount, userLiked }) => {
      qc.setQueryData(["posts", "infinite"], (old) => {
        if (!old) return old;
        const pages = old.pages.map((pg) => ({
          ...pg,
          items: pg.items?.map((p) =>
            p._id === postId ? { ...p, likesCount, userLiked } : p
          ),
        }));
        return { ...old, pages };
      });
      qc.setQueryData(["post", postId], (old) =>
        old ? { ...old, likesCount, userLiked } : old
      );
    },
    onError: (err) =>
      toast.error((err?.message || "Error") + " — Failed to (un)like post"),
  });

  return {
    // SINGLE POST
    postQuery,

    // FEED POSTS
    postsInfinite,

    // pagination functions for loading more --- posts
    fetchNextPage: postsInfinite.fetchNextPage,
    hasNextPage: postsInfinite.hasNextPage,
    isFetchingNextPage: postsInfinite.isFetchingNextPage,

    // MUTATIONS
    createPost,
    updatePost,
    deletePost,
    likePost,
  };
}
