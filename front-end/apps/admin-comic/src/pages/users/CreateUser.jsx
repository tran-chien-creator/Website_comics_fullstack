import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import UsersAPI from "../../api/content-comics-api/UsersAPI";

function CreateUser() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("user");
  const [avatar, setAvatar] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatar(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();
      formData.append("email", email);
      formData.append("username", username);
      formData.append("fullName", fullName);
      formData.append("password", password);
      formData.append("address", address);
      formData.append("phone", phone);
      formData.append("role", role);
      if (avatar) {
        formData.append("avatar", avatar);
      }

      await UsersAPI.create(formData);

      toast.success("Tạo người dùng thành công!");
      navigate("/users/list");
    } catch (error) {
      const message =
        error.response?.data?.message || "Tạo người dùng thất bại";
      toast.error(message);
      console.error("Create user error:", error);
    }
  };

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb
        items={[
          { label: "Danh sách người dùng", to: "/users/list" },
          { label: "Thêm người dùng" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        {/* LEFT */}
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-6">Thêm người dùng mới</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                placeholder="Ví dụ: user@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            {/* Tên người dùng */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Tên người dùng <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Ví dụ: johndoe"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            {/* Họ tên */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Họ tên <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Ví dụ: Nguyễn Văn A"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            {/* Mật khẩu */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Mật khẩu <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Nhập mật khẩu..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full border rounded-lg px-4 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    // Eye-off icon
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                      />
                    </svg>
                  ) : (
                    // Eye icon
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                      />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Địa chỉ */}
            <div>
              <label className="block text-sm font-medium mb-1">Địa chỉ</label>
              <input
                type="text"
                placeholder="Ví dụ: 123 Nguyễn Huệ, Q.1, TP.HCM"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            {/* Số điện thoại */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Số điện thoại
              </label>
              <input
                type="tel"
                placeholder="Ví dụ: 0901234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            {/* Vai trò */}
            <div>
              <label className="block text-sm font-medium mb-1">Vai trò</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                <option value="user">Người dùng</option>
                <option value="admin">Quản trị viên</option>
              </select>
            </div>
          </form>
        </div>

        {/* RIGHT */}
        <div className="col-span-4">
          <div className="sticky top-6 space-y-6">
            {/* Xuất bản */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="font-semibold mb-4 text-gray-700">Xuất bản</h3>
              <div className="flex gap-3">
                <button
                  onClick={handleSubmit}
                  className="flex-1 flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-medium"
                >
                  Thêm mới
                </button>
                <Link
                  to="/users/list"
                  className="flex-1 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium border"
                >
                  Quay lại
                </Link>
              </div>
            </div>

            {/* Ảnh đại diện */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="font-semibold mb-4 text-gray-700">Ảnh đại diện</h3>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="mb-4 text-sm w-full"
              />
              <div className="border-2 border-dashed rounded-lg h-48 flex items-center justify-center bg-gray-50 overflow-hidden">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="avatar preview"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="text-gray-400 text-sm">Preview ảnh</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CreateUser;
