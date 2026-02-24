import User from "../models/UserModel.js";
import bcrypt from "bcrypt";
import validator from "validator";
import createToken from "../utils/createToken.js";
import { v2 as cloudinary } from "cloudinary";
import fs from "fs/promises";
import { logActivity } from "./activityController.js";

// 🔹 Register user
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if name or email already exists
    const exists = await User.findOne({ $or: [{ email }, { name }] });
    if (exists?.isBanned) {
      return res.status(403).json({
        success: false,
        message: `This account has been banned due to the violation: ${exists.banInfo.reason}`,
      });
    }
    if (exists) {
      return res.status(400).json({
        success: false,
        message:
          exists.email === email
            ? "This email is registered to another user"
            : "Username already taken",
      });
    }
    // Validate email
    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: "Invalid Email" });
    }

    // Validate password
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });
    }

    //Hash p assword
    const hashedPassword = await bcrypt.hash(
      password,
      parseInt(process.env.BYTE_SALT_ROUNDS) || 10
    );

    // Create user
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      profilePic: { url: process.env.DEFAULT_AVATAR_PIC, public_id: null },
    });

    // log activity for the dashboard data
    await logActivity(newUser._id, "signup");

    // Create token & return user info
    const token = createToken(newUser._id);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      token,
      user: {
        name: newUser.name,
        email: newUser.email,
        profilePic: newUser.profilePic,
        isOnline: newUser.isOnline,
        bio: newUser?.bio,
      },
    });
  } catch (error) {
    // Handle duplicate key error
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ success: false, message: "Email or name already exists" });
    }
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🔹 Login user
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    // Check if user exists
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid user or password" });
    }

    // Validate password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid user or password" });
    }

    if (user.isBanned) {
      return res.status(403).json({
        success: false,
        isBanned: true,
        message: `This account has been banned due to the violation: ${user.banInfo.reason}`,
      });
    }

    // log activity for the dashboard data
    await logActivity(user._id, "login");

    // Create token & return user info
    const token = createToken(user._id);
    res.status(200).json({
      success: true,
      message: "user logged in",
      token,
      user: {
        name: user.name,
        email: user.email,
        profilePic: user.profilePic,
        isOnline: user.isOnline,
        bio: user?.bio,
        role: user.role,
        isBanned: user.isBanned,
      },
    });
  } catch (error) {
    console.error(error, "from user login");
    res.status(500).json({ success: false, message: error.message });
  }
};

export const checkAuth = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Not authenticated",
    });
  }
  if (req.user.isBanned) {
    return res.status(403).json({
      success: false,
      message: `This account has been banned due to a policy violation`,
    });
  }

  res.status(200).json({
    success: true,
    user: req.user,
  });
};

// 🔹 Upload Profile Picture
export const uploadProfilePic = async (req, res) => {
  try {
    const userId = req.user.id; // user from requireAuth middleware

    // Ensure file is uploaded
    if (!req.file) {
      return res
        .status(400)
        .json({ success: false, message: "No profile picture uploaded" });
    }

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      await fs.unlink(req.file.path); // cleanup local file
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Delete old profile pic from Cloudinary if exists
    if (user.profilePic?.public_id) {
      await cloudinary.uploader.destroy(user.profilePic.public_id);
    }

    // Upload new profile pic to Cloudinary
    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "profile_pics",
      resource_type: "image",
    });

    // Clean up local file
    await fs.unlink(req.file.path);

    // Update user profilePic
    user.profilePic = {
      url: result.secure_url,
      public_id: result.public_id,
    };
    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile picture updated successfully",
      profilePic: user.profilePic,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🔹 Remove Profile Picture
export const removeProfilePic = async (req, res) => {
  try {
    const userId = req.user.id;

    // Find user
    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Delete current profile picture from Cloudinary if exists
    if (user.profilePic?.public_id) {
      await cloudinary.uploader.destroy(user.profilePic.public_id);
    }

    // Set profilePic to null or default avatar
    user.profilePic = { url: process.env.DEFAULT_AVATAR_PIC, public_id: null };
    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile picture removed successfully",
      profilePic: user.profilePic,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateBio = async (req, res) => {
  try {
    const userId = req.user.id;
    let { bio } = req.body;

    if (typeof bio !== "string") {
      return res
        .status(400)
        .json({ success: false, message: "Bio must be a string" });
    }
    bio = bio.trim();

    // allow clearing bio by sending empty string
    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { bio } },
      {
        new: true,
        runValidators: true,
        select: "name email profilePic bio isOnline role",
      }
    );

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Bio updated",
      bio: user.bio,
      // user, // handy if you want to replace authUser client-side
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message });
  }
};
