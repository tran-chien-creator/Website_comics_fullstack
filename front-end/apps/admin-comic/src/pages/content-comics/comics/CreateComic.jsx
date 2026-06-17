import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import AdminBreadcrumb from "../../../components/AdminBreadcrumb";
import ImportComics from "./ImportComics";

import SuppliersAPI from "../../../api/suppliers-api/SuppliersAPI";
import ComicsAPI from "../../../api/content-comics-api/ComicsAPI";
import CategoriesAPI from "../../../api/content-comics-api/CategoriesAPI";
import GenresAPI from "../../../api/content-comics-api/GenresAPI";
import ImportsAPI from "../../../api/content-comics-api/ImportsAPI";
import { resolveMediaUrl } from "../../../utils/mediaUrl";

/* format number */
const formatNumber = (val) => {
  if (!val) return "";
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

const parseNumber = (val) => val.replace(/\./g, "");

function CreateComic() {
  const navigate = useNavigate();
  const location = useLocation();

  const [saving, setSaving] = useState(false);
  const [mode, setMode] = useState("single"); // 'single' | 'import'
  const importId = location.state?.fromImportId;

  /* form state */

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [genres, setGenres] = useState([]);
  const [supplier, setSupplier] = useState("");

  const [publisher, setPublisher] = useState("");
  const [author, setAuthor] = useState("");

  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [pages, setPages] = useState("");

  const [age, setAge] = useState("");
  const [language, setLanguage] = useState("");
  const [size, setSize] = useState("");
  const [weight, setWeight] = useState("");

  const [format, setFormat] = useState("");
  const [status, setStatus] = useState("selling");

  const [description, setDescription] = useState("");

  const [thumbnail, setThumbnail] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [prefilledOnce, setPrefilledOnce] = useState(false);

  /* options */

  const [categoryOptions, setCategoryOptions] = useState([]);
  const [genreOptions, setGenreOptions] = useState([]);
  const [supplierOptions, setSupplierOptions] = useState([]);

  const [loadingOptions, setLoadingOptions] = useState(true);

  /* fetch options */

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoadingOptions(true);

        const [catRes, genreRes, supRes] = await Promise.all([
          CategoriesAPI.getAll(),
          GenresAPI.getAll(),
          SuppliersAPI.getAll(),
        ]);

        setCategoryOptions(catRes.data);
        setGenreOptions(genreRes.data);

        setSupplierOptions(
          supRes.data.filter((sup) => sup.status === "active"),
        );
      } catch (error) {
        toast.error("Không thể tải dữ liệu!");
        console.error(error);
      } finally {
        setLoadingOptions(false);
      }
    };

    fetchOptions();
  }, []);

  // Prefill từ nút "Thêm truyện" ở ListImports
  useEffect(() => {
    if (loadingOptions || prefilledOnce) return;
    const draft = location.state?.importDraft;
    if (!draft) return;

    const draftName = String(draft.name || "").trim();
    const draftCategory = String(draft.category || "").trim();
    const draftSupplier = String(draft.supplier || "").trim();
    const draftGenres = Array.isArray(draft.genres) ? draft.genres : [];

    if (draftName) setName(draftName);

    // category: nhận cả id hoặc tên
    if (draftCategory) {
      const byId = categoryOptions.find((c) => String(c._id) === draftCategory);
      const byName = categoryOptions.find(
        (c) =>
          String(c.name || "").toLowerCase() === draftCategory.toLowerCase(),
      );
      setCategory((byId || byName)?._id || "");
    }

    // supplier: nhận cả id hoặc tên
    if (draftSupplier) {
      const byId = supplierOptions.find((s) => String(s._id) === draftSupplier);
      const byName = supplierOptions.find(
        (s) =>
          String(s.name || "").toLowerCase() === draftSupplier.toLowerCase(),
      );
      setSupplier((byId || byName)?._id || "");
    }

    // genres: nhận cả id hoặc tên
    const mappedGenres = draftGenres
      .map((g) => {
        const raw = String(g || "").trim();
        const byId = genreOptions.find((x) => String(x._id) === raw);
        if (byId) return String(byId._id);
        const byName = genreOptions.find(
          (x) => String(x.name || "").toLowerCase() === raw.toLowerCase(),
        );
        return byName ? String(byName._id) : "";
      })
      .filter(Boolean);
    if (mappedGenres.length) setGenres(mappedGenres);

    setPublisher(String(draft.publisher || "").trim());
    setAuthor(String(draft.author || "").trim());
    setStock(String(location.state?.importQuantity || ""));
    setPages(String(draft.pages || ""));
    setAge(String(draft.age || "").trim());
    setLanguage(String(draft.language || "").trim());
    setSize(String(draft.size || "").trim());
    setWeight(String(draft.weight || "").trim());
    setFormat(String(draft.format || "").trim());
    setDescription(String(draft.description || "").trim());

    // Theo yêu cầu: không tự fill giá
    setPrice("");

    if (draft.thumbnail) {
      const imageUrl = resolveMediaUrl(draft.thumbnail);

      setThumbnailPreview(imageUrl);

      fetch(imageUrl)
        .then((res) => res.blob())
        .then((blob) => {
          const file = new File([blob], "thumbnail.jpg", {
            type: blob.type,
          });
          setThumbnail(file);
        })
        .catch(() => {
          console.log("Không convert được ảnh");
        });
    }

    setPrefilledOnce(true);
  }, [
    loadingOptions,
    prefilledOnce,
    location.state,
    categoryOptions,
    genreOptions,
    supplierOptions,
  ]);

  /* thumbnail */

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    setThumbnail(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  /* toggle genre */

  const toggleGenre = (id) => {
    setGenres((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id],
    );
  };

  /* submit */

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const formData = new FormData();

      formData.append("name", name);
      formData.append("category", category);
      formData.append("supplier", supplier);

      formData.append("publisher", publisher);
      formData.append("author", author);

      formData.append("price", price);
      formData.append("stock", stock);
      formData.append("pages", pages);

      formData.append("age", age);
      formData.append("language", language);
      formData.append("size", size);
      formData.append("weight", weight);

      formData.append("format", format);
      formData.append("status", status);

      formData.append("description", description);

      genres.forEach((g) => {
        formData.append("genres[]", g);
      });

      if (thumbnail) {
        formData.append("thumbnail", thumbnail);
      }

      const res = await ComicsAPI.create(formData);

      console.log("CREATE COMIC RESPONSE:", res.data);

      const newComicId = res.data?._id;

      if (importId && newComicId) {
        await ImportsAPI.markCreated(importId, newComicId);
      }
      toast.success("Thêm truyện thành công!");

      navigate("/content-comics/comics");
    } catch (error) {
      toast.error("Thêm truyện thất bại!");
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb
        items={[
          { label: "Danh sách truyện", to: "/content-comics/comics" },
          { label: "Thêm truyện" },
        ]}
      />
      <div className="px-6 pt-4">
        <div className="flex items-center gap-2 bg-slate-100 rounded-lg p-1 w-max">
          <button
            type="button"
            onClick={() => setMode("single")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              mode === "single"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Thêm truyện
          </button>
          <button
            type="button"
            onClick={() => setMode("import")}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-150 ${
              mode === "import"
                ? "bg-white text-indigo-600 shadow-sm"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Import truyện hàng loạt
          </button>
        </div>
      </div>

      {mode === "single" ? (
        <div className="grid grid-cols-12 gap-6">
          {/* LEFT */}

          <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
            <h2 className="text-lg font-semibold mb-6">Thêm truyện mới</h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* name */}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Tên truyện *
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

              {/* category */}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Danh mục
                </label>

                {loadingOptions ? (
                  <div className="border rounded-lg px-4 py-2 text-sm text-slate-400">
                    Đang tải...
                  </div>
                ) : (
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border rounded-lg px-4 py-2"
                  >
                    <option value="">-- Chọn danh mục --</option>

                    {categoryOptions.map((cat) => (
                      <option key={cat._id} value={cat._id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* genres */}
              <div>
                <label className="block text-sm font-medium mb-1">
                  Thể loại
                </label>

                {loadingOptions ? (
                  <div className="border rounded-lg px-4 py-3 text-sm text-slate-400">
                    Đang tải...
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2 border rounded-lg px-4 py-3">
                      {genreOptions.map((g) => (
                        <button
                          key={g._id}
                          type="button"
                          onClick={() => toggleGenre(g._id)}
                          className={`px-3 py-1 rounded-full text-sm border ${
                            genres.includes(g._id)
                              ? "bg-blue-600 text-white border-blue-600"
                              : "bg-white border-gray-300"
                          }`}
                        >
                          {g.name}
                        </button>
                      ))}
                    </div>

                    {/* Đã chọn */}
                    {genres.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-slate-500 mb-1">Đã chọn:</p>
                        <div className="flex flex-wrap gap-2">
                          {genreOptions
                            .filter((g) => genres.includes(g._id))
                            .map((g) => (
                              <span
                                key={g._id}
                                className="flex items-center gap-1 px-3 py-1 rounded-full text-sm bg-blue-50 text-blue-700 border border-blue-200"
                              >
                                {g.name}
                                <button
                                  type="button"
                                  onClick={() => toggleGenre(g._id)}
                                  className="hover:text-red-500 font-bold leading-none"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* supplier */}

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

                  {supplierOptions.map((sup) => (
                    <option key={sup._id} value={sup._id}>
                      {sup.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* publisher */}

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

              {/* author */}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Tác giả
                </label>

                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

              {/* price */}

              <div>
                <label className="block text-sm font-medium mb-1">Giá</label>

                <input
                  type="text"
                  value={formatNumber(price)}
                  onChange={(e) => setPrice(parseNumber(e.target.value))}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

              {/* stock */}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Số lượng
                </label>

                <input
                  type="text"
                  value={formatNumber(stock)}
                  onChange={(e) => setStock(parseNumber(e.target.value))}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

              {/* pages */}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Số trang
                </label>

                <input
                  type="text"
                  value={formatNumber(pages)}
                  onChange={(e) => setPages(parseNumber(e.target.value))}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

              {/* age */}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Độ tuổi
                </label>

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

              {/* language */}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Ngôn ngữ
                </label>

                <input
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

              {/* size */}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Kích thước
                </label>

                <input
                  type="text"
                  value={size}
                  onChange={(e) => setSize(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

              {/* weight */}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Trọng lượng
                </label>

                <input
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

              {/* format */}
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
              {/* status */}

              <div>
                <label className="block text-sm font-medium mb-1">
                  Trạng thái
                </label>

                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2"
                >
                  <option value="selling">Đang bán</option>
                  <option value="out_of_stock">Hết hàng</option>
                  <option value="hidden">Ẩn</option>
                </select>
              </div>

              {/* description */}

              <div>
                <label className="block text-sm font-medium mb-1">Mô tả</label>

                <textarea
                  rows="4"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>
            </form>
          </div>

          {/* RIGHT */}

          <div className="col-span-4">
            <div className="sticky top-6 space-y-6">
              {/* ACTION */}

              <div className="bg-white rounded-xl shadow-sm p-5">
                <h3 className="font-semibold mb-4 text-gray-700">Hành động</h3>

                <div className="flex gap-3">
                  <button
                    onClick={handleSubmit}
                    disabled={saving}
                    className="flex-1 flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-2.5 rounded-lg text-sm font-medium"
                  >
                    {saving ? "Đang lưu..." : "Lưu dữ liệu"}
                  </button>

                  <Link
                    to="/content-comics/comics"
                    className="flex-1 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium border"
                  >
                    Quay lại
                  </Link>
                </div>
              </div>

              {/* THUMBNAIL */}

              <div className="bg-white rounded-xl shadow-sm p-5">
                <h3 className="font-semibold mb-4 text-gray-700">Ảnh truyện</h3>

                <input
                  type="file"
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
      ) : (
        <div className="px-4">
          <ImportComics hideBreadcrumb={true} />
        </div>
      )}
    </div>
  );
}

export default CreateComic;
