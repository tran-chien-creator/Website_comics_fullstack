import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import AdminBreadcrumb from "../../../components/AdminBreadcrumb";

function CreateBanner() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [status, setStatus] = useState(true);
  const [description, setDescription] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);

  // sau này lấy từ session login
  const createdBy = "Admin";

  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (file) {
      setImage(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const newBanner = {
      name,
      description,
      image,
      status,
      createdBy,
    };

    console.log("New banner:", newBanner);

    toast.success("Tạo banner thành công!");

    navigate("/banners");

    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 100);
  };

  return (
    <div className="bg-slate-100">
      {/* Breadcrumb */}
      <AdminBreadcrumb
        items={[
          { label: "Danh sách banner", to: "/banners" },
          { label: "Thêm banner" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        {/* LEFT SIDE */}
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-6">Thêm banner</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Tên banner */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tên banner <span className="text-red-500">*</span>
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                required
              />
            </div>

            {/* Người tạo */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Người tạo
              </label>

              <input
                type="text"
                value={createdBy}
                disabled
                className="w-full bg-gray-100 border border-gray-300 rounded-lg px-4 py-2 text-gray-500"
              />
            </div>

            {/* Trạng thái */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trạng thái <span className="text-red-500">*</span>
              </label>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value === "true")}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              >
                <option value="true">Hiển thị</option>
                <option value="false">Ẩn</option>
              </select>
            </div>

            {/* Mô tả */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Mô tả banner
              </label>

              <textarea
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>
          </form>
        </div>

        {/* RIGHT SIDE */}
        <div className="col-span-4 space-y-6">
          {/* Action */}
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h3 className="font-semibold mb-4 text-gray-700">Hành động</h3>

            <div className="flex gap-3">
              <button
                onClick={handleSubmit}
                className="flex-1 flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-medium"
              >
                Lưu dữ liệu
              </button>

              <Link
                to="/settings/banners"
                className="flex-1 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium border"
              >
                Quay lại
              </Link>
            </div>
          </div>

          {/* Upload Image */}
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h3 className="font-semibold mb-4 text-gray-700">
              Hình ảnh banner
            </h3>

            <input
              type="file"
              onChange={handleImageChange}
              className="mb-4 text-sm"
            />

            <div className="border-2 border-dashed rounded-lg h-40 flex items-center justify-center bg-gray-50 overflow-hidden">
              {preview ? (
                <img
                  src={preview}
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
  );
}

export default CreateBanner;
