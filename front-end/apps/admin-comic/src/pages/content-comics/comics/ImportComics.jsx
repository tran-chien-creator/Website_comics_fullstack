import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import AdminBreadcrumb from "../../../components/AdminBreadcrumb";
import ComicsAPI from "../../../api/content-comics-api/ComicsAPI";

const imageExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

const getExtension = (fileName) => {
  return fileName.substring(fileName.lastIndexOf(".")).toLowerCase();
};

function ImportComics({ hideBreadcrumb = false }) {
  const [excelFile, setExcelFile] = useState(null);
  const [imageFiles, setImageFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);

  const selectedExcelName = excelFile?.name || "Chưa chọn file Excel";
  const imageCount = imageFiles.length;

  const selectedImagesText = useMemo(
    () => imageFiles.map((file) => file.name).join(", "),
    [imageFiles],
  );

  const handleExcelChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const extension = getExtension(file.name);
    if (extension !== ".xlsx") {
      toast.error("Chỉ nhận file .xlsx.");
      event.target.value = null;
      setExcelFile(null);
      return;
    }

    setExcelFile(file);
  };

  const handleImagesChange = (event) => {
    const files = Array.from(event.target.files || []);
    const validFiles = [];
    const invalidFiles = [];

    files.forEach((file) => {
      const ext = getExtension(file.name);
      if (!imageExtensions.includes(ext)) {
        invalidFiles.push(file.name);
        return;
      }
      validFiles.push(file);
    });

    if (invalidFiles.length > 0) {
      toast.error(`Đã bỏ qua file không hợp lệ: ${invalidFiles.join(", ")}`);
    }

    const previews = validFiles.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));

    setImageFiles(validFiles);
    setPreviewUrls(previews);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!excelFile) {
      toast.error("Vui lòng chọn file Excel.");
      return;
    }

    if (imageFiles.length === 0) {
      toast.error("Vui lòng chọn ít nhất một file ảnh.");
      return;
    }

    const formData = new FormData();
    formData.append("file", excelFile);
    imageFiles.forEach((imageFile) => {
      formData.append("images", imageFile);
    });

    setLoading(true);
    setResult(null);
    setProgress(0);

    try {
      const response = await ComicsAPI.importBulk(formData, (event) => {
        if (!event.lengthComputable) return;
        setProgress(Math.round((event.loaded / event.total) * 100));
      });

      setResult(response.data);
      toast.success("Import hoàn tất.");
    } catch (error) {
      const errorMessage = error.response?.data?.message || "Import thất bại.";
      toast.error(errorMessage);
      setResult(
        error.response?.data || { successCount: 0, errorCount: 0, errors: [] },
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-100">
      {!hideBreadcrumb && (
        <AdminBreadcrumb
          items={[
            { label: "Danh sách truyện", to: "/content-comics/comics" },
            { label: "Import truyện hàng loạt" },
          ]}
        />
      )}

      <div className="grid grid-cols-12 gap-6 px-4">
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-xl font-semibold mb-4">
            Import truyện hàng loạt
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            Chọn 1 file Excel (.xlsx) và nhiều ảnh cùng lúc. Hệ thống sẽ tự
            upload, ghép ảnh theo cột{" "}
            <span className="font-semibold">image</span> và lưu vào MongoDB.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium">
                File Excel (.xlsx)
              </label>
              <input
                type="file"
                accept=".xlsx"
                onChange={handleExcelChange}
                className="block w-full text-sm text-slate-600"
              />
              <p className="text-sm text-slate-500">{selectedExcelName}</p>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium">
                Chọn ảnh (.jpg, .jpeg, .png, .webp, .gif)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.gif"
                multiple
                onChange={handleImagesChange}
                className="block w-full text-sm text-slate-600"
              />
              <p className="text-sm text-slate-500">
                Đã chọn: {imageCount} ảnh
              </p>
            </div>

            {previewUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {previewUrls.map((preview) => (
                  <div
                    key={preview.name}
                    className="rounded-lg border p-2 bg-slate-50"
                  >
                    <img
                      src={preview.url}
                      alt={preview.name}
                      className="h-24 w-full object-cover rounded-md"
                    />
                    <p className="mt-2 text-xs text-slate-600 truncate">
                      {preview.name}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-2 rounded-lg bg-slate-50 p-4 border border-slate-200">
              <p className="text-sm text-slate-600">Gợi ý định dạng:</p>
              <ul className="list-disc list-inside text-slate-500 text-sm">
                <li>title, author, categories, price, image, description</li>
                <li>image phải là tên file ảnh đã upload</li>
                <li>Ví dụ: naruto.jpg, onepiece.png, bleach.webp</li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? `Đang upload ${progress}%` : "Bắt đầu import"}
            </button>

            {loading && (
              <div className="w-full overflow-hidden rounded-full bg-slate-200 h-2 mt-2">
                <div
                  className="h-2 rounded-full bg-blue-600 transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </form>
        </div>

        <div className="col-span-12 xl:col-span-4 space-y-6">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h3 className="text-lg font-semibold mb-3">Kết quả import</h3>
            {result ? (
              <div className="space-y-3 text-sm text-slate-700">
                <div className="flex justify-between gap-3">
                  <span>Thành công:</span>
                  <span className="font-semibold">
                    {result.successCount || 0}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span>Lỗi:</span>
                  <span className="font-semibold">
                    {result.errorCount || 0}
                  </span>
                </div>
                {result.errors?.length > 0 && (
                  <div className="mt-3 rounded-lg bg-slate-50 p-3 border border-slate-200">
                    <p className="text-sm font-medium mb-2">Chi tiết lỗi</p>
                    <div className="space-y-2 max-h-64 overflow-y-auto text-xs text-slate-600">
                      {result.errors.map((error, index) => (
                        <div
                          key={`${error.row}-${index}`}
                          className="rounded-md bg-red-50 p-2 text-red-700"
                        >
                          <p>
                            {error.row ? `Dòng ${error.row}: ` : "Lỗi:"}
                            {error.message}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Kết quả sẽ hiển thị sau khi import.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ImportComics;
