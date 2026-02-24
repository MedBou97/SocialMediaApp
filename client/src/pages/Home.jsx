import PostInputBar from "../components/postComponents/PostInputBar";
import FeedContent from "../components/postComponents/FeedContent";
import NewPostModal from "../components/postComponents/NewPostModal";
import { useState } from "react";

const Home = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="p-4 md:mt-18 max-w-7xl mx-auto flex flex-col lg:flex-row gap-10 md:px-18">
      {/* Left: Main feed */}
      <div className="flex-1 flex flex-col gap-3 p-2 rounded-xl">
        <PostInputBar onClick={() => setIsModalOpen(true)} />{" "}
        {/* ⬅ Open modal */}
        <FeedContent />
      </div>

      {/* Right: Sidebar */}
      <div className="w-full md:w-70 sm:mt-12">
        <div className="bg-white/80 rounded-xl shadow-lg p-4">
          <h2 className="text-lg font-semibold mb-2">Company name</h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
            # Martel Community 🏆
            <br />
            Our mission is to help YOU leverage the power of scent to become the
            man you know yourself to be.
          </p>
          <ul className="text-sm text-blue-600 dark:text-blue-400 space-y-1 mb-4">
            <li>
              <a href="#">Other Community</a>
            </li>
            <li>
              <a href="#">Other Community</a>
            </li>
            <li>
              <a href="#">Other Community</a>
            </li>
          </ul>
        </div>
      </div>
      {/* Modal */}
      <NewPostModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default Home;
