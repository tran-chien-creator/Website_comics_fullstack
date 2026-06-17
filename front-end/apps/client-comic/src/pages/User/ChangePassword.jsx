import { useState, useEffect } from "react";
import { Eye, EyeOff, CheckCircle, AlertCircle } from "lucide-react";
import AccountSidebar from "../../components/AccountSidebar.jsx";
import { changePasswordApi } from "../../apis/authApi.js";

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

const ChangePassword = () => {
  const [saving, setSaving] = useState(false);
  const [toastPopup, setToastPopup] = useState({
    message: "",
    type: "success",
    isVisible: false,
  });

  const [formData, setFormData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPasswords, setShowPasswords] = useState({
    oldPassword: false,
    newPassword: false,
    confirmPassword: false,
  });

  useEffect(() => {
    if (!toastPopup.isVisible) return;
    const timer = setTimeout(() => {
      setToastPopup((t) => ({ ...t, isVisible: false }));
    }, 3000);
    return () => clearTimeout(timer);
  }, [toastPopup.isVisible]);

  const showToastPopup = (message, type = "success") => {
    setToastPopup({ message, type, isVisible: true });
  };

  const validateForm = () => {
    const newErrors = {
      oldPassword: "",
      newPassword: "",
      confirmPassword: "",
    };

    const { oldPassword, newPassword, confirmPassword } = formData;

    if (!oldPassword.trim()) {
      newErrors.oldPassword = "Mật khẩu hiện tại không được để trống.";
    }

    if (!newPassword.trim()) {
      newErrors.newPassword = "Mật khẩu mới không được để trống.";
    } else if (newPassword.length < 6) {
      newErrors.newPassword = "Mật khẩu mới phải có ít nhất 6 ký tự.";
    }

    if (!confirmPassword.trim()) {
      newErrors.confirmPassword = "Xác nhận mật khẩu không được để trống.";
    } else if (confirmPassword !== newPassword) {
      newErrors.confirmPassword = "Mật khẩu không khớp.";
    }

    if (oldPassword === newPassword) {
      newErrors.newPassword = "Mật khẩu mới phải khác mật khẩu hiện tại.";
    }

    setErrors(newErrors);
    return !Object.values(newErrors).some((err) => err);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      showToastPopup("Vui lòng kiểm tra lại thông tin.", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await changePasswordApi({
        oldPassword: formData.oldPassword,
        newPassword: formData.newPassword,
      });

      setFormData({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      const msg = res?.data?.message || "Đã thay đổi mật khẩu thành công.";
      showToastPopup(msg, "success");
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        "Thay đổi mật khẩu thất bại. Vui lòng thử lại.";
      showToastPopup(errorMsg, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans text-gray-800">
      <Toast {...toastPopup} />
      <style>{`
        @keyframes slide-in-right {
          from { transform: translateX(400px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in-right { animation: slide-in-right 0.3s ease-out; }
        .password-input-wrapper {
          position: relative;
        }
        .password-toggle-btn {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: #6b7280;
          padding: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .password-toggle-btn:hover {
          color: #374151;
        }
      `}</style>

      <div className="mx-auto max-w-7xl px-4 lg:px-6 flex flex-col md:flex-row gap-6">
        <AccountSidebar />

        <main className="flex-1 bg-white rounded-md shadow-sm p-6">
          <section>
            <h2 className="text-xl font-semibold mb-6">Thay đổi mật khẩu</h2>
            <p className="text-gray-600 text-sm mb-8">
              Để bảo vệ tài khoản của bạn, vui lòng sử dụng mật khẩu mạnh và
              thay đổi định kỳ.
            </p>

            <form onSubmit={handleSubmit} className="max-w-md space-y-6">
              {/* Mật khẩu hiện tại */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Mật khẩu hiện tại
                </label>
                <div className="password-input-wrapper">
                  <input
                    type={showPasswords.oldPassword ? "text" : "password"}
                    name="oldPassword"
                    placeholder="Nhập mật khẩu hiện tại"
                    className={`w-full border px-3 py-2 rounded-md pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.oldPassword ? "border-red-500" : "border-gray-300"
                    }`}
                    value={formData.oldPassword}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => togglePasswordVisibility("oldPassword")}
                  >
                    {showPasswords.oldPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
                {errors.oldPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.oldPassword}
                  </p>
                )}
              </div>

              {/* Mật khẩu mới */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Mật khẩu mới
                </label>
                <div className="password-input-wrapper">
                  <input
                    type={showPasswords.newPassword ? "text" : "password"}
                    name="newPassword"
                    placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                    className={`w-full border px-3 py-2 rounded-md pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.newPassword ? "border-red-500" : "border-gray-300"
                    }`}
                    value={formData.newPassword}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => togglePasswordVisibility("newPassword")}
                  >
                    {showPasswords.newPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
                {errors.newPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.newPassword}
                  </p>
                )}
                <div className="mt-2 text-xs text-gray-500">
                  <p>✓ Mật khẩu mạnh bao gồm:</p>
                  <p>• Ít nhất 6 ký tự</p>
                  <p>• Hỗn hợp chữ hoa, chữ thường, số và ký tự đặc biệt</p>
                </div>
              </div>

              {/* Xác nhận mật khẩu */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Xác nhận mật khẩu mới
                </label>
                <div className="password-input-wrapper">
                  <input
                    type={showPasswords.confirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Nhập lại mật khẩu mới"
                    className={`w-full border px-3 py-2 rounded-md pr-10 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.confirmPassword
                        ? "border-red-500"
                        : "border-gray-300"
                    }`}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => togglePasswordVisibility("confirmPassword")}
                  >
                    {showPasswords.confirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-medium disabled:opacity-60 transition"
                >
                  {saving ? "Đang lưu…" : "Cập nhật mật khẩu"}
                </button>
                <button
                  type="reset"
                  className="border border-gray-300 text-gray-700 hover:bg-gray-50 px-6 py-2 rounded-md font-medium transition"
                  onClick={() => {
                    setFormData({
                      oldPassword: "",
                      newPassword: "",
                      confirmPassword: "",
                    });
                    setErrors({
                      oldPassword: "",
                      newPassword: "",
                      confirmPassword: "",
                    });
                  }}
                >
                  Xóa
                </button>
              </div>

              {/* Info message */}
              <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mt-6">
                <p className="text-sm text-blue-800">
                  <strong>💡 Lưu ý:</strong> Sau khi thay đổi mật khẩu, bạn sẽ
                  cần đăng nhập lại trên tất cả các thiết bị.
                </p>
              </div>
            </form>
          </section>
        </main>
      </div>
    </div>
  );
};

export default ChangePassword;
