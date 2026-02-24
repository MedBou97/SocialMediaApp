import bcrypt from "bcrypt";
import createToken from "../utils/createToken.js";
import User from "../models/UserModel.js";

export const loginAdmin = async (req, res) => {
  try {
    const { adminName, password } = req.body;

    // Check admin username first
    if (adminName !== process.env.ADMIN_NAME) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    // Check if admin exists or create first-time admin
    let admin = await User.findOne({ name: adminName, role: "admin" });

    if (!admin) {
      // First-time admin creation
      const hashedPassword = await bcrypt.hash(
        process.env.ADMIN_PASSWORD,
        parseInt(process.env.BYTE_SALT_ROUNDS) || 10
      );

      admin = await User.create({
        name: process.env.ADMIN_NAME,
        email: process.env.ADMIN_EMAIL,
        password: hashedPassword,
        profilePic: { url: process.env.DEFAULT_AVATAR_PIC },
        role: "admin",
      });
      console.log("Admin created successfully");
    } else {
      // Compare entered password with stored hash
      const isMatch = await bcrypt.compare(password, admin.password);
      if (!isMatch) {
        return res
          .status(401)
          .json({ success: false, message: "Invalid credentials" });
      }
    }

    // Create token & return admin info
    const token = createToken(admin, "admin");

    return res.status(200).json({
      success: true,
      message: "Admin logged In",
      token,
      admin: {
        name: admin.name,
        email: admin.email,
        profilePic: admin.profilePic,
      },
    });
  } catch (error) {
    console.error(error, "from admin login");
    res.status(500).json({ success: false, message: error.message });
  }
};

export const banUser = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    const { userId } = req.params;
    const { reason } = req.body || {};

    // Prevent self-ban and banning other admins
    if (req.user.id === userId) {
      return res
        .status(400)
        .json({ success: false, message: "You cannot ban yourself" });
    }

    const target = await User.findById(userId);
    if (!target) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    if (target.role === "admin") {
      return res
        .status(403)
        .json({ success: false, message: "Cannot ban another admin" });
    }

    if (target.isBanned) {
      return res
        .status(200)
        .json({ success: true, message: "User already banned" });
    }

    target.isBanned = true;
    target.banInfo = { reason: reason || "Policy violation", by: req.user.id };
    await target.save();

    return res
      .status(200)
      .json({ success: true, message: "User banned", userId: target._id });
  } catch (error) {
    console.error("banUser error:", error);
    res
      .status(error.status || 500)
      .json({ success: false, message: error.message });
  }
};

export const unbanUser = async (req, res) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    const { userId } = req.params;

    const target = await User.findById(userId);
    if (!target) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (!target.isBanned) {
      return res
        .status(200)
        .json({ success: true, message: "User is not banned" });
    }

    target.isBanned = false;
    target.banInfo = null;
    await target.save();

    return res
      .status(200)
      .json({ success: true, message: "User unbanned", userId: target._id });
  } catch (error) {
    console.error("unbanUser error:", error);
    res
      .status(error.status || 500)
      .json({ success: false, message: error.message });
  }
};
