import defaultAvatar from "./src/assets/defaultAvatar.png";
import gucciGuilty from "./src/assets/gucciGuilty.webp";

export const dummyPosts = [
  {
    _id: "1",
    user: { name: "John Doe", profilePic: { url: defaultAvatar } },
    title: "title1",
    content:
      "Lorem ipsum dolor sit amet consectetur adipisicing elit. Praesentium, ex eligendi facilis ratione quas fugit optio a laboriosam dolorum sed porro fugiat reiciendis laudantium pariatur, molestias enim, possimus quia! Fuga!",
    createdAt: new Date().toISOString(),
    likesCount: 5,
    comments: [],
    media: [{ url: gucciGuilty }],
  },
  {
    _id: "2",
    user: { name: "Jane Smith", profilePic: { url: defaultAvatar } },
    title: "title2",
    content:
      "Lorem ipsum dolor sit amet consectetur adipisicing elit. Praesentium, ex eligendi facilis ratione quas fugit optio a laboriosam dolorum sed porro fugiat reiciendis laudantium pariatur, molestias enim, possimus quia! Fuga!",
    createdAt: new Date().toISOString(),
    likesCount: 3,
    comments: [],
    media: [{ url: gucciGuilty }],
  },
  {
    _id: "3",
    user: { name: "Alice Johnson", profilePic: { url: defaultAvatar } },
    title: "title3",
    content:
      "Lorem ipsum dolor sit amet consectetur adipisicing elit. Praesentium, ex eligendi facilis ratione quas fugit optio a laboriosam dolorum sed porro fugiat reiciendis laudantium pariatur, molestias enim, possimus quia! Fuga!",
    createdAt: new Date().toISOString(),
    likesCount: 10,
    comments: [],
    media: [{ url: gucciGuilty }],
  },
];

// Reuse your post IDs: "1", "2", "3"
export const dummyUsers = {
  u1: { _id: "u1", name: "John Doe", profilePic: { url: defaultAvatar } },
  u2: { _id: "u2", name: "Jane Smith", profilePic: { url: defaultAvatar } },
  u3: { _id: "u3", name: "Alice Johnson", profilePic: { url: defaultAvatar } },
  u4: { _id: "u4", name: "Bob Lee", profilePic: { url: defaultAvatar } },
};

// ---- DB shape (matches Comment model) ----
export const dummyComments = [
  // Post 1
  {
    _id: "c1",
    post: "1",
    user: "u2",
    content: "Nice pick! Gucci Guilty never disappoints.",
    likes: ["u3", "u1", "u3", "u1", "u3", "u1", "u3", "u1", "u1"],
    replies: [
      {
        _id: "c11",
        post: "2",
        user: {
          _id: "u1",
          name: "John Doe",
          profilePic: { url: defaultAvatar },
        },
        content: "this is a reply",
        likes: [],
        replies: [],
        parentComment: null,
        createdAt: "2025-08-10T11:20:00.000Z",
        updatedAt: "2025-08-10T11:20:00.000Z",
      },
      {
        _id: "c11",
        post: "2",
        user: {
          _id: "u1",
          name: "John Doe",
          profilePic: { url: defaultAvatar },
        },
        content: "this is a reply",
        likes: [],
        replies: [],
        parentComment: null,
        createdAt: "2025-08-10T11:20:00.000Z",
        updatedAt: "2025-08-10T11:20:00.000Z",
      },
      {
        _id: "c11",
        post: "2",
        user: {
          _id: "u1",
          name: "John Doe",
          profilePic: { url: defaultAvatar },
        },
        content: "this is a reply",
        likes: [],
        replies: [],
        parentComment: null,
        createdAt: "2025-08-10T11:20:00.000Z",
        updatedAt: "2025-08-10T11:20:00.000Z",
      },
    ],
    parentComment: null,
    createdAt: "2025-08-10T10:01:00.000Z",
    updatedAt: "2025-08-10T10:01:00.000Z",
  },
  {
    _id: "c2",
    post: "1",
    user: "u3",
    content: "What season do you think it fits best?",
    likes: [],
    replies: [],
    parentComment: null,
    createdAt: "2025-08-10T10:05:00.000Z",
    updatedAt: "2025-08-10T10:05:00.000Z",
  },
  {
    _id: "c3",
    post: "1",
    user: "u1",
    content: "Thanks! I wear it mostly in fall evenings.",
    likes: ["u2"],
    replies: [],
    parentComment: null,
    createdAt: "2025-08-10T10:07:00.000Z",
    updatedAt: "2025-08-10T10:07:00.000Z",
  },

  // Post 2
  {
    _id: "c4",
    post: "2",
    user: "u4",
    content: "Title2 sounds intriguing—what are the notes?",
    likes: ["u2", "u3"],
    replies: [
      {
        _id: "c11",
        post: "2",
        user: "u2",
        content: "this is a reply",
        likes: [],
        replies: [],
        parentComment: null,
        createdAt: "2025-08-10T11:20:00.000Z",
        updatedAt: "2025-08-10T11:20:00.000Z",
      },
    ],
    parentComment: null,
    createdAt: "2025-08-10T11:15:00.000Z",
    updatedAt: "2025-08-10T11:15:00.000Z",
  },
  {
    _id: "c5",
    post: "2",
    user: "u2",
    content: "I get citrus in the opening and a warm dry-down.",
    likes: [],
    replies: [
      {
        _id: "c5",
        post: "2",
        user: "u2",
        content: "I get citrus in the opening and a warm dry-down.",
        likes: [],
        replies: [],
        parentComment: null,
        createdAt: "2025-08-10T11:20:00.000Z",
        updatedAt: "2025-08-10T11:20:00.000Z",
      },
      {
        _id: "c5",
        post: "2",
        user: "u2",
        content: "I get citrus in the opening and a warm dry-down.",
        likes: [],
        replies: [],
        parentComment: null,
        createdAt: "2025-08-10T11:20:00.000Z",
        updatedAt: "2025-08-10T11:20:00.000Z",
      },
    ],
    parentComment: null,
    createdAt: "2025-08-10T11:20:00.000Z",
    updatedAt: "2025-08-10T11:20:00.000Z",
  },
  {
    _id: "c6",
    post: "2",
    user: "u3",
    content: "Same here—great casual daily wear.",
    likes: ["u1"],
    replies: [],
    parentComment: null,
    createdAt: "2025-08-10T11:28:00.000Z",
    updatedAt: "2025-08-10T11:28:00.000Z",
  },

  // Post 3
  {
    _id: "c7",
    post: "3",
    user: "u1",
    content: "Absolute favorite from the line.",
    likes: ["u2", "u3", "u4"],
    replies: [],
    parentComment: null,
    createdAt: "2025-08-10T12:00:00.000Z",
    updatedAt: "2025-08-10T12:00:00.000Z",
  },
  {
    _id: "c8",
    post: "3",
    user: "u4",
    content: "Projection isn’t beast mode but it’s classy.",
    likes: [],
    replies: [],
    parentComment: null,
    createdAt: "2025-08-10T12:06:00.000Z",
    updatedAt: "2025-08-10T12:06:00.000Z",
  },
];

// ---- Populated-for-UI version (what you'd get after .populate("user")) ----
export const dummyCommentsPopulated = dummyComments.map((c) => ({
  ...c,
  user: dummyUsers[c.user],
}));

// Optional helpers for your UI
export const getCommentsForPost = (postId, populated = true) =>
  (populated ? dummyCommentsPopulated : dummyComments).filter(
    (c) => c.post === postId
  );

export const getThread = (postId) => {
  const all = getCommentsForPost(postId, true);
  const byId = Object.fromEntries(
    all.map((c) => [c._id, { ...c, children: [] }])
  );
  const roots = [];

  all.forEach((c) => {
    if (c.parentComment) {
      byId[c.parentComment]?.children.push(byId[c._id]);
    } else {
      roots.push(byId[c._id]);
    }
  });
  return roots;
};

// mock/notifications.js

// Utility: pretend ObjectId strings
const oid = (hex) => hex.padEnd(24, "0");

// ---------- Page 1 (newest) ----------
export const MOCK_NOTIFS_PAGE1 = {
  success: true,
  items: [
    {
      _id: oid("66cfaa01a1"),
      user: oid("USER_aaaa1111"),
      actor: oid("USER_bb222222"),
      type: "comment_reply",
      targetType: "Comment",
      targetId: oid("COMM_0001"),
      snapshot: {
        postTitle: "Shipping v1.3 rollout",
        commentSnippet: "Totally agree with your point about...",
        actorName: "Maya Patel",
        actorAvatar: "https://i.pravatar.cc/80?img=5",
      },
      isRead: false,
      readAt: null,
      createdAt: "2025-08-28T12:34:56.000Z",
      updatedAt: "2025-08-28T12:34:56.000Z",
      groupKey: null,
    },
    {
      _id: oid("66cfaa0199"),
      user: oid("USER_aaaa1111"),
      actor: oid("USER_cc333333"),
      type: "post_comment",
      targetType: "Post",
      targetId: oid("POST_0007"),
      snapshot: {
        postTitle: "Show us your desk setup!",
        commentSnippet: "Clean! What monitor arm is that?",
        actorName: "Diego Ramos",
        actorAvatar: "https://i.pravatar.cc/80?img=12",
      },
      isRead: false,
      readAt: null,
      createdAt: "2025-08-28T11:58:10.000Z",
      updatedAt: "2025-08-28T11:58:10.000Z",
      groupKey: null,
    },
    {
      _id: oid("66cfaa0188"),
      user: oid("USER_aaaa1111"),
      actor: oid("USER_dd444444"),
      type: "post_like",
      targetType: "Post",
      targetId: oid("POST_0008"),
      snapshot: {
        postTitle: "Dark mode typography tips",
        commentSnippet: null,
        actorName: "Ava Chen",
        actorAvatar: "https://i.pravatar.cc/80?img=32",
      },
      isRead: false,
      readAt: null,
      createdAt: "2025-08-28T10:42:01.000Z",
      updatedAt: "2025-08-28T10:42:01.000Z",
      groupKey: null,
    },
    {
      _id: oid("66cfaa0177"),
      user: oid("USER_aaaa1111"),
      actor: oid("USER_ee555555"),
      type: "comment_like",
      targetType: "Comment",
      targetId: oid("COMM_0002"),
      snapshot: {
        postTitle: "Shipping v1.3 rollout",
        commentSnippet: "We should stage the migration by region.",
        actorName: "Liam Johnson",
        actorAvatar: "https://i.pravatar.cc/80?img=20",
      },
      isRead: true,
      readAt: "2025-08-28T10:45:30.000Z",
      createdAt: "2025-08-28T09:59:20.000Z",
      updatedAt: "2025-08-28T10:45:30.000Z",
      groupKey: null,
    },
    {
      _id: oid("66cfaa0166"),
      user: oid("USER_aaaa1111"),
      actor: oid("USER_ff666666"),
      type: "post_comment",
      targetType: "Post",
      targetId: oid("POST_0009"),
      snapshot: {
        postTitle: "What’s new in Node 22",
        commentSnippet: "The built-in test runner is great!",
        actorName: "Noah Wilson",
        actorAvatar: "https://i.pravatar.cc/80?img=28",
      },
      isRead: true,
      readAt: "2025-08-28T09:50:00.000Z",
      createdAt: "2025-08-28T09:20:45.000Z",
      updatedAt: "2025-08-28T09:50:00.000Z",
      groupKey: null,
    },
  ],
  nextCursor: "2025-08-28T09:20:45.000Z", // pass as `cursor` to fetch the next page
  unread: 2, // the first 2 above are unread
};

// ---------- Page 2 (older) ----------
export const MOCK_NOTIFS_PAGE2 = {
  success: true,
  items: [
    {
      _id: oid("66cfaa0155"),
      user: oid("USER_aaaa1111"),
      actor: oid("USER_bb222222"),
      type: "comment_reply",
      targetType: "Comment",
      targetId: oid("COMM_0000"),
      snapshot: {
        postTitle: "Design tokens: naming",
        commentSnippet: "Maybe prefix semantic tokens with...",
        actorName: "Maya Patel",
        actorAvatar: "https://i.pravatar.cc/80?img=5",
      },
      isRead: true,
      readAt: "2025-08-28T08:15:10.000Z",
      createdAt: "2025-08-28T08:12:00.000Z",
      updatedAt: "2025-08-28T08:15:10.000Z",
      groupKey: null,
    },
    {
      _id: oid("66cfaa0144"),
      user: oid("USER_aaaa1111"),
      actor: oid("USER_cc333333"),
      type: "post_like",
      targetType: "Post",
      targetId: oid("POST_0003"),
      snapshot: {
        postTitle: "My homelab rack (pics)",
        commentSnippet: null,
        actorName: "Diego Ramos",
        actorAvatar: "https://i.pravatar.cc/80?img=12",
      },
      isRead: true,
      readAt: "2025-08-28T07:20:00.000Z",
      createdAt: "2025-08-28T07:00:00.000Z",
      updatedAt: "2025-08-28T07:20:00.000Z",
      groupKey: null,
    },
    {
      _id: oid("66cfaa0133"),
      user: oid("USER_aaaa1111"),
      actor: oid("USER_dd444444"),
      type: "comment_like",
      targetType: "Comment",
      targetId: oid("COMM_0003"),
      snapshot: {
        postTitle: "Show us your desk setup!",
        commentSnippet: "The cable management is 🔥",
        actorName: "Ava Chen",
        actorAvatar: "https://i.pravatar.cc/80?img=32",
      },
      isRead: true,
      readAt: "2025-08-28T06:05:00.000Z",
      createdAt: "2025-08-28T06:00:00.000Z",
      updatedAt: "2025-08-28T06:05:00.000Z",
      groupKey: null,
    },
  ],
  nextCursor: null, // no more
  unread: 2, // keep same as page 1; page 0 is the source of truth
};

// Convenience flat list if you want to render without pagination wiring:
export const MOCK_NOTIF_ITEMS = [
  ...MOCK_NOTIFS_PAGE1.items,
  ...MOCK_NOTIFS_PAGE2.items,
];

// Example "new notification" socket payload you might receive:
export const MOCK_SOCKET_NEW = {
  item: {
    _id: oid("66cfaa01aa"),
    user: oid("USER_aaaa1111"),
    actor: oid("USER_gg777777"),
    type: "post_comment",
    targetType: "Post",
    targetId: oid("POST_0010"),
    snapshot: {
      postTitle: "Tips for React Query v5",
      commentSnippet: "Don’t forget to use queryKey factories!",
      actorName: "Sophia Lee",
      actorAvatar: "https://i.pravatar.cc/80?img=47",
    },
    isRead: false,
    readAt: null,
    createdAt: "2025-08-28T12:59:30.000Z",
    updatedAt: "2025-08-28T12:59:30.000Z",
    groupKey: null,
  },
  // if you prefer, you can also include a server-calculated unread here
  // unread: 3,
};
