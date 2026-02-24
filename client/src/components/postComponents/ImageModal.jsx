import { FiX } from "react-icons/fi";

const ImageModal = ({ imageUrl, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-[#333131db] flex justify-center items-center z-50"
      onClick={onClose}
    >
      <div
        className="relative max-w-3xl w-[93vw] md:w-full px-10 py-3 bg-white rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-1 text-black rounded-full mr-1 hover:text-red-400 z-10"
        >
          <FiX className="w-8 h-8" />
        </button>

        {/* Fullscreen Image */}
        <img
          src={imageUrl}
          alt="Zoomed Post"
          className="w-full max-h-[70vh] object-contain rounded-xl shadow-xl"
        />
      </div>
    </div>
  );
};

export default ImageModal;
