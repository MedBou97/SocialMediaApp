# Real‑Time Social App (MERN + Socket.IO)

A mobile‑first social app featuring a live news feed, real‑time chat, notifications, and user profiles. Built with **MongoDB, Express, React, Node.js**, **Socket.IO** for realtime events, **React Query** for data fetching/caching, and **Tailwind CSS** for UI.

> This README is a template for your repository. Adjust endpoint names, env keys, and screenshots to match your codebase.

---

## ✨ Features

- **Auth & Profiles:** Email login/register, profile photo, editable bio.
- **News Feed:** Create posts (text, images, single video), like, and comment.
- **Comments Modal:** Thread-style comment UI with “show more replies” and quick reply.
- **Real‑Time Chat:** 1:1 conversations with delivery/read receipts and typing state.
- **Live Notifications:** Likes, comments, and other events appear instantly.
- **Optimistic UX:** React Query mutations with optimistic updates and cache syncing.
- **Mobile‑First UI:** Clean, responsive design using Tailwind CSS.
- **Scalable Rooms:** Socket rooms for app, post, and conversation scopes.

---

## 🏗️ Tech Stack

- **Frontend:** React, React Router, React Query, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB (+ Mongoose)
- **Realtime:** Socket.IO (server + client)
- **Auth:** JWT (access token) + HTTP‑only cookies (recommended)
- **Tooling:** Vite/CRA, ESLint, Prettier

---

## 🔌 High‑Level Architecture

```
client (React, React Query, Tailwind)
  ├─ REST: /api/* (auth, users, posts, conversations, messages)
  └─ Socket.IO client
       ├─ app:* (global updates)
       ├─ post:* (join a post room while viewing)
       └─ conversation:* (join only when inside a chat)

server (Express, Socket.IO, MongoDB)
  ├─ REST controllers (auth, users, posts, comments, conversations, messages)
  ├─ Socket gateways & room management
  └─ JWT middleware, input validation, rate limiting
```

---

## 🧪 Key Socket Events (examples)

- `app:subscribe` / `app:unsubscribe` – join/leave global updates
- `post:subscribe` / `post:unsubscribe` – join/leave a post room
- `conversation:subscribe` / `conversation:unsubscribe` – join a DM room
- `chat:typing` – broadcast typing indicator inside a conversation
- `message:markSeenOnSenderSocket` – notify sender that messages were seen
- Custom events such as: `notification:new`, `message:new`, `post:updated`

> Names are illustrative—adjust to match your server implementation.

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

### 1) Clone & Install

```bash
git clone <your-repo-url>
cd <repo>
# install server
cd server && npm i
# install client
cd ../client && npm i
```

### 2) Environment Variables

**server/.env**

```
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>/<db>
JWT_SECRET=supersecret
CORS_ORIGIN=http://localhost:5173
```

**client/.env**

```
VITE_API_URL=http://localhost:5000
```

> If you use cookies for auth, also configure `cookie` options and CORS properly.

### 3) Run Dev

```bash
# Terminal A
cd backend
npm run server

# Terminal B
cd frontend
npm run dev
```

> Optionally add a root-level script using `concurrently` to start both.

---

## 📦 Typical API Surface (illustrative)

- **Auth** – `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Users** – `GET /api/users/:id`, `PATCH /api/users/me`
- **Posts** – `GET /api/posts`, `POST /api/posts`, `PATCH /api/posts/:id`, `DELETE /api/posts/:id`, `POST /api/posts/:id/like`
- **Comments** – `GET /api/posts/:id/comments`, `POST /api/posts/:id/comments`
- **Chat** – `GET /api/conversations`, `GET /api/messages?conversationId=...`, `POST /api/messages`

> Keep responses lean and cache‑friendly to maximize React Query performance.

---

## 🗂️ Project Structure (example)

```
repo/
  frontend/
    src/
      api/               # Axios clients, query keys
      assets/            # some demo data
      components/        # UI and shared components
      context/           # AuthContext, etc.
      hooks/             # React Query hooks & socket hooks
      pages/             # Home, Chat, Profile, Auth
      utils/             # confirm popup, date
      app.jsx
  backend/
    src/
      config/            # Cloudinary, MongoDB
      controllers/       # Route handlers
      middleware/        # Auth, validation
      models/            # Mongoose schemas
      routes/            # Express routers
      utils/             # helpers
  README.md
```

---

## 📸 Screenshots

![Home](assets/home-page.png)
![New Post Modal](assets/new-post-modal.png)
![Post with Comments](assets/post-with-comments.png)
![Chat List](assets/chat-list.png)
![Conversation Window](assets/conversation-window.png)
![Notifications](assets/notifications.png)
![Profile](assets/profile-page.png)
![Viewing Other User Profile](assets/viewing-other-user-profile.png)
![Login/Register](assets/login-register.png)

---

## 🧹 Production Notes

- Use **indexes** for message/post queries and sort by `createdAt` to keep scroll snappy.
- Emit socket events only to relevant rooms to reduce fan‑out.
- Prefer **cursor‑based pagination** for large feeds/chats.
- Validate & sanitize uploads if you allow images/video.
- Add **rate limits** and **helmet** for security best practices.

---
