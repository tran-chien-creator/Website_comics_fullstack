import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import {
  getAdminReviewByIdApi,
  updateAdminReviewStatusApi,
  deleteAdminReviewApi,
} from "../../api/reviewApi";

/* ───────── COMPONENT ───────── */
function CommentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [comment, setComment] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  /* ───────── LẤY DỮ LIỆU ───────── */
  useEffect(() => {
    const fetchComment = async () => {
      setIsLoading(true);
      try {
        const res = await getAdminReviewByIdApi(id);
        const review = res.data;

        setComment({
          id: review._id,
          code: review.orderCode || review._id,
          authorName: review.user?.name || "Người dùng",
          authorEmail: review.user?.email || "",
          content: review.text || review.comment || review.content || "",
          targetTitle: review.comic?.name || "Không rõ",
          targetUrl: review.comic?.slug
            ? `http://localhost:5173/comics/${review.comic.slug}`
            : "",
          createdAt: review.createdAt
            ? new Date(review.createdAt)
                .toLocaleString("vi-VN", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
                .replace(",", "")
            : "",
          status: review.status || "pending",
        });
      } catch (err) {
        console.error("Lỗi lấy chi tiết bình luận:", err);
        toast.error("Không tìm thấy bình luận này");
      } finally {
        setIsLoading(false);
      }
    };

    if (id) fetchComment();
  }, [id]);

  /* ───────── THAO TÁC KIỂM DUYỆT (FAKE) ───────── */
  const handleUpdateStatus = async (newStatus) => {
    setIsUpdating(true);
    try {
      await updateAdminReviewStatusApi(id, newStatus);
      setComment((prev) => ({ ...prev, status: newStatus }));
      const statusText =
        newStatus === "approved"
          ? "đã duyệt"
          : newStatus === "hidden"
            ? "đã ẩn"
            : "chờ duyệt";
      toast.success(`Bình luận ${statusText}!`);
    } catch (err) {
      console.error("Có lỗi xảy ra khi cập nhật bình luận", err);
      toast.error("Có lỗi xảy ra khi cập nhật bình luận");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa vĩnh viễn bình luận này?"))
      return;

    setIsUpdating(true);
    try {
      await deleteAdminReviewApi(id);
      toast.success("Đã xóa bình luận!");
      navigate("/comments/list"); // Tự động quay về danh sách sau khi xóa
    } catch (err) {
      console.error("Có lỗi xảy ra khi xóa", err);
      toast.error("Có lỗi xảy ra khi xóa");
      setIsUpdating(false);
    }
  };

  /* ───────── RENDER LOADING / NOT FOUND ───────── */
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
        <p className="text-sm">Đang tải thông tin bình luận...</p>
      </div>
    );
  }

  if (!comment) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <svg
          className="w-12 h-12 mb-3"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
        <p className="text-sm">Không tìm thấy bình luận này.</p>
      </div>
    );
  }

  /* ───────── GIAO DIỆN CHÍNH ───────── */
  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Danh sách bình luận", to: "/comments/list" },
          { label: "Chi tiết bình luận" },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ── Thông tin người bình luận & Trạng thái ── */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <svg
                className="w-4 h-4 text-indigo-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              Người bình luận
            </h2>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm shrink-0">
                {comment.authorName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {comment.authorName}
                </p>
                <p className="text-xs text-slate-400">{comment.authorEmail}</p>
                <p className="text-xs text-slate-400 mt-1">
                  Mã bình luận:{" "}
                  <span className="font-medium">{comment.code}</span>
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-2 border-t border-slate-100">
                <span className="text-slate-400">Ngày gửi</span>
                <span className="font-medium text-slate-700">
                  {comment.createdAt}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-slate-100">
                <span className="text-slate-400">Trạng thái</span>
                {comment.status === "approved" ? (
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                    Đã duyệt
                  </span>
                ) : comment.status === "hidden" ? (
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                    Đã ẩn
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
                    Chờ duyệt
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Nội dung bình luận & Thao tác ── */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl shadow-sm p-6 flex flex-col h-full">
            <h2 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <svg
                className="w-4 h-4 text-indigo-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                />
              </svg>
              Nội dung bình luận
            </h2>

            {/* Khung nội dung */}
            <div className="flex-1 bg-slate-50 border border-slate-100 rounded-lg p-4 mb-6">
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {comment.content}
              </p>
            </div>

            {/* Actions (Duyệt / Ẩn / Xóa) */}
            <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-auto">
              <button
                onClick={handleDelete}
                disabled={isUpdating}
                className="px-4 py-2 text-sm text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
                Xóa bình luận
              </button>

              <div className="flex gap-3">
                {comment.status !== "hidden" && (
                  <button
                    onClick={() => handleUpdateStatus("hidden")}
                    disabled={isUpdating}
                    className="px-4 py-2 text-sm text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors disabled:opacity-50"
                  >
                    Ẩn bình luận
                  </button>
                )}

                {comment.status !== "approved" && (
                  <button
                    onClick={() => handleUpdateStatus("approved")}
                    disabled={isUpdating}
                    className="px-5 py-2 text-sm font-medium bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors disabled:opacity-50"
                  >
                    Duyệt hiển thị
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default CommentDetail;
