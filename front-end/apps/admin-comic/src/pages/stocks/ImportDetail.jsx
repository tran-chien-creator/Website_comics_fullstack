import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import toast from "react-hot-toast";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import AdminConfirmCancelModal from "../../components/AdminConfirmCancelModel";
import ImportsAPI from "../../api/content-comics-api/ImportsAPI.js";
import { resolveMediaUrl } from "../../utils/mediaUrl";

/* ───────────── STATUS CONFIG ───────────── */

const STATUS_CONFIG = {
  pending: {
    label: "Chờ duyệt",
    style: "bg-yellow-100 text-yellow-700",
    dot: "bg-yellow-400",
  },
  approved: {
    label: "Đã duyệt",
    style: "bg-blue-100 text-blue-700",
    dot: "bg-blue-400",
  },
  imported: {
    label: "Nhập kho",
    style: "bg-indigo-100 text-indigo-700",
    dot: "bg-indigo-400",
  },
  completed: {
    label: "Hoàn thành",
    style: "bg-green-100 text-green-700",
    dot: "bg-green-400",
  },
  canceled: {
    label: "Hủy",
    style: "bg-red-100 text-red-600",
    dot: "bg-red-400",
  },
};

/* ───────────── TIMELINE STEP ───────────── */

function TimelineStep({ entry, isLast }) {
  const cfg = STATUS_CONFIG[entry.status] || {};
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div
          className={`w-3 h-3 rounded-full shrink-0 mt-1 ${cfg.dot || "bg-gray-300"}`}
        />
        {!isLast && <div className="w-px flex-1 bg-slate-200 mt-1" />}
      </div>
      <div className="pb-5">
        <div className="flex items-center gap-2 mb-0.5">
          <span
            className={`px-2 py-0.5 text-xs rounded-full font-medium ${cfg.style || ""}`}
          >
            {cfg.label || entry.status}
          </span>
        </div>
        <p className="text-xs text-slate-500">
          {entry.time ? new Date(entry.time).toLocaleString("vi-VN") : ""} ·{" "}
          {entry.actor}
        </p>
      </div>
    </div>
  );
}

/* ───────────── INFO ROW ───────────── */

function InfoRow({ label, value }) {
  return (
    <div>
      <p className="text-xs text-slate-400 mb-0.5">{label}</p>
      <p className="text-sm font-medium text-slate-800">{value || "—"}</p>
    </div>
  );
}

/* ───────────── COMPONENT ───────────── */

export default function ImportDetail() {
  const { id } = useParams();
  const FORMAT_LABEL = {
    "bia-cung": "Bìa cứng",
    "bia-mem": "Bìa mềm",
  };

  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [canceling, setCanceling] = useState(false);

  /* ── Fetch ── */
  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        const res = await ImportsAPI.getById(id);
        setItem(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Không tìm thấy đơn nhập.");
      } finally {
        setLoading(false);
      }
    };
    if (id) fetch();
  }, [id]);

  /* ── Cancel ── */
  const handleCancel = async () => {
    try {
      setCanceling(true);
      const res = await ImportsAPI.cancel(id);
      setItem(res.data);
      toast.success("Đã hủy đơn nhập hàng!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Không thể hủy đơn nhập.");
    } finally {
      setCanceling(false);
      setShowCancel(false);
    }
  };

  /* ── Excel export (placeholder) ── */
  const handleExcel = () => {
    toast("Chức năng xuất Excel đang được phát triển.", { icon: "📋" });
  };

  /* ── Loading ── */
  if (loading) {
    return (
      <>
        <AdminBreadcrumb
          items={[
            { label: "Danh sách đơn nhập", to: "/stocks/list_imports" },
            { label: "Chi tiết đơn nhập" },
          ]}
        />
        <div className="flex items-center justify-center py-24 text-slate-400 text-sm">
          Đang tải dữ liệu...
        </div>
      </>
    );
  }

  /* ── Error / not found ── */
  if (error || !item) {
    return (
      <>
        <AdminBreadcrumb
          items={[
            { label: "Danh sách đơn nhập", to: "/stocks/list_imports" },
            { label: "Chi tiết đơn nhập" },
          ]}
        />
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <svg
            className="w-16 h-16 mb-4 opacity-30"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M9 12h6m-6 4h6M7 4h10l2 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6a2 2 0 012-2z"
            />
          </svg>
          <p className="text-base font-medium">
            {error || "Không tìm thấy đơn nhập"}
          </p>
          <Link
            to="/stocks/list_imports"
            className="mt-4 text-sm text-indigo-600 hover:underline"
          >
            Quay lại danh sách
          </Link>
        </div>
      </>
    );
  }

  const cfg = STATUS_CONFIG[item.status] || {};
  const canEdit = item.status === "pending" || item.status === "approved";
  const total = (item.quantity || 0) * (item.price || 0);
  const thumbnail = resolveMediaUrl(item.thumbnail);

  /* ── Render ── */
  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Danh sách đơn nhập", to: "/stocks/list_imports" },
          { label: "Chi tiết đơn nhập" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        {/* ── LEFT ── */}
        <div className="col-span-8 space-y-6">
          {/* Thông tin đơn */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-base font-semibold text-slate-800">
                  Chi tiết đơn nhập
                </h2>
                <p className="text-sm text-slate-400 mt-0.5">{item.code}</p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 text-xs rounded-full font-medium ${cfg.style}`}
                >
                  {cfg.label}
                </span>
                {item.importType === "new" && (
                  <span className="px-3 py-1 text-xs rounded-full font-medium bg-purple-100 text-purple-700">
                    Truyện mới
                  </span>
                )}
              </div>
            </div>

            {/* Thumbnail + grid info */}
            <div className="flex gap-5 mb-6">
              {thumbnail ? (
                <img
                  src={thumbnail}
                  alt={item.name}
                  className="w-24 h-32 object-cover rounded-lg shrink-0 shadow-sm"
                />
              ) : (
                <div className="w-24 h-32 rounded-lg shrink-0 bg-slate-100 flex items-center justify-center text-slate-400 text-xs">
                  Không có ảnh
                </div>
              )}

              <div className="flex-1 grid grid-cols-2 gap-x-6 gap-y-4">
                <InfoRow label="Mã đơn nhập" value={item.code} />
                <InfoRow label="Người tạo đơn" value={item.createdBy} />
                <InfoRow label="Tên truyện" value={item.name} />
                <InfoRow
                  label="Ngày nhập"
                  value={
                    item.importDate
                      ? new Date(item.importDate).toLocaleDateString("vi-VN")
                      : item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString("vi-VN")
                        : "—"
                  }
                />
                <InfoRow label="Số lượng" value={`${item.quantity} cuốn`} />
                <InfoRow
                  label="Đơn giá"
                  value={`${Number(item.price || 0).toLocaleString("vi-VN")} đ`}
                />
              </div>
            </div>

            {/* Tổng tiền */}
            <div className="flex justify-end border-t pt-4">
              <div className="text-right">
                <p className="text-xs text-slate-400 mb-0.5">
                  Tổng giá trị đơn
                </p>
                <p className="text-xl font-bold text-indigo-600">
                  {total.toLocaleString("vi-VN")} đ
                </p>
              </div>
            </div>
          </div>

          {/* Thông tin truyện mới (nếu importType === "new") */}
          {item.importType === "new" && item.draftComic && (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-sm font-semibold text-slate-700 mb-4">
                Thông tin truyện mới
              </h3>
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                <InfoRow label="Tác giả" value={item.draftComic.author} />
                <InfoRow
                  label="Nhà xuất bản"
                  value={item.draftComic.publisher}
                />
                <InfoRow
                  label="Nhà cung cấp"
                  value={item.draftComic.supplier}
                />
                <InfoRow
                  label="Số trang"
                  value={
                    item.draftComic.pages
                      ? `${item.draftComic.pages} trang`
                      : "—"
                  }
                />
                <InfoRow label="Ngôn ngữ" value={item.draftComic.language} />
                <InfoRow label="Kích thước" value={item.draftComic.size} />
                <InfoRow label="Trọng lượng" value={item.draftComic.weight} />
                <InfoRow
                  label="Định dạng"
                  value={
                    FORMAT_LABEL[item.draftComic.format] ||
                    item.draftComic.format
                  }
                />
                {item.draftComic.genres?.length > 0 && (
                  <div className="col-span-2">
                    <p className="text-xs text-slate-400 mb-0.5">Thể loại</p>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {item.draftComic.genres.map((g) => (
                        <span
                          key={g}
                          className="bg-slate-100 text-slate-600 text-xs px-2 py-0.5 rounded-full"
                        >
                          {g}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {item.draftComic.description && (
                  <div className="col-span-2">
                    <p className="text-xs text-slate-400 mb-0.5">Mô tả</p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {item.draftComic.description}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Ghi chú */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              Ghi chú
            </h3>
            {item.note ? (
              <p className="text-sm text-slate-600 leading-relaxed">
                {item.note}
              </p>
            ) : (
              <p className="text-sm text-slate-400 italic">Không có ghi chú.</p>
            )}
          </div>
        </div>

        {/* ── RIGHT ── */}
        <div className="col-span-4 space-y-6">
          {/* Lịch sử trạng thái */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-5">
              Lịch sử trạng thái
            </h3>
            {(item.statusHistory || []).length > 0 ? (
              item.statusHistory.map((entry, index) => (
                <TimelineStep
                  key={index}
                  entry={entry}
                  isLast={index === item.statusHistory.length - 1}
                />
              ))
            ) : (
              <p className="text-xs text-slate-400 italic">Chưa có lịch sử.</p>
            )}
          </div>

          {/* Hành động */}
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">
              Hành động
            </h3>
            <div className="space-y-2">
              {/* Chỉnh sửa — chỉ khi pending / approved */}
              {canEdit && (
                <Link
                  to={
                    item.importType === "new"
                      ? `/stocks/create?importId=${item.id}`
                      : `/stocks/import_stock/${item.comicId}?importId=${item.id}`
                  }
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-lg text-sm font-medium transition"
                >
                  Chỉnh sửa đơn
                </Link>
              )}

              {/* Hủy đơn — chỉ khi pending / approved */}
              {canEdit && (
                <button
                  onClick={() => setShowCancel(true)}
                  disabled={canceling}
                  className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-60"
                >
                  Hủy đơn nhập
                </button>
              )}

              {/* Xuất Excel */}
              <button
                onClick={handleExcel}
                className="w-full flex items-center justify-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 py-2.5 rounded-lg text-sm font-medium transition"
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
                    d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                  />
                </svg>
                Xuất Excel
              </button>

              {/* Quay lại */}
              <Link
                to="/stocks/list_imports"
                className="w-full flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium border transition"
              >
                Quay lại danh sách
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Modal xác nhận hủy */}
      {showCancel && (
        <AdminConfirmCancelModal
          onCancel={() => setShowCancel(false)}
          onConfirm={handleCancel}
        />
      )}
    </>
  );
}
