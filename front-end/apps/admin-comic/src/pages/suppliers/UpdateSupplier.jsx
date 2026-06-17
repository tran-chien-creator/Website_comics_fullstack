import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import SuppliersAPI from "../../api/suppliers-api/SuppliersAPI";

function UpdateSuppliers() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState("active");
  const [note, setNote] = useState("");
  const [code, setCode] = useState("");
  const [createdAt, setCreatedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  /* ───────── Fetch chi tiết nhà cung cấp ───────── */

  useEffect(() => {
    const fetchSupplier = async () => {
      try {
        setLoading(true);
        const res = await SuppliersAPI.getById(id);
        const s = res.data;

        setName(s.name ?? "");
        setEmail(s.email ?? "");
        setPhone(s.phone ?? "");
        setAddress(s.address ?? "");
        setStatus(s.status ?? "active");
        setNote(s.note ?? "");
        setCode(s.code ?? "");
        setCreatedAt(
          s.createdAt ? new Date(s.createdAt).toLocaleDateString("vi-VN") : "",
        );
      } catch (error) {
        console.error(error);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    fetchSupplier();
  }, [id]);

  /* ───────── Submit ───────── */

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await SuppliersAPI.update(id, {
        name,
        email,
        phone,
        address,
        status,
        note,
      });
      toast.success("Cập nhật nhà cung cấp thành công!");
      navigate("/suppliers/list");
    } catch (error) {
      const message = error.response?.data?.message || "Cập nhật thất bại!";
      toast.error(message);
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  /* ───────── Loading ───────── */

  if (loading) {
    return (
      <>
        <AdminBreadcrumb
          items={[
            { label: "Danh sách nhà cung cấp", to: "/suppliers/list" },
            { label: "Cập nhật nhà cung cấp" },
          ]}
        />
        <div className="flex justify-center items-center py-24 text-slate-400 text-sm">
          Đang tải dữ liệu...
        </div>
      </>
    );
  }

  /* ───────── Not found ───────── */

  if (notFound) {
    return (
      <>
        <AdminBreadcrumb
          items={[
            { label: "Danh sách nhà cung cấp", to: "/suppliers/list" },
            { label: "Cập nhật nhà cung cấp" },
          ]}
        />
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <p className="text-base font-medium">Không tìm thấy nhà cung cấp</p>
          <Link
            to="/suppliers/list"
            className="mt-4 text-sm text-indigo-600 hover:underline"
          >
            Quay lại danh sách
          </Link>
        </div>
      </>
    );
  }

  /* ───────── Render ───────── */

  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Danh sách nhà cung cấp", to: "/suppliers/list" },
          { label: "Cập nhật nhà cung cấp" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        {/* LEFT */}
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-6">Cập nhật nhà cung cấp</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Mã nhà cung cấp — chỉ đọc */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Mã nhà cung cấp
              </label>
              <input
                type="text"
                value={code}
                readOnly
                className="w-full border rounded-lg px-4 py-2 text-sm bg-slate-50 text-slate-400 cursor-not-allowed"
              />
            </div>

            {/* Tên nhà cung cấp */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Tên nhà cung cấp <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                required
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
                required
              />
            </div>

            {/* Số điện thoại */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Số điện thoại
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            {/* Địa chỉ */}
            <div>
              <label className="block text-sm font-medium mb-1">Địa chỉ</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            {/* Ngày tạo — chỉ đọc */}
            <div>
              <label className="block text-sm font-medium mb-1">Ngày tạo</label>
              <input
                type="text"
                value={createdAt}
                readOnly
                className="w-full border rounded-lg px-4 py-2 text-sm bg-slate-50 text-slate-400 cursor-not-allowed"
              />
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
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </form>
        </div>

        {/* RIGHT */}
        <div className="col-span-4 space-y-6">
          <div className="sticky top-6 space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="font-semibold mb-4 text-gray-700">Hành động</h3>
              <div className="flex gap-3">
                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  className="flex-1 flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white py-2.5 rounded-lg text-sm font-medium"
                >
                  {saving ? "Đang lưu..." : "Lưu thay đổi"}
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
      </div>
    </>
  );
}

export default UpdateSuppliers;
