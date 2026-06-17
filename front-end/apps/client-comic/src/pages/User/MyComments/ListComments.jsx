import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Star, Pencil, ShoppingBag, Clock } from "lucide-react";
import AccountSidebar from "../../../components/AccountSidebar.jsx";
import ClientPagination from "../../../components/ClientPagination.jsx";
import ConfirmDeleteModal from "../../../components/ClientConfirmDeleteModel.jsx";
import { getMyReviewsApi, deleteMyReviewApi } from "../../../apis/reviewApi.js";

/* ───────── Fake data (export để dùng ở các trang khác) ───────── */

function StarRating({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={13}
          className={
            s <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-200"
          }
        />
      ))}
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
      className={`w-7 h-7 rounded-full ${bg} text-white flex items-center justify-center font-semibold text-xs shrink-0`}
    >
      {name[0]}
    </div>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-t border-gray-100 animate-pulse">
      {[...Array(7)].map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-gray-100 rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}

/* ───────── Component ───────── */

export default function ListComments() {
  const navigate = useNavigate();
  const [comments, setComments] = useState([]);
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);

  const ITEMS_PER_PAGE = 5;

  // Fetch reviews của user
  useEffect(() => {
    const fetchReviews = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getMyReviewsApi();
        setComments(res.data || []);
      } catch (err) {
        console.error("Lỗi lấy danh sách bình luận:", err);
        setError("Không thể tải danh sách bình luận");
        setComments([]);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, []);

  const filtered = useMemo(() => {
    return comments.filter((c) => {
      const keyword = search.toLowerCase();
      const matchSearch =
        (c.orderCode || "").toLowerCase().includes(keyword) ||
        (c.comic?.title || "").toLowerCase().includes(keyword) ||
        (c.text || "").toLowerCase().includes(keyword);
      const date = new Date(c.createdAt);
      const matchFrom = fromDate ? date >= new Date(fromDate) : true;
      const matchTo = toDate ? date <= new Date(`${toDate}T23:59:59`) : true;
      return matchSearch && matchFrom && matchTo;
    });
  }, [comments, search, fromDate, toDate]);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const currentComments = filtered.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE,
  );

  useEffect(() => {
    if (page > totalPages && totalPages > 0) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const handleDelete = async () => {
    try {
      await deleteMyReviewApi(deleteId);
      setComments((prev) => prev.filter((c) => c._id !== deleteId));
      setDeleteId(null);
    } catch (err) {
      console.error("Lỗi xóa bình luận:", err);
      alert("Không thể xóa bình luận");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 text-gray-800">
      <div className="mx-auto max-w-7xl px-4 lg:px-6 flex flex-col md:flex-row gap-6">
        <AccountSidebar />

        <main className="flex-1 bg-white rounded-md shadow-sm p-6">
          <h2 className="text-xl font-semibold mb-6">Danh sách bình luận</h2>

          {/* Show error */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Filter */}
          <div className="flex flex-col md:flex-row gap-3 mb-5">
            <div className="flex items-center border rounded-md px-3 py-2 w-full md:w-72">
              <Search size={16} className="text-gray-400 mr-2 shrink-0" />
              <input
                type="text"
                placeholder="Tìm mã, truyện, nội dung..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full outline-none text-sm"
              />
            </div>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border rounded-md px-3 py-2 text-sm"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border rounded-md px-3 py-2 text-sm"
            />
          </div>
          <p className="text-sm text-gray-400 italic mb-4">
            💡 Để xem chi tiết bình luận hãy nhấn vào mã bình luận.
          </p>
          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-gray-100">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                    Mã bình luận
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                    Truyện
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Đánh giá
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                    Nội dung
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                    Trạng thái
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Hành động
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                ) : currentComments.length > 0 ? (
                  currentComments.map((cmt) => (
                    <tr
                      key={cmt._id}
                      className="group hover:bg-blue-50/40 transition-colors"
                    >
                      {/* Mã bình luận → detail */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <button
                          onClick={() =>
                            navigate(`/user/my-comments/${cmt._id}`)
                          }
                          className="font-mono text-xs font-medium text-blue-600 hover:underline bg-blue-50 px-2 py-1 rounded"
                        >
                          {cmt.orderCode}
                        </button>
                      </td>

                      {/* Tên truyện */}
                      <td className="px-4 py-3.5 max-w-[180px]">
                        <span className="text-sm text-gray-600 line-clamp-1">
                          {cmt.comic?.name || "Không rõ"}
                        </span>
                      </td>

                      {/* Đánh giá */}
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-0.5">
                          <StarRating rating={cmt.rating} />
                          <span className="text-xs text-gray-400">
                            {cmt.rating}/5
                          </span>
                        </div>
                      </td>
                      {/* Nội dung */}
                      <td className="px-4 py-3.5 max-w-[320px]">
                        <p className="text-sm text-gray-600 line-clamp-2">
                          {cmt.text}
                        </p>
                      </td>

                      {/* Trạng thái */}
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${
                            cmt.status === "pending"
                              ? "text-amber-700 bg-amber-50 border-amber-200"
                              : cmt.status === "approved"
                                ? "text-green-700 bg-green-50 border-green-200"
                                : "text-red-700 bg-red-50 border-red-200"
                          }`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-current" />
                          <Clock size={11} />
                          {cmt.status === "pending"
                            ? "Chờ duyệt"
                            : cmt.status === "approved"
                              ? "Đã duyệt"
                              : "Đã ẩn"}
                        </span>
                      </td>

                      {/* Hành động */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              navigate(`/user/my-comments/${cmt._id}/edit`)
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg transition"
                          >
                            {" "}
                            Sửa
                          </button>
                          <button
                            onClick={() => setDeleteId(cmt._id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-2.5 py-1.5 rounded-lg transition"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6}>
                      <div className="flex flex-col items-center justify-center py-14 gap-3">
                        <div className="w-14 h-14 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center">
                          <ShoppingBag size={22} className="text-gray-300" />
                        </div>
                        <p className="text-sm text-gray-400">
                          Không tìm thấy bình luận nào
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <ClientPagination
              totalPages={totalPages}
              currentPage={page}
              onPageChange={setPage}
            />
          )}
        </main>
      </div>

      <ConfirmDeleteModal
        isOpen={!!deleteId}
        onCancel={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Xóa bình luận"
        description="Bạn có chắc chắn muốn xóa bình luận này? Hành động này không thể hoàn tác."
      />
    </div>
  );
}
