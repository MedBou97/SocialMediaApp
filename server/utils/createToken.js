import jwt from "jsonwebtoken";
// 🔹 Create JWT
function createToken(userId) {
  return jwt.sign(
    {
      id: userId,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export default createToken;
