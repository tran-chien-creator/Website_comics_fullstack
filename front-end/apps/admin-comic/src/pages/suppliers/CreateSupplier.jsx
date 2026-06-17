import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import SuppliersAPI from "../../api/suppliers-api/SuppliersAPI";

function CreateSuppliers() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState("active");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState({});

  const validate = () => {
    let newErrors = {};

    // NAME
    if (!name.trim()) {
      newErrors.name = "Tên nhà cung cấp không được để trống";
    }

    // EMAIL
    if (!email.trim()) {
      newErrors.email = "Email không được để trống";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Email không hợp lệ";
    }

    // PHONE
    if (!phone.trim()) {
      newErrors.phone = "Số điện thoại không được để trống";
    } else if (!/^[0-9]{9,11}$/.test(phone)) {
      newErrors.phone = "Số điện thoại phải từ 9 đến 11 chữ số";
    }

    // ADDRESS
    if (!address.trim()) {
      newErrors.address = "Địa chỉ không được để trống";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      setLoading(true);

      const newSupplier = { name, email, phone, address, status, note };

      await SuppliersAPI.create(newSupplier);

      toast.success("Thêm nhà cung cấp thành công!");
      navigate("/suppliers/list");
    } catch (error) {
      const message =
        error.response?.data?.message || "Thêm nhà cung cấp thất bại!";

      setErrors({
        name: message,
      });

      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Danh sách nhà cung cấp", to: "/suppliers/list" },
          { label: "Thêm nhà cung cấp" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        {/* LEFT */}
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-6">Thông tin nhà cung cấp</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Tên nhà cung cấp */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Tên nhà cung cấp <span className="text-red-500">*</span>
              </label>

              <input
                type="text"
                placeholder="NXB Kim Đồng"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors((prev) => ({ ...prev, name: "" }));
                }}
                className={`w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                  errors.name
                    ? "border-red-500 focus:ring-red-200"
                    : "focus:ring-indigo-200"
                }`}
              />

              {errors.name && (
                <p className="text-red-500 text-sm mt-1">{errors.name}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Email <span className="text-red-500">*</span>
              </label>

              <input
                type="email"
                placeholder="contact@nxb.vn"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((prev) => ({ ...prev, email: "" }));
                }}
                className={`w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                  errors.email
                    ? "border-red-500 focus:ring-red-200"
                    : "focus:ring-indigo-200"
                }`}
              />

              {errors.email && (
                <p className="text-red-500 text-sm mt-1">{errors.email}</p>
              )}
            </div>

            {/* Số điện thoại */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Số điện thoại
              </label>

              <input
                type="tel"
                placeholder="0901234567"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setErrors((prev) => ({ ...prev, phone: "" }));
                }}
                className={`w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                  errors.phone
                    ? "border-red-500 focus:ring-red-200"
                    : "focus:ring-indigo-200"
                }`}
              />

              {errors.phone && (
                <p className="text-red-500 text-sm mt-1">{errors.phone}</p>
              )}
            </div>

            {/* Địa chỉ */}
            <div>
              <label className="block text-sm font-medium mb-1">Địa chỉ</label>

              <input
                type="text"
                placeholder="Hà Nội"
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  setErrors((prev) => ({ ...prev, address: "" }));
                }}
                className={`w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 ${
                  errors.address
                    ? "border-red-500 focus:ring-red-200"
                    : "focus:ring-indigo-200"
                }`}
              />

              {errors.address && (
                <p className="text-red-500 text-sm mt-1">{errors.address}</p>
              )}
            </div>

            {/* Trạng thái */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Trạng thái
              </label>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                <option value="active">Đang hợp tác</option>
                <option value="pause">Tạm ngừng hợp tác</option>
                <option value="stop">Ngừng hợp tác</option>
              </select>
            </div>

            {/* Ghi chú */}
            <div>
              <label className="block text-sm font-medium mb-1">Ghi chú</label>

              <textarea
                rows={3}
                placeholder="Ghi chú thêm về nhà cung cấp..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </form>
        </div>

        {/* RIGHT */}
        <div className="col-span-4 space-y-6">
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h3 className="font-semibold mb-4 text-gray-700">Hành động</h3>

            <div className="flex gap-3">
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white py-2.5 rounded-lg text-sm font-medium"
              >
                {loading ? "Đang lưu..." : "Thêm mới"}
              </button>

              <Link
                to="/suppliers/list"
                className="flex-1 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium border"
              >
                Quay lại
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default CreateSuppliers;
