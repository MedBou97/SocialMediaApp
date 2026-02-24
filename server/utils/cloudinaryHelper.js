import { v2 as cloudinary } from "cloudinary";

// ✅ Delete a single media file from Cloudinary
export const deleteFromCloudinary = async (public_id, type = "image") => {
  try {
    await cloudinary.uploader.destroy(public_id, {
      resource_type: type === "video" ? "video" : "image",
    });
  } catch (error) {
    console.error("Cloudinary delete failed:", error.message);
  }
};

// ✅ Delete multiple media items from Cloudinary
export const deleteMediaArrayFromCloudinary = async (mediaArray = []) => {
  for (const file of mediaArray) {
    await deleteFromCloudinary(file.public_id, file.type);
  }
};
