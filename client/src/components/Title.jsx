import logo from "../assets/logo.jpg";
import { MdLogout } from "react-icons/md";
import { AuthContext } from "../context/AuthContext";
import { useContext } from "react";
import confirm from "../utils/confirm";

const Title = () => {
  const { logout } = useContext(AuthContext);

  async function handleLogoutClick() {
    if (
      !(await confirm({
        title: "Log out!",
        text: "",
        confirmText: "Confirm",
      }))
    )
      return;
    logout();
  }
  return (
    <div className="flex justify-between items-center lg:hidden bg-white/75 text-3xl font-medium pb-4 pt-2 border-b border-gray-300 ">
      <div className="flex items-center gap-1 px-3">
        <img
          src={logo}
          alt="logo image"
          className="w-14 h-9 pt-1 object-cover"
        />
        <p>ONG AAS</p>
      </div>
      <button className="pr-3" onClick={handleLogoutClick}>
        <MdLogout className="w-8.5 h-8.5" />
      </button>
    </div>
  );
};

export default Title;
