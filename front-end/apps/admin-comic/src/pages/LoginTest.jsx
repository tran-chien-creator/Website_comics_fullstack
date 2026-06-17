import { useState, useEffect } from "react";
import logo from "../assets/Logo/logo.png";
import { useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import {
  isAdminSession,
  ADMIN_ROLE_SLUG_KEY,
} from "../components/ProtectedRoute";

/* ───────── Mock credentials — chỉ tài khoản admin (roleSlug: admin) ───────── */
const MOCK_ACCOUNTS = [
  {
    email: "tranchien@gmail.com",
    password: "tranchien1909",
    name: "Super Admin",
    role: "Quản trị viên",
    roleSlug: "admin",
  },
];

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [remember, setRemember] = useState(false);

  useEffect(() => {
    if (isAdminSession()) {
      navigate("/", { replace: true });
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Vui lòng nhập đầy đủ email và mật khẩu.");
      return;
    }

    setLoading(true);
    await new Promise((r) => setTimeout(r, 1000)); // simulate API

    const account = MOCK_ACCOUNTS.find(
      (a) => a.email === email.trim() && a.password === password,
    );

    if (!account) {
      setError("Email hoặc mật khẩu không chính xác.");
      setLoading(false);
      return;
    }

    if (account.roleSlug !== "admin") {
      setError("Chỉ tài khoản quản trị viên mới được phép đăng nhập cổng này.");
      setLoading(false);
      return;
    }

    localStorage.setItem("adminToken", "mock-token-admin");
    localStorage.setItem("adminName", account.name);
    localStorage.setItem("adminRole", account.role);
    localStorage.setItem(ADMIN_ROLE_SLUG_KEY, account.roleSlug);

    setLoading(false);

    const from = location.state?.from;
    const safeFrom =
      typeof from === "string" && from.startsWith("/") && !from.startsWith("//")
        ? from
        : "/";
    navigate(safeFrom, { replace: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center px-4 py-12">
      {/* Background dots */}
      <div className="absolute inset-0 bg-[radial-gradient(circle,#ffffff08_1px,transparent_1px)] bg-[size:28px_28px] pointer-events-none" />

      <div className="relative w-full max-w-md">
        {/* Logo block */}
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl shadow-lg shadow-blue-600/40 mb-4">
            <img src={logo} alt="logo" className="h-full w-full" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Fox Manga
          </h1>
          <p className="text-sm text-slate-400 mt-1">Cổng quản trị nội bộ</p>
        </div>

        {/* Card */}
        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-3xl p-8 shadow-2xl">
          <div className="flex items-center gap-2 mb-6">
            <ShieldCheck size={18} className="text-blue-400" />
            <h2 className="text-base font-semibold text-white">
              Đăng nhập Admin
            </h2>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-5 flex items-center gap-2.5 bg-red-500/10 border border-red-500/30 text-red-400 text-sm px-4 py-3 rounded-xl">
              <svg
                className="w-4 h-4 shrink-0"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10A8 8 0 112 10a8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 002 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Email <span className="text-red-400">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                placeholder="admin@comicstore.vn"
                autoComplete="email"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-500
                           focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Mật khẩu <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 pr-11 text-sm text-white placeholder:text-slate-500
                             focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition"
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {/* Remember + forgot */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 accent-blue-500 rounded"
                />
                <span className="text-xs text-slate-400">
                  Ghi nhớ đăng nhập
                </span>
              </label>
              <button
                type="button"
                className="text-xs text-blue-400 hover:text-blue-300 transition"
              >
                Quên mật khẩu?
              </button>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed
                         text-white font-semibold py-3 rounded-xl transition active:scale-95 shadow-lg shadow-blue-600/30"
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Đang đăng nhập...
                </>
              ) : (
                "Đăng nhập"
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-600 mt-6">
          © 2026 Comic Store Admin Panel
        </p>
      </div>
    </div>
  );
}
