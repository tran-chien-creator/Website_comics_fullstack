import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import CategoriesAPI from "../../api/content-comics-api/CategoriesAPI.js";
import GenresAPI from "../../api/content-comics-api/GenresAPI.js";
import ImportsAPI from "../../api/content-comics-api/ImportsAPI.js";
import SuppliersAPI from "../../api/suppliers-api/SuppliersAPI.js";

const formatNumber = (val) => {
  if (!val) return "";
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

const parseNumber = (val) => {
  return val.replace(/\./g, "");
};

// const generateSlug = (text) => {
//   return text
//     .toLowerCase()
//     .normalize("NFD")
//     .replace(/[\u0300-\u036f]/g, "")
//     .replace(/đ/g, "d")
//     .replace(/[^\w\s-]/g, "")
//     .trim()
//     .replace(/\s+/g, "-");
// };

function CreateImport() {
  const navigate = useNavigate();
  const [categoriesList, setCategoriesList] = useState([]);
  const [genresList, setGenresList] = useState([]);
  const [suppliersList, setSuppliersList] = useState([]);
  const formRef = useRef(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [genres, setGenres] = useState([]);

  const [publisher, setPublisher] = useState("");
  const [supplier, setSupplier] = useState("");

  const [importPrice, setImportPrice] = useState("");
  const [importQuantity, setImportQuantity] = useState("");

  const [importDate, setImportDate] = useState("");

  const [pages, setPages] = useState("");
  const [author, setAuthor] = useState("");
  const [age, setAge] = useState("");
  const [weight, setWeight] = useState("");
  const [format, setFormat] = useState("");
  const [language, setLanguage] = useState("");
  const [size, setSize] = useState("");

  const [description, setDescription] = useState("");
  const [note, setNote] = useState("");

  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);

  const [status] = useState("Chờ duyệt");

  const [errors, setErrors] = useState({});

  // Fetch dữ liệu
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catRes, genRes, supRes] = await Promise.all([
          CategoriesAPI.getAll(),
          GenresAPI.getAll(),
          SuppliersAPI.getAll(),
        ]);
        setCategoriesList(catRes.data || []);
        setGenresList(genRes.data || []);
        setSuppliersList(supRes.data || []);
      } catch (error) {
        console.error("Lỗi fetch dữ liệu:", error);
        toast.error("Không thể tải danh mục hoặc thể loại");
      }
    };
    fetchData();
  }, []);

  // Revoke object URL khi unmount
  useEffect(() => {
    return () => {
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
    };
  }, [thumbnailPreview]);

  const handleNameChange = (e) => {
    const value = e.target.value;
    setName(value);
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (thumbnailPreview) URL.revokeObjectURL(thumbnailPreview);
      setThumbnail(file);
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  const toggleGenre = (g) => {
    setGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g],
    );
  };

  const validate = () => {
    const newErrors = {};
    if (!name.trim()) newErrors.name = "Vui lòng nhập tên truyện.";
    if (!importPrice) newErrors.importPrice = "Vui lòng nhập giá nhập.";
    if (!importQuantity) newErrors.importQuantity = "Vui lòng nhập số lượng.";
    if (!importDate) newErrors.importDate = "Vui lòng chọn ngày nhập.";
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc.");
      return;
    }

    try {
      const formData = new FormData();

      // Thông tin đơn nhập
      formData.append("importType", "new");
      formData.append("quantity", importQuantity);
      formData.append("importPrice", importPrice);
      formData.append("importDate", importDate);
      formData.append("note", note || "");
      formData.append("status", "pending");

      // Gửi dữ liệu comic theo dạng backend đang nhận (field phẳng)
      formData.append("name", name.trim());
      formData.append("category", category);
      formData.append("supplier", supplier);
      formData.append("publisher", publisher);
      formData.append("author", author);
      formData.append("pages", pages || 0);
      formData.append("age", age);
      formData.append("language", language);
      formData.append("size", size);
      formData.append("weight", weight);
      formData.append("format", format);
      formData.append("description", description);

      // Genres (array)
      genres.forEach((g, index) => {
        formData.append(`genres[${index}]`, g);
      });

      // Ảnh thumbnail
      if (thumbnail) {
        formData.append("thumbnail", thumbnail);
      }

      console.log("FormData gửi đi:");
      for (let pair of formData.entries()) {
        console.log(pair[0], pair[1]);
      }

      const response = await ImportsAPI.create(formData);

      if (response.data) {
        toast.success("Tạo comic mới và đơn nhập kho thành công!");
        navigate("/stocks/list_imports");
      }
    } catch (error) {
      console.error("Submit Error:", error);

      const errorMsg =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Lỗi khi tạo đơn nhập";

      toast.error(errorMsg);

      if (error.response?.data) {
        console.error("Backend error details:", error.response.data);
      }
    }
  };

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb
        items={[
          { label: "Danh sách đơn nhập", to: "/stocks/list_imports" },
          { label: "Tạo đơn nhập" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        {/* LEFT */}
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-6">Tạo đơn nhập</h2>

          <form
            id="create-import-form"
            ref={formRef}
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            {/* Tên truyện */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Tên truyện <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={handleNameChange}
                className={`w-full border rounded-lg px-4 py-2 ${errors.name ? "border-red-500" : ""}`}
              />
              {errors.name && (
                <p className="text-red-500 text-xs mt-1">{errors.name}</p>
              )}
            </div>

            {/* Danh mục */}
            <div>
              <label className="block text-sm font-medium mb-1">Danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              >
                <option value="">-- Chọn danh mục --</option>
                {categoriesList.map((cat) => (
                  <option key={cat._id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Thể loại */}
            <div>
              <label className="block text-sm font-medium mb-1">Thể loại</label>
              <div className="flex flex-wrap gap-2 border rounded-lg px-4 py-3">
                {genresList.map((g) => (
                  <button
                    key={g._id}
                    type="button"
                    onClick={() => toggleGenre(g.name)}
                    className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                      genres.includes(g.name)
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-gray-600 border-gray-300 hover:border-blue-400"
                    }`}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
              {genres.length > 0 && (
                <p className="text-xs text-gray-400 mt-1">
                  Đã chọn: {genres.join(", ")}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Nhà xuất bản
              </label>
              <input
                type="text"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Nhà cung cấp */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Nhà cung cấp
              </label>
              <select
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              >
                <option value="">-- Chọn nhà cung cấp --</option>
                {suppliersList.map((sup) => (
                  <option key={sup._id} value={sup.name}>
                    {sup.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Tác giả</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Số trang</label>
              <input
                type="text"
                value={formatNumber(pages)}
                onChange={(e) => setPages(parseNumber(e.target.value))}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Độ tuổi</label>
              <select
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              >
                <option value="">-- Chọn độ tuổi --</option>
                <option value="6-11">Nhi đồng (6 - 11 tuổi)</option>
                <option value="11-15">Thiếu niên (11 - 15 tuổi)</option>
                <option value="15-18">Tuổi mới lớn (15 - 18 tuổi)</option>
                <option value="18+">Tuổi trưởng thành (Trên 18 tuổi)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Ngôn ngữ</label>
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Kích thước
              </label>
              <input
                type="text"
                placeholder="VD: 13 x 18 cm"
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Trọng lượng
              </label>
              <input
                type="text"
                placeholder="VD: 250 g"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Giá nhập */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Giá nhập (VND) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formatNumber(importPrice)}
                onChange={(e) => setImportPrice(parseNumber(e.target.value))}
                className={`w-full border rounded-lg px-4 py-2 ${errors.importPrice ? "border-red-500" : ""}`}
              />
              {errors.importPrice && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.importPrice}
                </p>
              )}
            </div>

            {/* Số lượng nhập */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Số lượng nhập <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formatNumber(importQuantity)}
                onChange={(e) => setImportQuantity(parseNumber(e.target.value))}
                className={`w-full border rounded-lg px-4 py-2 ${errors.importQuantity ? "border-red-500" : ""}`}
              />
              {errors.importQuantity && (
                <p className="text-red-500 text-xs mt-1">
                  {errors.importQuantity}
                </p>
              )}
            </div>

            {/* Ngày nhập */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Ngày nhập <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={importDate}
                onChange={(e) => setImportDate(e.target.value)}
                className={`w-full border rounded-lg px-4 py-2 ${errors.importDate ? "border-red-500" : ""}`}
              />
              {errors.importDate && (
                <p className="text-red-500 text-xs mt-1">{errors.importDate}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Trạng thái
              </label>
              <input
                type="text"
                value={status}
                readOnly
                className="w-full border rounded-lg px-4 py-2 bg-gray-100 text-gray-500 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Định dạng
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              >
                <option value="">-- Chọn định dạng bìa --</option>
                <option value="bia-cung">Bìa cứng</option>
                <option value="bia-mem">Bìa mềm</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Mô tả</label>
              <textarea
                rows="4"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Ghi chú</label>
              <textarea
                rows="3"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>
          </form>
        </div>

        {/* RIGHT */}
        <div className="col-span-4">
          <div className="sticky top-6 space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="font-semibold mb-4 text-gray-700">Hành động</h3>
              <div className="flex gap-3">
                <button
                  type="submit"
                  form="create-import-form"
                  className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm"
                >
                  Lưu dữ liệu
                </button>

                <Link
                  to="/stocks/list_imports"
                  className="flex-1 text-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg border"
                >
                  Quay lại
                </Link>
              </div>
            </div>

            {/* Ảnh truyện */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="font-semibold mb-4 text-gray-700">Ảnh truyện</h3>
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

export default CreateImport;
