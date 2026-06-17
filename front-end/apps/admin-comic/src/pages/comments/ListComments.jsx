import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import toast from "react-hot-toast";

import AdminTable from "../../components/AdminTable";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import AdminSearch from "../../components/AdminSearch";
import AdminSort from "../../components/AdminSort";
import AdminPagination from "../../components/AdminPagination";
import AdminConfirmDeleteModal from "../../components/AdminConfirmDeleteModal";
import AdminConfirmStatusModal from "../../components/AdminConfirmStatusModal";
import {
  getAdminReviewsApi,
  updateAdminReviewStatusApi,
  deleteAdminReviewApi,
} from "../../api/reviewApi";

/* ───────────── STATUS CONFIG ───────────── */

const STATUS_CONFIG = {
  pending: { label: "Chờ duyệt", style: "bg-yellow-100 text-yellow-700" },
  approved: { label: "Đã duyệt", style: "bg-green-100 text-green-700" },
  hidden: { label: "Đã ẩn", style: "bg-red-100 text-red-700" },
};

const getAvailableStatusOptions = (currentStatus) => {
  if (currentStatus === "pending") {
    return {
      pending: { label: "Chờ duyệt", style: "bg-yellow-100 text-yellow-700" },
      approved: { label: "Đã duyệt", style: "bg-green-100 text-green-700" },
    };
  }
  return {
    approved: { label: "Đang hiển thị", style: "bg-green-100 text-green-700" },
    hidden: { label: "Ẩn", style: "bg-red-100 text-red-700" },
  };
};

const FAKE_COMMENTS = [];

/* ───────────── SORT / FILTER OPTIONS ───────────── */

const sortOptions = [
  { label: "Tất cả", value: "all" },
  { label: "A → Z", value: "az" },
  { label: "Z → A", value: "za" },
];

const filterOptions = [
  { label: "Tất cả", value: "" },
  { label: "Chờ duyệt", value: "pending" },
  { label: "Đã duyệt", value: "approved" },
  { label: "Đã ẩn", value: "hidden" },
];

/* ───────────── COLUMNS ───────────── */

const COLUMNS = [
  { title: "Mã bình luận", align: "text-center" },
  { title: "Người dùng", align: "text-center" },
  { title: "Truyện" },
  { title: "Nội dung", width: "w-[230px]" },
  { title: "Đánh giá", align: "text-center" },
  { title: "Trạng thái", align: "text-center" },
  { title: "Hành động", align: "text-center" },
];

const ITEMS_PER_PAGE = 5;

/* ───────────── STAR DISPLAY ───────────── */

function StarRating({ rating }) {
  return (
    <div className="flex items-center justify-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          className={`w-3.5 h-3.5 ${s <= rating ? "text-yellow-400" : "text-gray-300"}`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

/* ───────────── AVATAR PLACEHOLDER ───────────── */

function Avatar({ name }) {
  const colors = [
    "bg-blue-500",
    "bg-indigo-500",
    "bg-purple-500",
    "bg-pink-500",
    "bg-emerald-500",
    "bg-orange-500",
  ];
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <div
      className={`w-8 h-8 rounded-full ${color} text-white flex items-center justify-center font-semibold text-xs shrink-0`}
    >
      {name[0]}
    </div>
  );
}

const getCommentUserName = (user) => user?.name || user?.username || "Khách";

const getCommentComicTitle = (comic) => {
  if (!comic) return "Không rõ";
  if (typeof comic === "string") return comic;
  return comic.title || comic.name || comic.slug || "Không rõ";
};

const getCommentText = (item) =>
  item.text || item.comment || item.content || "";

const normalizeComment = (item) => ({
  ...item,
  user: item.user || {},
  comic: item.comic || {},
  code: item.orderCode || item._id,
  displayUserName: getCommentUserName(item.user),
  displayComicTitle: getCommentComicTitle(item.comic),
  displayText: getCommentText(item),
});

/* ───────────── COMPONENT ───────────── */

export default function ListComments() {
  const [comments, setComments] = useState(FAKE_COMMENTS);
  const [search, setSearch] = useState("");
  const [sortType, setSortType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showSort, setShowSort] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [pendingChange, setPendingChange] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchParams, setSearchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get("page") || "1");

  useEffect(() => {
    const fetchComments = async () => {
      setIsLoading(true);
      setError("");
      try {
        const res = await getAdminReviewsApi();
        setComments((res.data || []).map(normalizeComment));
      } catch (err) {
        console.error("Lỗi lấy danh sách bình luận:", err);
        setError("Không thể tải danh sách bình luận");
      } finally {
        setIsLoading(false);
      }
    };

    fetchComments();
  }, []);

  /* ── Filter + Sort ── */

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase().trim();
    let list = comments.filter((c) => {
      const userName = getCommentUserName(c.user);
      const comicTitle = getCommentComicTitle(c.comic);
      const content = getCommentText(c);

      return (
        userName.toLowerCase().includes(keyword) ||
        comicTitle.toLowerCase().includes(keyword) ||
        content.toLowerCase().includes(keyword)
      );
    });

    if (statusFilter) list = list.filter((c) => c.status === statusFilter);

    if (sortType === "az")
      list = [...list].sort((a, b) =>
        (a.user?.name || "").localeCompare(b.user?.name || ""),
      );
    if (sortType === "za")
      list = [...list].sort((a, b) =>
        (b.user?.name || "").localeCompare(a.user?.name || ""),
      );

    return list;
  }, [comments, search, sortType, statusFilter]);

  /* ── Pagination ── */

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const indexOfFirst = (currentPage - 1) * ITEMS_PER_PAGE;
  const current = filtered.slice(indexOfFirst, indexOfFirst + ITEMS_PER_PAGE);

  if (currentPage > totalPages && totalPages > 0) {
    setSearchParams((prev) => {
      prev.set("page", totalPages);
      return prev;
    });
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center py-24 text-slate-500">
        <div className="text-sm">Đang tải danh sách bình luận...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center py-24 text-red-500">
        <div className="text-sm">{error}</div>
      </div>
    );
  }

  /* ── Đổi trạng thái ── */

  const confirmStatusChange = async () => {
    const { id, newStatus } = pendingChange;
    try {
      await updateAdminReviewStatusApi(id, newStatus);
      setComments((prev) =>
        prev.map((c) => (c._id === id ? { ...c, status: newStatus } : c)),
      );
      toast.success(`Đã chuyển sang "${STATUS_CONFIG[newStatus].label}"`);
    } catch (err) {
      console.error("Lỗi cập nhật trạng thái bình luận:", err);
      toast.error("Cập nhật trạng thái thất bại");
    } finally {
      setPendingChange(null);
    }
  };

  /* ── Xóa ── */

  const handleDelete = async (id) => {
    try {
      await deleteAdminReviewApi(id);
      setComments((prev) => prev.filter((c) => c._id !== id));
      toast.success("Đã xóa bình luận!");
    } catch (err) {
      console.error("Lỗi xóa bình luận:", err);
      toast.error("Xóa bình luận thất bại");
    } finally {
      setDeleteId(null);
    }
  };

  /* ── Render ── */

  return (
    <>
      <AdminBreadcrumb title="Danh sách bình luận" />

      <div className="bg-white rounded-xl shadow-sm p-6">
        {/* Search + Sort */}
        <div className="flex justify-between items-center mb-5">
          <div className="flex items-center gap-3">
            <AdminSearch
              value={search}
              placeholder="Tìm bình luận, truyện..."
              onChange={(e) => setSearch(e.target.value)}
            />
            <AdminSort
              show={showSort}
              setShow={setShowSort}
              setSortType={(val) => {
                setSortType(val);
                if (val === "all") setStatusFilter("");
              }}
              sortOptions={sortOptions}
              filterOptions={filterOptions}
              onFilter={setStatusFilter}
            />
          </div>
        </div>
        <p className="text-sm text-gray-400 italic mb-4">
          💡 Để xem chi tiết bình luận vui lòng nhấn vào mã bình luận.
        </p>
        {/* Table */}
        <AdminTable
          columns={COLUMNS}
          data={current}
          currentPage={currentPage}
          renderRow={(item) => {
            const cfg = STATUS_CONFIG[item.status] || STATUS_CONFIG.pending;
            return (
              <tr
                key={item._id}
                className="border-t hover:bg-gray-50 align-top"
              >
                {/* STT */}
                <td className="px-5 py-3.5 text-center break-all text-sm text-slate-400">
                  <Link
                    to={`/comments/${item._id}`}
                    className="text-blue-600 font-medium hover:underline"
                  >
                    {item.code}
                  </Link>
                </td>

                {/* Người dùng */}
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={item.displayUserName} />
                    <span className="text-sm font-medium text-slate-700">
                      {item.displayUserName}
                    </span>
                  </div>
                </td>

                {/* Truyện */}
                <td className="px-5 py-3.5">
                  <span className="text-sm text-slate-600 line-clamp-1">
                    {item.displayComicTitle}
                  </span>
                </td>

                {/* Nội dung */}
                <td className="px-5 py-3.5">
                  <p className="text-sm text-slate-600 line-clamp-2">
                    {item.displayText}
                  </p>
                </td>

                {/* Đánh giá */}
                <td className="px-5 py-3.5 text-center">
                  <StarRating rating={item.rating} />
                  <span className="text-xs text-slate-400 mt-0.5 block">
                    {item.rating}/5
                  </span>
                </td>

                {/* Trạng thái — select dropdown */}
                <td className="px-5 py-3.5 text-center">
                  {(() => {
                    const availableOptions = getAvailableStatusOptions(
                      item.status,
                    );
                    const selectedOption = availableOptions[item.status];
                    return (
                      <select
                        value={item.status}
                        onChange={(e) =>
                          setPendingChange({
                            id: item._id,
                            newStatus: e.target.value,
                          })
                        }
                        className={`cursor-pointer px-2 py-1 text-xs rounded-full font-medium border-0 outline-none ${selectedOption?.style || cfg.style}`}
                        style={{ textAlignLast: "center" }}
                      >
                        {Object.entries(availableOptions).map(([key, opt]) => (
                          <option key={key} value={key}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    );
                  })()}
                </td>

                {/* Hành động */}
                <td className="px-5 py-3.5">
                  <div className="flex justify-center">
                    <button
                      onClick={() => setDeleteId(item._id)}
                      className="bg-[#f1f5f9] hover:bg-[#e2e8f0] text-gray-700 px-3 py-1.5 rounded-md text-sm"
                    >
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>
            );
          }}
        />

        <AdminPagination totalPages={totalPages} />
      </div>

      {/* Modal đổi trạng thái */}
      <AdminConfirmStatusModal
        pendingChange={pendingChange}
        config={STATUS_CONFIG}
        currentStatus={
          comments.find((c) => c._id === pendingChange?.id)?.status
        }
        getAvailableStatusOptions={getAvailableStatusOptions}
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingChange(null)}
      />

      {/* Modal xóa */}
      {deleteId && (
        <AdminConfirmDeleteModal
          onCancel={() => setDeleteId(null)}
          onConfirm={() => handleDelete(deleteId)}
        />
      )}
    </>
  );
}
