import { useContext } from "react";
import { AuthContext } from "../../context/AuthContext";

const PostInputBar = ({ onClick }) => {
  const { authUser } = useContext(AuthContext);
  return (
    <div
      onClick={onClick}
      className="flex items-center cursor-pointer p-3 bg-white rounded-xl shadow-lg mb-4 m-1 lg:mt-10"
    >
      <img
        src={authUser?.profilePic?.url}
        alt="Profile"
        className="w-10 h-10 rounded-full object-cover mr-3"
      />
      <p className="text-black/40 pl- text-xl font-semibold">Write Something</p>
    </div>
  );
};

export default PostInputBar;
