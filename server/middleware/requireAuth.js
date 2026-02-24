import jwt from "jsonwebtoken";
import User from "../models/UserModel.js";

const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Check for token
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res
        .status(401)
        .json({ success: false, message: "Unauthorized: No token provided" });
    }

    // Verify token
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find the user by ID
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "User not found" });
    }
    if (user.isBanned) {
      return res.status(403).json({
        success: false,
        message: "User is banned",
        reason: user.banInfo.reason,
      });
    }

    // Attach user info to req
    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      profilePic: user.profilePic,
      isOnline: user.isOnline,
      bio: user.bio,
      role: user.role, // can be "user" or "admin"
      isBanned: user.isBanned,
    };

    // If route requires admin, you can check req.user.role in the controller
    next();
  } catch (err) {
    console.error("Auth Error:", err.message);
    return res.status(401).json({
      success: false,
      message: "Unauthorized: Invalid or expired token",
    });
  }
};

export default requireAuth;
