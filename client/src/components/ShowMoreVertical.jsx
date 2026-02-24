import { FiX, FiMoreVertical } from "react-icons/fi";
import { useRef, useState, useEffect } from "react";
import { MdEdit } from "react-icons/md";
import { FiTrash2 } from "react-icons/fi";
import { FiPaperclip } from "react-icons/fi";

const ShowMoreVertical = ({
  top,
  right,
  action1 = "Edit",
  action2 = "Delete",
  icon1 = "",
  handler1,
  handler2,
  isOwner,
}) => {
  const moreVerticalRef = useRef(null);
  const [showMoreVerticalOption, setShowMoreVerticalOption] = useState(false);

  // close dropdown on outside click
  useEffect(() => {
    const handleDocClick = (e) => {
      if (
        moreVerticalRef.current &&
        !moreVerticalRef.current.contains(e.target)
      ) {
        setShowMoreVerticalOption(false);
      }
    };
    document.addEventListener("mousedown", handleDocClick);
    return () => document.removeEventListener("mousedown", handleDocClick);
  }, []);

  return (
    <div ref={moreVerticalRef}>
      <div className={`hover:bg-gray-300 p-0.5 rounded-full`}>
        {showMoreVerticalOption ? (
          <FiX
            className="cursor-pointer text-xl relative"
            onClick={() => setShowMoreVerticalOption(false)}
          />
        ) : (
          <FiMoreVertical
            className="cursor-pointer text-xl relative"
            onClick={() => setShowMoreVerticalOption(true)}
          />
        )}
      </div>
      {showMoreVerticalOption && (
        <div
          className={`absolute ${top} ${right} bg-white border rounded-md shadow-lg w-20 flex flex-col gap-0.5 text-sm`}
        >
          {isOwner && (
            <div className="flex items-center">
              <div className="pl-1">
                {icon1 === "upload" ? <FiPaperclip /> : <MdEdit />}
              </div>
              <button
                className="w-full px-1 py-0.5 cursor-pointer text-left hover:bg-gray-300"
                onClick={() => {
                  setShowMoreVerticalOption(false);
                  handler1();
                }}
              >
                {action1}
              </button>
            </div>
          )}

          <div className="flex items-center">
            <div className="pl-1">
              <FiTrash2 />
            </div>
            <button
              className="w-full px-1 py-0.5 cursor-pointer text-left hover:bg-gray-300 text-red-600"
              onClick={() => {
                setShowMoreVerticalOption(false);
                handler2();
              }}
            >
              {action2}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShowMoreVertical;
