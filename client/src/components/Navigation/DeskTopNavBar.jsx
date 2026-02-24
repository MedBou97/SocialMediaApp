import { useContext } from "react";
import { NavLink } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import logo from "../../assets/logo.jpg";

const NavBar = ({ notifications = {}, showNav }) => {
  const { logout, authUser } = useContext(AuthContext);

  // Base nav items
  const navItems = ["Home", "News", "Chat", "Profile"];

  // Add Dashboard if admin
  if (authUser?.role === "admin") {
    navItems.push("Dashboard");
  }

  return (
    <>
      {/* Desktop Navbar */}
      <div
        className={`fixed top-0 left-0 right-0 z-50 transition-transform duration-300 ${
          showNav ? "translate-y-0" : "-translate-y-full"
        } hidden lg:block`}
      >
        <nav className="flex justify-between bg-[#faebd7] items-center px-6 py-3 mx-auto shadow-lg">
          <h2 className="flex items-center gap-1 text-3xl italic font-semibold">
            <img
              src={logo}
              alt="logo image"
              className="w-12 h-12 pt-1 object-fill rounded-full"
            />
            <span className="font-[serif] pt-1.5 duration-300">ONG AAS</span>
          </h2>

          <ul className="flex gap-10 lg:gap-17">
            {navItems.map((text, index) => (
              <li key={index} className="relative cursor-pointer">
                <NavLink
                  to={text !== "Home" ? `/${text.toLowerCase()}` : "/"}
                  className={({ isActive }) =>
                    `text-2xl tracking-wider hover:text-yellow-600 duration-300 ${
                      isActive ? "border-b" : ""
                    }`
                  }
                >
                  {text}
                  {/* Notification Badge */}
                  {notifications[text] > 0 && (
                    <span className="absolute -top-2 -right-4 bg-red-700 text-white rounded-full text-xs w-5 h-5 flex items-center justify-center">
                      {notifications[text]}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-8">
            <img
              src={authUser?.profilePic?.url}
              alt="Profile"
              className="w-10 h-10 rounded-full object-cover hover:ring-2 hover:ring-gray-400 transition"
            />
            <button
              onClick={logout}
              className="border-[1.5px] cursor-pointer text-white bg-gray-400 rounded-full text-lg w-30 
              py-1.5 mt-1 tracking-wider font-medium transition duration-300 hover:border-red-200 hover:scale-103"
            >
              Log out
            </button>
          </div>
        </nav>
      </div>
    </>
  );
};

export default NavBar;
