import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";

/* ───────────── STATUS CONFIG ───────────── */

const STATUS_CONFIG = {
  pending: { label: "Chờ duyệt" },
  approved: { label: "Đã duyệt" },
  imported: { label: "Đang nhập kho" },
  completed: { label: "Hoàn thành" },
  canceled: { label: "Hủy" },
};

const suppliers = ["NXB Kim Đồng", "NXB Trẻ", "NXB Tổng Hợp", "Fahasa"];

const formatNumber = (val) => {
  if (!val) return "";
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

const parseNumber = (val) => {
  return val.replace(/\./g, "");
};

// Fake data
const mockImports = {
  1: {
    thumbnail: "https://picsum.photos/60/80?1",
    comicName: "One Piece Tập 1",
    supplier: "NXB Kim Đồng",
    quantity: "50",
    price: "20000",
    date: "2026-03-01",
    status: "pending",
    note: "",
  },
  2: {
    thumbnail: "https://picsum.photos/60/80?2",
    comicName: "Naruto Tập 5",
    supplier: "NXB Trẻ",
    quantity: "30",
    price: "18000",
    date: "2026-03-02",
    status: "approved",
    note: "Ưu tiên nhập sớm",
  },
};

function UpdateImport() {
  const { id } = useParams();
  const navigate = useNavigate();

  const existing = mockImports[id] || {};

  const [comicName, setComicName] = useState(existing.comicName || "");
  const [supplier, setSupplier] = useState(existing.supplier || "");
  const [quantity, setQuantity] = useState(existing.quantity || "");
  const [price, setPrice] = useState(existing.price || "");
  const [date, setDate] = useState(existing.date || "");
  const [status, setStatus] = useState(existing.status || "pending");
  const [note, setNote] = useState(existing.note || "");
  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(
    existing.thumbnail || null,
  );

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setThumbnail(file);
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const updatedImport = {
      id,
      thumbnail,
      comicName,
      supplier,
      quantity: Number(parseNumber(quantity)),
      price: Number(parseNumber(price)),
      date,
      status,
      note,
    };

    console.log("Import updated:", updatedImport);
    toast.success("Cập nhật đơn nhập hàng thành công!");
    navigate("/stocks/list_imports");
  };

  return (
    <div className="bg-slate-100">
      {/* Breadcrumb */}
      <AdminBreadcrumb
        items={[
          { label: "Danh sách đơn nhập", to: "/stocks/list_imports" },
          { label: "Cập nhật đơn nhập" },
        ]}
      />

      {/* GRID */}
      <div className="grid grid-cols-12 gap-6">
        {/* LEFT */}
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-6">Cập nhật đơn nhập</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* ID */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ID
              </label>
              <input
                type="text"
                value={id}
                disabled
                className="w-full border border-gray-300 rounded-lg px-4 py-2 bg-slate-100 text-slate-400 cursor-not-allowed"
              />
            </div>

            {/* Tên truyện */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tên truyện *
              </label>
              <input
                type="text"
                value={comicName}
                onChange={(e) => setComicName(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200"
                required
              />
            </div>

            {/* Nhà cung cấp */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nhà cung cấp
              </label>
              <select
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200"
                required
              >
                <option value="">-- Chọn nhà cung cấp --</option>
                {suppliers.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Số lượng */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Số lượng nhập
              </label>
              <input
                type="text"
                value={formatNumber(quantity)}
                onChange={(e) => setQuantity(parseNumber(e.target.value))}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200"
                required
              />
            </div>
            {/* Giá nhập */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Giá nhập (VND)
              </label>
              <input
                type="text"
                value={formatNumber(price)}
                onChange={(e) => setPrice(parseNumber(e.target.value))}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200"
                required
              />
            </div>
            {/* Ngày nhập */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ngày nhập
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200"
                required
              />
            </div>

            {/* Trạng thái */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trạng thái
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
                  <option key={key} value={key}>
                    {cfg.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Ghi chú */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ghi chú
              </label>
              <textarea
                rows="4"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nhập ghi chú nếu có..."
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none"
              />
            </div>
          </form>
        </div>

        {/* RIGHT */}
        <div className="col-span-4">
          <div className="sticky top-6 space-y-6">
            {/* Publish */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="font-semibold mb-4 text-gray-700">Hành động</h3>
              <div className="flex gap-3">
                <button
                  onClick={handleSubmit}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm"
                >
                  Lưu thay đổi
                </button>
                <Link
                  to="/stocks/list_imports"
                  className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg border text-sm"
                >
                  Quay lại
                </Link>
              </div>
            </div>

            {/* Upload Thumbnail */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="font-semibold mb-4 text-gray-700">Hình ảnh</h3>
              <input
                type="file"
                accept="image/*"
                onChange={handleThumbnailChange}
                className="mb-4 text-sm"
              />
              <div className="border-2 border-dashed rounded-lg h-48 flex items-center justify-center bg-gray-50 overflow-hidden">
                {thumbnailPreview ? (
                  <img
                    src={thumbnailPreview}
                    alt="preview"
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

export default UpdateImport;
