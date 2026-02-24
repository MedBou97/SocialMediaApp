// src/components/Sidebar.js
import { NavLink } from "react-router-dom";
import { useRef } from "react";
import ProfilePic from "../../assets/ProfilePic.jpg";

const Sidebar = ({
  sidebarOpen,
  navItems,
  activeSideBarItem,
  handleNavItemClick,
  notifications,
}) => {
  const sidebarRef = useRef();

  // Close sidebar when clicking outside

  return (
    <div
      ref={sidebarRef}
      className={`fixed flex flex-col justify-between top-0 left-0 h-full w-64 bg-[#faebd7]
         shadow-lg shadow-red-200 dark:shadow-sm p-6 z-40 transform transition-transform duration-300 ${
           sidebarOpen ? "translate-x-0" : "-translate-x-full"
         } lg:hidden`}
    >
      <div>
        <h2 className="text-3xl mt-9 font-medium italic mb-6">Mohamed Bou</h2>
        <ul className="flex flex-col gap-4">
          {navItems.map((text, index) => (
            <NavLink
              onClick={() => handleNavItemClick(text)}
              key={index}
              to={text !== "Home" ? text : "/"}
              className={`relative text-2xl pl-3 py-2 rounded-md cursor-pointer ${
                activeSideBarItem !== text ? "hover:bg-[#d6b3b343]" : ""
              } duration-300 ${
                activeSideBarItem === text ? "bg-[#f2c5c596]" : ""
              }`}
            >
              <li className="flex items-center justify-between pr-3">
                {text}
                {notifications[text] > 0 && (
                  <span className="bg-red-700 text-white rounded-full text-xs w-5 h-5 flex items-center justify-center">
                    {notifications[text]}
                  </span>
                )}
              </li>
            </NavLink>
          ))}
        </ul>
      </div>
      <div className="flex justify-between">
        <button
          className="border-[1px] cursor-pointer text-white bg-gray-400 rounded-full
          text-lg px-7 py-1.5 tracking-wider transition duration-300 hover:border-red-200 hover:scale-103"
        >
          <NavLink to={"/Login"}>Log out</NavLink>
        </button>
        <img
          src={ProfilePic}
          alt="Profile"
          className="w-10 h-10 rounded-full hover:ring-2 hover:ring-gray-400 transition"
        />
      </div>
    </div>
  );
};

export default Sidebar;
