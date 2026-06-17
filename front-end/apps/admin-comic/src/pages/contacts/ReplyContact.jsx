import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import ContactAPI from "../../api/contactApi.js";

import AdminBreadcrumb from "../../components/AdminBreadcrumb";

/* ───────── COMPONENT ───────── */
function ReplyContact() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [contact, setContact] = useState(null);
  const [replyContent, setReplyContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  /* ───────── LẤY DỮ LIỆU THẬT ───────── */
  useEffect(() => {
    const fetchContact = async () => {
      if (!id) return;

      try {
        const res = await ContactAPI.getById(id); // ← giả sử API có method getById
        const item = res.data;

        setContact({
          id: item._id,
          code: item.code, // CT001, CT002...
          name: item.name,
          email: item.email,
          subject: item.subject,
          message: item.message,
          createdAt: new Date(item.createdAt)
            .toLocaleString("vi-VN", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
            .replace(",", ""),
          status: item.status,
        });
      } catch (err) {
        console.error("Lỗi lấy chi tiết liên hệ:", err);
        toast.error("Không tìm thấy liên hệ này");
      } finally {
        setIsLoading(false);
      }
    };

    fetchContact();
  }, [id]);

  /* ───────── GỬI PHẢN HỒI ───────── */
  const handleSubmit = async () => {
    if (!replyContent.trim()) {
      toast.error("Vui lòng nhập nội dung trả lời");
      return;
    }

    setIsSubmitting(true);

    try {
      await ContactAPI.updateStatus(id, {
        status: "resolved",
        reply: replyContent,
      });

      toast.success("Đã gửi phản hồi & email!");
      navigate("/contacts/list");
    } catch (err) {
      console.error("Lỗi khi trả lời liên hệ:", err);
      toast.error("Có lỗi xảy ra khi gửi phản hồi");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-slate-400">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
        <p className="text-sm">Đang tải thông tin liên hệ...</p>
      </div>
    );
  }

  if (!contact) {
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
            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <p className="text-sm">Không tìm thấy liên hệ này.</p>
      </div>
    );
  }

  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Liên hệ", to: "/contacts/list" },
          { label: "Danh sách liên hệ", to: "/contacts/list" },
          { label: "Trả lời liên hệ" },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ── Thông tin liên hệ ── */}
        <div className="lg:col-span-1 space-y-4">
          {/* Card người gửi */}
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
              Thông tin người gửi
            </h2>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-sm shrink-0">
                {contact.name.charAt(0)}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {contact.name}
                </p>
                <p className="text-xs text-slate-400">{contact.email}</p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-2 border-t border-slate-100">
                <span className="text-slate-400">Mã liên hệ</span>
                <span className="font-medium text-indigo-600">
                  {contact.code}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-slate-100">
                <span className="text-slate-400">Ngày gửi</span>
                <span className="font-medium text-slate-700">
                  {contact.createdAt}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-t border-slate-100">
                <span className="text-slate-400">Trạng thái</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
                  Chưa trả lời
                </span>
              </div>
            </div>
          </div>

          {/* Card nội dung gốc */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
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
                  d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              Nội dung liên hệ
            </h2>
            <p className="text-xs font-semibold text-slate-700 mb-2">
              {contact.subject}
            </p>
            <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 rounded-lg p-3">
              {contact.message}
            </p>
          </div>
        </div>

        {/* ── Form trả lời ── */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm p-6 flex flex-col">
          <h2 className="text-sm font-semibold text-slate-700 mb-1 flex items-center gap-2">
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
                d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
              />
            </svg>
            Soạn phản hồi
          </h2>
          <p className="text-xs text-slate-400 mb-5">
            Nội dung sẽ được gửi đến email của người dùng
            <span className="font-medium text-indigo-600">{contact.name}</span>
          </p>

          {/* Reply body */}
          <div className="mb-5 flex-1">
            <label className="block text-xs font-medium text-slate-500 mb-1.5">
              Nội dung trả lời <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={10}
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder="Nhập nội dung phản hồi..."
              className="w-full px-3 py-2.5 text-sm border border-slate-200 rounded-lg text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-indigo-400 transition-all resize-none"
            />
            <p className="text-xs text-slate-400 mt-1 text-right">
              {replyContent.length} ký tự
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              onClick={() => navigate("/contacts/list")}
              className="px-4 py-2 text-sm text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Hủy
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              {isSubmitting ? (
                <>
                  <svg
                    className="w-4 h-4 animate-spin"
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
                      d="M4 12a8 8 0 018-8v8H4z"
                    />
                  </svg>
                  Đang gửi...
                </>
              ) : (
                <>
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
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    />
                  </svg>
                  Gửi phản hồi
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

export default ReplyContact;
