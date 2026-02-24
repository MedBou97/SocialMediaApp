import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { AuthContext } from "../context/AuthContext";

const Auth = () => {
  const navigate = useNavigate();
  const { loginOrRegister, authUser } = useContext(AuthContext);

  const [mode, setMode] = useState("login"); // "login" | "register"
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const validate = () => {
    if (!formData.email || !formData.password) {
      return "Please fill in all required fields.";
    }
    if (mode === "register") {
      if (!formData.name) return "Full name is required.";
      if (formData.password.length < 6)
        return "Password must be at least 6 characters.";
      if (formData.password !== formData.confirmPassword)
        return "Passwords do not match.";
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    const msg = validate();
    if (msg) {
      setErrorMsg(msg);
      return;
    }

    try {
      setSubmitting(true);
      if (mode === "login") {
        await loginOrRegister("login", {
          email: formData.email.trim(),
          password: formData.password,
        });
      } else {
        // backend likely expects "name"
        await loginOrRegister("register", {
          name: formData.name.trim(),
          email: formData.email.trim(),
          password: formData.password,
        });
      }
      // redirect happens in effect when authUser becomes truthy
    } catch (err) {
      setErrorMsg(err.response?.data?.message);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (authUser) navigate("/", { replace: true });
  }, [authUser, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="bg-white p-8 rounded-xl shadow-lg max-w-md w-full">
        <h2 className="text-3xl font-bold text-center mb-6">
          {mode === "login" ? "Login" : "Create Account"}
        </h2>

        {errorMsg && (
          <p className="text-red-600 text-sm mb-4 text-center">{errorMsg}</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-gray-600 text-sm mb-1">
                Full Name
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Name Surname"
                className="w-full border border-gray-300 rounded-md px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-gray-600 text-sm mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              name="email"
              autoComplete="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="email@example.com"
              className="w-full border border-gray-300 rounded-md px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-gray-600 text-sm mb-1"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                value={formData.password}
                onChange={handleChange}
                placeholder={mode === "login" ? "Password" : "Create password"}
                className="w-full border border-gray-300 rounded-md px-4 py-2 pr-10 outline-none focus:ring-2 focus:ring-blue-400"
              />
              <button
                type="button"
                className="absolute top-2.5 right-3 text-gray-600"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FiEyeOff /> : <FiEye />}
              </button>
            </div>
          </div>

          {mode === "register" && (
            <div>
              <label className="block text-gray-600 text-sm mb-1">
                Confirm Password
              </label>
              <input
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm password"
                className="w-full border border-gray-300 rounded-md px-4 py-2 outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-500 text-white py-2 rounded-md hover:bg-blue-600 transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting
              ? mode === "login"
                ? "Logging in..."
                : "Creating account..."
              : mode === "login"
                ? "Login"
                : "Register"}
          </button>
        </form>

        <p className="mt-4 text-md text-center text-gray-500">
          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"}{" "}
          <button
            className="text-blue-600 hover:underline cursor-pointer"
            onClick={() => {
              setErrorMsg("");
              setFormData({
                name: "",
                email: "",
                password: "",
                confirmPassword: "",
              });
              setMode((m) => (m === "login" ? "register" : "login"));
            }}
          >
            {mode === "login" ? "Register" : "Login"}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Auth;
