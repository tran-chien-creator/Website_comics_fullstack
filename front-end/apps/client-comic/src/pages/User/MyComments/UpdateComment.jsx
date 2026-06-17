import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Star, ArrowLeft, Save } from "lucide-react";
import AccountSidebar from "../../../components/AccountSidebar.jsx";
import {
  getMyReviewByIdApi,
  updateMyReviewApi,
} from "../../../apis/reviewApi.js";

/* ───────── Star picker ───────── */

function StarPicker({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button
          key={s}
          type="button"
          onMouseEnter={() => setHovered(s)}
          onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(s)}
          className="focus:outline-none"
        >
          <Star
            size={26}
            className={`transition-colors ${
              s <= (hovered || value)
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-300"
            }`}
          />
        </button>
      ))}
      <span className="ml-2 text-sm text-gray-500">{value} / 5 sao</span>
    </div>
  );
}

/* ───────── Component ───────── */

export default function UpdateComment() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [comment, setComment] = useState(null);
  const [content, setContent] = useState("");
  const [rating, setRating] = useState(5);
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  /* Load data */
  useEffect(() => {
    const fetchReview = async () => {
      try {
        const res = await getMyReviewByIdApi(id);
        setComment(res.data);
        setContent(res.data.text);
        setRating(res.data.rating);
      } catch (err) {
        console.error("Lỗi lấy chi tiết bình luận:", err);
        setNotFound(true);
      }
    };

    if (id) {
      fetchReview();
    }
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    try {
      await updateMyReviewApi(id, { rating, text: content });
      navigate("/user/my-comments");
    } catch (err) {
      console.error("Lỗi cập nhật bình luận:", err);
      alert("Không thể cập nhật bình luận");
    } finally {
      setSaving(false);
    }
  };

  if (notFound) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl shadow-sm p-8 text-center max-w-sm">
          <p className="font-semibold text-gray-700 mb-4">
            Không tìm thấy bình luận
          </p>
          <button
            onClick={() => navigate("/user/my-comments")}
            className="text-sm text-blue-600 hover:underline"
          >
            Quay lại danh sách
          </button>
        </div>
      </div>
    );
  }

  if (!comment) return null;

  return (
    <div className="min-h-screen bg-gray-50 p-6 text-gray-800">
      <div className="mx-auto max-w-7xl px-4 lg:px-6 flex flex-col md:flex-row gap-6">
        <AccountSidebar />

        <main className="flex-1 bg-white rounded-md shadow-sm p-6">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => navigate("/user/my-comments")}
              className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition"
            >
              <ArrowLeft size={16} /> Quay lại
            </button>
            <span className="text-gray-300">/</span>
            <h2 className="text-xl font-semibold">Sửa bình luận</h2>
          </div>

          {/* Info card */}
          <div className="bg-gray-50 rounded-xl border border-gray-100 p-4 mb-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Mã bình luận</p>
              <p className="font-mono font-medium text-gray-700">
                {comment.orderCode}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Người dùng</p>
              <p className="font-medium text-gray-700">
                {comment.user?.name || "Ẩn danh"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Tên truyện</p>
              <p className="font-medium text-gray-700">
                {comment.comic?.name || "Không rõ"}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Ngày tạo</p>
              <p className="text-gray-600">
                {new Date(comment.createdAt).toLocaleString("vi-VN")}
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
            {/* Đánh giá */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Đánh giá
              </label>
              <StarPicker value={rating} onChange={setRating} />
            </div>

            {/* Nội dung */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Nội dung bình luận <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Nhập nội dung bình luận..."
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400 transition"
              />
              <p className="text-xs text-gray-400 mt-1 text-right">
                {content.length} ký tự
              </p>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={saving || !content.trim()}
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition active:scale-95"
              >
                {saving ? (
                  <>
                    <svg
                      className="animate-spin w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v8z"
                      />
                    </svg>
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Save size={15} /> Lưu thay đổi
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate("/user/my-comments")}
                className="px-6 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
              >
                Hủy
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
