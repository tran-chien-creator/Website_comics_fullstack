import {
  X,
  Mail,
  Lock,
  User,
  ArrowRight,
  ArrowLeft,
  Loader2,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Key,
} from "lucide-react";
import { useState, useEffect } from "react";
import login_background from "../assets/image/welcome_back.svg";
import sign_up_background from "../assets/image/anya.svg";
import {
  loginApi,
  registerApi,
  forgotPasswordApi,
  verifyOtpApi,
  resetPasswordApi,
} from "../apis/authApi.js";
import { useFavorites } from "../contexts/FavoritesContext";
import { getLocalFavorites } from "../utils/favoriteLocal";

// Toast Component
const Toast = ({ message, type = "success", isVisible }) => {
  if (!isVisible) return null;

  const bgColor =
    type === "success"
      ? "bg-green-50 border-green-200"
      : "bg-red-50 border-red-200";
  const textColor = type === "success" ? "text-green-700" : "text-red-700";
  const Icon = type === "success" ? CheckCircle : AlertCircle;

  return (
    <div
      className={`fixed top-16 right-6 z-[200] p-4 rounded-lg border ${bgColor} ${textColor} flex items-center gap-3 shadow-lg animate-slide-in-right max-w-sm`}
    >
      <Icon size={20} />
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
};

// InputField (đã tách riêng để tránh mất focus)
const InputField = ({
  icon,
  name,
  error,
  onChange,
  type = "text",
  ...props
}) => {
  const IconComponent = icon;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const inputType = isPassword ? (showPassword ? "text" : "password") : type;

  return (
    <div className="relative mb-5">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
          <IconComponent size={18} />
        </div>
        <input
          {...props}
          type={inputType}
          name={name}
          onChange={onChange}
          className={`w-full pl-10 ${
            isPassword ? "pr-10" : "pr-4"
          } py-2.5 bg-gray-50 border rounded-xl outline-none transition-all text-sm ${
            error
              ? "border-red-500 ring-1 ring-red-100"
              : "border-gray-200 focus:ring-2 focus:ring-blue-500"
          }`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 transition-colors"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error && (
        <p className="absolute -bottom-4 left-1 text-[11px] text-red-500 font-medium">
          {error}
        </p>
      )}
    </div>
  );
};

const AuthPopup = ({ isOpen, onClose }) => {
  const { mergeFavorites } = useFavorites();
  const [authMode, setAuthMode] = useState("login");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    fullName: "",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [toast, setToast] = useState({
    message: "",
    type: "success",
    isVisible: false,
  });

  // 1. Chỉ khi MỞ popup mới reset về form login
  useEffect(() => {
    if (isOpen) {
      setAuthMode("login");
      setServerError("");
    }
  }, [isOpen]);

  useEffect(() => {
    if (authMode === "login" || authMode === "register") {
      setFormData({ email: "", password: "", fullName: "" });
    }
  }, [authMode]);
  useEffect(() => {
    setErrors({});
    setServerError("");
  }, [authMode]);

  // Toast auto-hide
  useEffect(() => {
    if (toast.isVisible) {
      const timer = setTimeout(() => {
        setToast((t) => ({ ...t, isVisible: false }));
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toast.isVisible]);

  const showToast = (message, type = "success") => {
    setToast({ message, type, isVisible: true });
  };
  const handleForgot = async () => {
    if (!formData.email) {
      setErrors({ email: "Email không được để trống" });
      return;
    }

    try {
      setLoading(true);
      await forgotPasswordApi({ email: formData.email });

      showToast("Đã gửi OTP về email", "success");
      setAuthMode("otp");
    } catch (err) {
      setServerError(err.response?.data?.message || "Gửi OTP thất bại");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    try {
      setLoading(true);

      await verifyOtpApi({
        email: formData.email,
        otp: otp.trim(),
      });

      showToast("OTP hợp lệ", "success");
      setAuthMode("reset");
    } catch (err) {
      setServerError(err.response?.data?.message || "OTP sai");
    } finally {
      setLoading(false);
    }
  };
  const handleResetPassword = async () => {
    try {
      setLoading(true);

      await resetPasswordApi({
        email: formData.email,
        newPassword,
      });

      showToast("Đổi mật khẩu thành công", "success");
      setAuthMode("login");
    } catch (err) {
      setServerError(err.response?.data?.message || "Lỗi reset password");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => {
        const newErrs = { ...prev };
        delete newErrs[name];
        return newErrs;
      });
    }
    if (serverError) setServerError("");
  };
  // ====================== VALIDATE ======================
  const validateForm = () => {
    let newErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    // Email chung cho tất cả mode
    if (!formData.email) {
      newErrors.email = "Email không được để trống";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Email không hợp lệ";
    }

    // Login: chỉ cần password không trống
    if (authMode === "login") {
      if (!formData.password) {
        newErrors.password = "Mật khẩu không được để trống";
      }
    }

    // Register: password + fullName
    if (authMode === "register") {
      if (!formData.password) {
        newErrors.password = "Mật khẩu không được để trống";
      } else if (formData.password.length < 6) {
        newErrors.password = "Mật khẩu tối thiểu 6 ký tự";
      }

      if (!formData.fullName) {
        newErrors.fullName = "Vui lòng nhập họ tên";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ====================== SUBMIT ======================
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm() || loading) return;

    setLoading(true);
    setServerError("");

    try {
      if (authMode === "login") {
        const res = await loginApi({
          email: formData.email,
          password: formData.password,
        });
        const token = res?.data?.accessToken;
        const avatar = res?.data?.user?.avatar || "";

        if (token) {
          localStorage.setItem("accessToken", token);
          localStorage.setItem("userAvatar", avatar);
          window.dispatchEvent(new Event("auth-change"));
          const localFavs = getLocalFavorites();
          if (localFavs.length > 0) {
            try {
              await mergeFavorites(localFavs);
              localStorage.removeItem("favorites");
            } catch (mergeError) {
              console.error(
                "Lỗi đồng bộ yêu thích nhưng vẫn cho đăng nhập:",
                mergeError,
              );
              // Không throw error ở đây để user vẫn vào được app
            }
          }
        }

        showToast("Đăng nhập thành công!", "success");

        setTimeout(() => {
          onClose();
          setFormData({ email: "", password: "", fullName: "" });
          window.location.reload();
        }, 0);
      } else if (authMode === "register") {
        await registerApi({
          name: formData.fullName,
          email: formData.email,
          password: formData.password,
        });

        showToast("Đăng ký thành công!", "success");

        setTimeout(() => {
          setAuthMode("login");
          setFormData({ email: "", password: "", fullName: "" });
        }, 0);
      }
    } catch (error) {
      const serverMsg =
        error.response?.data?.message || "Có lỗi xảy ra, vui lòng thử lại!";
      setServerError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Toast {...toast} />
      <div
        className={`fixed inset-0 z-[100] flex items-center justify-center p-4 transition-all duration-500 ${
          isOpen
            ? "visible opacity-100 backdrop-blur-sm bg-black/60"
            : "invisible opacity-0"
        }`}
        onClick={onClose}
      >
        <div
          className={`relative w-full max-w-4xl h-[550px] bg-white rounded-3xl shadow-2xl overflow-hidden flex transition-all duration-500 ${
            isOpen ? "scale-100 translate-y-0" : "scale-95 translate-y-10"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-50 p-2 bg-white/80 rounded-full text-gray-500 hover:text-black transition-colors"
          >
            <X size={20} />
          </button>

          <div className="relative flex-1 flex">
            <div className="relative flex-1">
              {/* ==================== FORM LOGIN ==================== */}
              <div
                className={`absolute inset-0 w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center transition-all duration-700 
                ${authMode === "login" ? "translate-x-0 opacity-100 z-20" : "-translate-x-20 opacity-0 z-10 pointer-events-none"}`}
              >
                <h2 className="text-3xl font-bold text-gray-800">Chào mừng!</h2>
                <div className="mt-2 mb-8">
                  <p className="text-gray-500 text-sm">
                    Vui lòng đăng nhập tài khoản của bạn
                  </p>
                  {serverError && authMode === "login" && (
                    <p className="text-red-600 text-sm font-medium mt-2">
                      {serverError}
                    </p>
                  )}
                </div>
                <form onSubmit={handleSubmit} noValidate>
                  <InputField
                    icon={Mail}
                    type="email"
                    name="email"
                    placeholder="Email"
                    value={formData.email}
                    error={errors.email}
                    onChange={handleInputChange}
                  />
                  <InputField
                    icon={Lock}
                    type="password"
                    name="password"
                    placeholder="Mật khẩu"
                    value={formData.password}
                    error={errors.password}
                    onChange={handleInputChange}
                  />
                  <div className="text-right mb-6">
                    <button
                      type="button"
                      onClick={() => setAuthMode("forgot")}
                      className="text-xs text-blue-600 hover:underline"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <button
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-200 group"
                  >
                    {loading ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : (
                      "Đăng nhập"
                    )}
                    {!loading && (
                      <ArrowRight
                        size={18}
                        className="group-hover:translate-x-1 transition-transform"
                      />
                    )}
                  </button>
                </form>
                <p className="mt-8 text-center text-sm text-gray-600">
                  Chưa có tài khoản?{" "}
                  <button
                    onClick={() => setAuthMode("register")}
                    className="text-blue-600 font-bold hover:underline"
                  >
                    Đăng ký ngay
                  </button>
                </p>
              </div>

              {/* ==================== FORM REGISTER ==================== */}
              <div
                className={`absolute inset-0 w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center transition-all duration-700 
                ${authMode === "register" ? "md:translate-x-full opacity-100 z-20" : "translate-x-20 opacity-0 z-10 pointer-events-none"}`}
              >
                <h2 className="text-3xl font-bold text-gray-800">
                  Tạo tài khoản
                </h2>
                <div className="mt-2 mb-8">
                  <p className="text-gray-500 text-sm">
                    Tham gia cùng cộng đồng ngay hôm nay
                  </p>
                  {serverError && authMode === "register" && (
                    <p className="text-red-600 text-sm font-medium mt-2">
                      {serverError}
                    </p>
                  )}
                </div>
                <form onSubmit={handleSubmit} noValidate>
                  <InputField
                    icon={User}
                    type="text"
                    name="fullName"
                    placeholder="Họ và tên"
                    value={formData.fullName}
                    error={errors.fullName}
                    onChange={handleInputChange}
                  />
                  <InputField
                    icon={Mail}
                    type="email"
                    name="email"
                    placeholder="Email"
                    value={formData.email}
                    error={errors.email}
                    onChange={handleInputChange}
                  />
                  <InputField
                    icon={Lock}
                    type="password"
                    name="password"
                    placeholder="Mật khẩu"
                    value={formData.password}
                    error={errors.password}
                    onChange={handleInputChange}
                  />
                  <button
                    disabled={loading}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-emerald-200 mt-2 flex justify-center"
                  >
                    {loading ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : (
                      "Đăng ký tài khoản"
                    )}
                  </button>
                </form>
                <p className="mt-8 text-center text-sm text-gray-600">
                  Đã có tài khoản?{" "}
                  <button
                    onClick={() => setAuthMode("login")}
                    className="text-emerald-600 font-bold hover:underline"
                  >
                    Đăng nhập ngay
                  </button>
                </p>
              </div>

              {/* ==================== FORM QUÊN MẬT KHẨU ==================== */}
              <div
                className={`absolute inset-0 w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center transition-all duration-700 
                ${authMode === "forgot" ? "translate-x-0 opacity-100 z-20" : "-translate-x-20 opacity-0 z-10 pointer-events-none"}`}
              >
                <button
                  onClick={() => setAuthMode("login")}
                  className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors mb-6 text-sm group"
                >
                  <ArrowLeft
                    size={16}
                    className="group-hover:-translate-x-1 transition-transform"
                  />{" "}
                  Quay lại
                </button>
                <h2 className="text-3xl font-bold text-gray-800">
                  Quên mật khẩu?
                </h2>
                <p className="text-gray-500 mt-2 mb-6 text-sm">
                  Nhập email để nhận hướng dẫn khôi phục.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleForgot();
                  }}
                >
                  <InputField
                    icon={Mail}
                    type="email"
                    name="email"
                    placeholder="Email đăng ký"
                    value={formData.email}
                    error={errors.email}
                    onChange={handleInputChange}
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-orange-200 mt-2 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" size={18} />
                        Đang gửi...
                      </>
                    ) : (
                      "Gửi mã xác nhận"
                    )}
                  </button>
                </form>
              </div>
              {/* ==================== FORM OTP ==================== */}
              <div
                className={`absolute inset-0 w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center transition-all duration-700 
                ${authMode === "otp" ? "translate-x-0 opacity-100 z-20" : "-translate-x-20 opacity-0 z-10 pointer-events-none"}`}
              >
                <button
                  onClick={() => setAuthMode("forgot")}
                  className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors mb-6 text-sm group"
                >
                  <ArrowLeft
                    size={16}
                    className="group-hover:-translate-x-1 transition-transform"
                  />{" "}
                  Quay lại
                </button>
                <h2 className="text-3xl font-bold text-gray-800">
                  Nhập mã OTP
                </h2>
                <p className="text-gray-500 mt-2 mb-6 text-sm">
                  Kiểm tra email và nhập mã xác nhận
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleVerifyOtp();
                  }}
                >
                  <InputField
                    icon={Key}
                    type="text"
                    name="otp"
                    placeholder="Nhập OTP"
                    value={otp}
                    error={errors.otp}
                    onChange={(e) => setOtp(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-blue-200 mt-2 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" size={18} />
                        Đang xác nhận...
                      </>
                    ) : (
                      "Xác nhận OTP"
                    )}
                  </button>
                </form>
              </div>
              {/* ==================== FORM RESET PASSWORD ==================== */}
              <div
                className={`absolute inset-0 w-full md:w-1/2 p-8 md:p-12 flex flex-col justify-center transition-all duration-700 
                ${authMode === "reset" ? "translate-x-0 opacity-100 z-20" : "-translate-x-20 opacity-0 z-10 pointer-events-none"}`}
              >
                <button
                  onClick={() => setAuthMode("otp")}
                  className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors mb-6 text-sm group"
                >
                  <ArrowLeft
                    size={16}
                    className="group-hover:-translate-x-1 transition-transform"
                  />{" "}
                  Quay lại
                </button>
                <h2 className="text-3xl font-bold text-gray-800">
                  Đặt lại mật khẩu
                </h2>
                <p className="text-gray-500 mt-2 mb-6 text-sm">
                  Nhập mật khẩu mới cho tài khoản của bạn
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleResetPassword();
                  }}
                >
                  <InputField
                    icon={Lock}
                    type="password"
                    name="newPassword"
                    placeholder="Mật khẩu mới"
                    value={newPassword}
                    error={errors.newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-green-200 mt-2 flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin" size={18} />
                        Đang đổi...
                      </>
                    ) : (
                      "Đổi mật khẩu"
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* PHẦN HÌNH ẢNH (SLIDE) */}
          <div
            className={`hidden md:block absolute top-0 left-0 w-1/2 h-full transition-transform duration-700 ease-in-out z-30 overflow-hidden 
            ${authMode === "register" ? "translate-x-0" : "translate-x-full"}`}
          >
            <div className="relative w-full h-full">
              <img
                src={login_background}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${authMode !== "register" ? "opacity-100" : "opacity-0"}`}
                alt="Login"
              />
              <img
                src={sign_up_background}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${authMode === "register" ? "opacity-100" : "opacity-0"}`}
                alt="Register"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10" />
              <div className="absolute bottom-10 left-10 right-10 text-white z-20">
                <h3 className="text-xl font-bold">
                  {authMode === "login"
                    ? "Chào bạn trở lại"
                    : authMode === "register"
                      ? "Khám phá thế giới"
                      : "Khôi phục tài khoản"}
                </h3>
                <p className="text-sm opacity-80 mt-1">
                  Đọc hàng nghìn truyện tranh miễn phí mỗi ngày.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes slide-in-right {
          from {
            transform: translateX(400px);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.3s ease-out;
        }
      `}</style>
    </>
  );
};

export default AuthPopup;
