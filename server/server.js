import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./config/mongodb.js";
import connectCloudinary from "./config/cloudinary.js";
import userRouter from "./routes/userRoute.js";
import postRouter from "./routes/postRoute.js";
import commentRouter from "./routes/commentRoute.js";
import adminRouter from "./routes/adminRoute.js";
import notificationRouter from "./routes/notificationRoute.js";
import chatRouter from "./routes/chatRoute.js";
import queryRoot from "./routes/queryRoute.js";
import activityRoot from "./routes/activityRoute.js";
import http from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";

// app config
const app = express();
const server = http.createServer(app);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

export const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ["GET", "POST"],
    credentials: true,
  },
  pingInterval: 120_000,
  pingTimeout: 100_000,
});

// ---- Auth middleware for Socket.IO
io.use(async (socket, next) => {
  try {
    // token from auth header or query
    const token = socket.handshake.auth?.token;
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    socket.data.userId = payload.id;
    next();
  } catch (err) {
    console.error("Socket auth failed:", err.message);
    next(new Error("Unauthorized"));
  }
});

export const userSocketsMap = {}; // { userId: socketId }

io.on("connection", (socket) => {
  const userId = socket.data.userId;
  if (!userId) {
    socket.disconnect(true);
    return;
  }
  userSocketsMap[userId] = socket.id;

  // join this list when user is at home (viewing posts)
  socket.on("app:subscribe", () => socket.join("app"));
  socket.on("app:unsubscribe", () => socket.leave("app"));

  // join when user is looking at a post modal
  socket.on("post:subscribe", (postId) => socket.join(`post:${postId}`));
  socket.on("post:unsubscribe", (postId) => socket.leave(`post:${postId}`));

  // join when user is inside a conversation
  socket.on("conversation:subscribe", (convId) =>
    socket.join(`conv:${convId}`)
  );
  socket.on("conversation:unsubscribe", (convId) =>
    socket.leave(`conv:${convId}`)
  );

  // when someone marks messages seen
  socket.on("message:markSeenOnSenderSocket", async ({ conversationId }) => {
    // 2) notify other participants in that conversation
    socket.to(`conv:${conversationId}`).emit("message:seen", {
      conversationId,
    });
  });

  // "user is typing..." event
  socket.on(
    "chat:typing",
    ({ conversationId, typing, userId, otherMemberId }) => {
      const otherScoketId = userSocketsMap[otherMemberId];
      socket.to(otherScoketId).emit("chat:typing", {
        conversationId,
        typing, // boolean
        userId, // typer userId
      });
    }
  );

  // emit online users
  io.emit("getOnlineUsers", Object.keys(userSocketsMap));

  // Disconnect
  socket.on("disconnect", () => {
    delete userSocketsMap[userId];
    // emit online users
    io.emit("getOnlineUsers", Object.keys(userSocketsMap));
  });
});

const port = process.env.PORT || 4000;
connectDB();
connectCloudinary();

// middleware
app.use(express.json());
app.use(cors());

// api end points
app.use("/api/user", userRouter);
app.use("/api/admin", adminRouter);
app.use("/api/post", postRouter);
app.use("/api/comment", commentRouter);
app.use("/api/notification", notificationRouter);
app.use("/api/chat", chatRouter);
app.use("/api/query", queryRoot);
app.use("/api/activity", activityRoot);

// end points
app.get("/", (req, res) => {
  res.send("API working");
});

server.listen(port, () => console.log("server started on port: " + port));
