import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Star, ArrowLeft, Pencil, Clock, Calendar } from "lucide-react";
import AccountSidebar from "../../../components/AccountSidebar.jsx";
import ConfirmDeleteModal from "../../../components/ClientConfirmDeleteModel.jsx";
import {
  getMyReviewByIdApi,
  deleteMyReviewApi,
} from "../../../apis/reviewApi.js";

/* ───────── Helpers ───────── */

function StarRating({ rating }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={18}
          className={
            s <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-200"
          }
        />
      ))}
      <span className="ml-2 text-sm text-gray-500 font-medium">
        {rating} / 5
      </span>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5 py-3 border-b border-gray-100 last:border-0">
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm font-medium text-gray-800">{value || "—"}</p>
    </div>
  );
}

function Avatar({ name }) {
  const palette = [
    "bg-blue-500",
    "bg-indigo-500",
    "bg-purple-500",
    "bg-pink-500",
    "bg-emerald-500",
    "bg-orange-500",
  ];
  const bg = palette[name.charCodeAt(0) % palette.length];
  return (
    <div
      className={`w-12 h-12 rounded-full ${bg} text-white flex items-center justify-center font-bold text-lg shrink-0`}
    >
      {name[0]}
    </div>
  );
}

/* ───────── Component ───────── */

export default function CommentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [comment, setComment] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const handleDelete = async () => {
    try {
      await deleteMyReviewApi(id);
      navigate("/user/my-comments");
    } catch (err) {
      console.error("Lỗi xóa bình luận:", err);
      alert("Không thể xóa bình luận");
    }
  };

  useEffect(() => {
    const fetchReview = async () => {
      try {
        const res = await getMyReviewByIdApi(id);
        setComment(res.data);
      } catch (err) {
        console.error("Lỗi lấy chi tiết bình luận:", err);
        setNotFound(true);
      }
    };

    if (id) {
      fetchReview();
    }
  }, [id]);
  const formatDate = (iso) => {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString("vi-VN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "—";
    }
  };
  /* Not found */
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

        <main className="flex-1 space-y-4">
          {/* Header */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {/* Left */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => navigate(-1)}
                className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                <ArrowLeft size={15} className="text-gray-500" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-semibold text-gray-800">
                    Chi tiết bình luận
                  </h2>

                  <span className="text-sm font-mono text-gray-500 bg-gray-50 border border-gray-200 rounded px-2 py-0.5">
                    {comment.orderCode}
                  </span>
                </div>

                <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                  <Calendar size={11} />
                  {formatDate(comment.createdAt)}
                </p>
              </div>
            </div>

            {/* Right action buttons */}
            <div className="flex shrink-0 items-center gap-2 self-start sm:self-center">
              <button
                onClick={() =>
                  navigate(`/user/my-comments/${comment._id}/edit`)
                }
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl border border-blue-200 bg-blue-50 text-sm font-medium text-blue-600 hover:bg-blue-100 transition"
              >
                {" "}
                Sửa
              </button>

              <button
                onClick={() => setShowDelete(true)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl border border-red-200 bg-red-50 text-sm font-medium text-red-600 hover:bg-red-100 transition"
              >
                Xóa
              </button>
            </div>
          </div>

          {/* Content layout */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Left — main content */}
            <div className="lg:col-span-2 space-y-4">
              {/* Rating */}
              <div className="p-4 bg-white rounded-xl border border-gray-100">
                <p className="text-xs text-gray-400 mb-2">Đánh giá</p>
                <StarRating rating={comment.rating} />
              </div>

              {/* Comment content */}
              <div className="p-4 bg-white rounded-xl border border-gray-100">
                <p className="text-xs text-gray-400 mb-2">Nội dung bình luận</p>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                  {comment.text}
                </p>
              </div>
            </div>

            {/* Right — meta info */}
            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-gray-100 p-4">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                  Thông tin
                </p>
                <InfoRow label="Mã bình luận" value={comment.orderCode} />
                <InfoRow
                  label="Tên truyện"
                  value={comment.comic?.name || "Không rõ"}
                />
                <InfoRow
                  label="Ngày tạo"
                  value={new Date(comment.createdAt).toLocaleDateString(
                    "vi-VN",
                  )}
                />
                <div className="pt-3">
                  <p className="text-xs text-gray-500 mb-2">Trạng thái</p>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
                      comment.status === "pending"
                        ? "text-amber-700 bg-amber-50 border-amber-200"
                        : comment.status === "approved"
                          ? "text-green-700 bg-green-50 border-green-200"
                          : "text-red-700 bg-red-50 border-red-200"
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    <Clock size={11} />
                    {comment.status === "pending"
                      ? "Chờ duyệt"
                      : comment.status === "approved"
                        ? "Đã duyệt"
                        : "Đã ẩn"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Modal xóa */}
      <ConfirmDeleteModal
        isOpen={showDelete}
        onCancel={() => setShowDelete(false)}
        onConfirm={handleDelete}
        title="Xóa bình luận"
        description="Bạn có chắc chắn muốn xóa bình luận này? Hành động này không thể hoàn tác."
      />
    </div>
  );
}
