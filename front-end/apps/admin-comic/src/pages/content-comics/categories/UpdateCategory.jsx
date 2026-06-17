import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import AdminBreadcrumb from "../../../components/AdminBreadcrumb";
import CategoriesAPI from "../../../api/content-comics-api/CategoriesAPI";

function UpdateCategory() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [status, setStatus] = useState("show");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  /* ───────── FETCH DATA ───────── */

  useEffect(() => {
    const fetchCategory = async () => {
      try {
        const res = await CategoriesAPI.getById(id);
        const cat = res.data;
        setName(cat.name || "");
        setDescription(cat.description || "");
        setStatus(cat.status ?? "show");
      } catch {
        toast.error("Không thể tải dữ liệu danh mục!");
        navigate("/content-comics/categories");
      } finally {
        setLoading(false);
      }
    };

    fetchCategory();
  }, [id, navigate]);

  /* ───────── SUBMIT ───────── */

  const handleSubmit = async (e) => {
    e?.preventDefault();

    if (!name.trim()) {
      toast.error("Vui lòng nhập tên danh mục!");
      return;
    }

    setSubmitting(true);
    try {
      await CategoriesAPI.update(id, { name, description, status });
      toast.success("Cập nhật danh mục truyện thành công!");
      navigate("/content-comics/categories");
      setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 100);
    } catch (error) {
      const message =
        error.response?.data?.message || "Cập nhật thất bại, vui lòng thử lại!";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  /* ───────── RENDER ───────── */

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        Đang tải dữ liệu...
      </div>
    );
  }

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb
        items={[
          { label: "Danh sách danh mục", to: "/content-comics/categories" },
          { label: "Cập nhật danh mục" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        {/* LEFT SIDE */}
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-6">Cập nhật danh mục</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Tên danh mục */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tên danh mục <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên danh mục..."
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                required
              />
            </div>

            {/* Trạng thái */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trạng thái <span className="text-red-500">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                <option value="show">Hiển thị</option>
                <option value="hide">Ẩn</option>
              </select>
            </div>

            {/* Mô tả */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mô tả danh mục
              </label>
              <textarea
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Nhập mô tả danh mục..."
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </form>
        </div>

        {/* RIGHT SIDE */}
        <div className="col-span-4 space-y-6">
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h3 className="font-semibold mb-4 text-gray-700">Hành động</h3>

            <div className="flex gap-3">
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex-1 flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-2.5 rounded-lg text-sm font-medium"
              >
                {submitting ? "Đang lưu..." : "Lưu thay đổi"}
              </button>

              <Link
                to="/content-comics/categories"
                className="flex-1 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium border"
              >
                Quay lại
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UpdateCategory;
