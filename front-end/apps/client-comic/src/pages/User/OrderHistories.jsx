import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Package,
  Truck,
  CheckCircle,
  XCircle,
  Search,
  Clock,
  ChevronRight,
  ShoppingBag,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import AccountSidebar from "../../components/AccountSidebar.jsx";
import ClientPagination from "../../components/ClientPagination.jsx";
import { getMyOrdersApi } from "../../apis/userOrdersApi.js";
import ConfirmDeleteModal from "../../components/ClientConfirmDeleteModel.jsx";

const statusConfig = {
  pending: {
    label: "Chờ duyệt",
    color: "text-yellow-600",
    icon: <Package size={16} />,
  },
  approved: {
    label: "Đã duyệt",
    color: "text-blue-600",
    icon: <Package size={16} />,
  },
  packing: {
    label: "Đang đóng gói",
    color: "text-orange-600",
    icon: <Package size={16} />,
  },
  shipping: {
    label: "Đang vận chuyển",
    color: "text-blue-600",
    icon: <Truck size={16} />,
  },
  completed: {
    label: "Hoàn thành",
    color: "text-green-600",
    icon: <CheckCircle size={16} />,
  },
  cancelled: {
    label: "Đã huỷ",
    color: "text-red-600",
    icon: <XCircle size={16} />,
  },
};

// Badge config dùng riêng cho bảng
const badgeConfig = {
  pending: {
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    dot: "bg-amber-400",
    icon: Clock,
  },
  approved: {
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-400",
    icon: Package,
  },
  packing: {
    color: "text-orange-700",
    bg: "bg-orange-50",
    border: "border-orange-200",
    dot: "bg-orange-400",
    icon: Package,
  },
  shipping: {
    color: "text-blue-700",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-400",
    icon: Truck,
  },
  completed: {
    color: "text-emerald-700",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
    icon: CheckCircle,
  },
  cancelled: {
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    dot: "bg-red-400",
    icon: XCircle,
  },
};

function StatusBadge({ status }) {
  const cfg = badgeConfig[status] || badgeConfig.pending;
  const Icon = cfg.icon;
  const label = statusConfig[status]?.label || "Chờ duyệt";
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border whitespace-nowrap ${cfg.color} ${cfg.bg} ${cfg.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      <Icon size={11} />
      {label}
    </span>
  );
}

function SkeletonRow() {
  return (
    <tr className="border-t border-gray-100 animate-pulse">
      {[...Array(6)].map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-gray-100 rounded w-3/4" />
        </td>
      ))}
    </tr>
  );
}

const formatPrice = (price) => Number(price || 0).toLocaleString("vi-VN") + "đ";

const formatOrderDate = (iso) => {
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

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  const ITEMS_PER_PAGE = 5;

  const fetchOrders = useCallback(async () => {
    setLoadError("");
    setLoading(true);
    try {
      const res = await getMyOrdersApi();
      setOrders(Array.isArray(res?.data?.orders) ? res.data.orders : []);
    } catch (err) {
      setOrders([]);
      setLoadError(
        err.response?.data?.message ||
          "Không tải được lịch sử đơn hàng. Vui lòng thử lại.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchSearch = String(order.id || "")
        .toLowerCase()
        .includes(search.toLowerCase());

      const orderDate = order.date ? new Date(order.date) : null;
      const matchFrom =
        fromDate && orderDate ? orderDate >= new Date(fromDate) : !fromDate;
      const matchTo =
        toDate && orderDate
          ? orderDate <= new Date(`${toDate}T23:59:59`)
          : !toDate;

      return matchSearch && matchFrom && matchTo;
    });
  }, [orders, search, fromDate, toDate]);

  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const currentOrders = filteredOrders.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE,
  );

  useEffect(() => {
    if (page > totalPages && totalPages > 0) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  // Hủy đơn hàng
  const handleDelete = () => {
    // Trong thực tế: gọi API xóa đơn hàng, sau đó gọi fetchOrders() để cập nhật lại danh sách
    setDeleteId(null);
    alert(`Đã xóa đơn hàng có id: ${deleteId}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 text-gray-800">
      <div className="mx-auto max-w-7xl px-4 lg:px-6 flex flex-col md:flex-row gap-6">
        <AccountSidebar />

        <main className="flex-1 bg-white rounded-md shadow-sm p-6">
          <h2 className="text-xl font-semibold mb-6">Lịch sử đơn hàng</h2>

          {loadError && (
            <p className="text-sm text-red-600 mb-4">{loadError}</p>
          )}

          {/* Filter */}
          <div className="flex flex-col md:flex-row gap-3 mb-5">
            <div className="flex items-center border rounded-md px-3 py-2 w-full md:w-64">
              <Search size={16} className="text-gray-400 mr-2" />
              <input
                type="text"
                placeholder="Tìm mã đơn..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full outline-none text-sm"
                disabled={loading}
              />
            </div>

            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border rounded-md px-3 py-2 text-sm"
              disabled={loading}
            />

            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border rounded-md px-3 py-2 text-sm"
              disabled={loading}
            />
          </div>
          <p className="text-sm text-gray-400 italic mb-4">
            💡 Để xem chi tiết đơn hàng hãy nhấn vào mã đơn hàng.
          </p>
          {/* ── Table ── */}
          <div className="overflow-x-auto rounded-xl border border-gray-100">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                    Mã đơn
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                    Truyện
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Tổng tiền
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                    Trạng thái
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                    Thời gian
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Hành động
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                ) : currentOrders.length > 0 ? (
                  currentOrders.map((order) => (
                    <tr
                      key={order._id || order.id}
                      className="group hover:bg-blue-50/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <button
                          onClick={() => navigate(`/user/order/${order.id}`)}
                          className="font-mono text-xs font-medium text-blue-600 hover:underline bg-blue-50 px-2 py-1 rounded"
                        >
                          #{order.id}
                        </button>
                      </td>

                      <td className="px-4 py-3.5 max-w-[240px]">
                        <div className="flex flex-col gap-0.5">
                          {(order.items || []).slice(0, 2).map((item, idx) => (
                            <span
                              key={idx}
                              className="text-xs text-gray-600 truncate"
                            >
                              {typeof item === "string" ? item : item.name}
                            </span>
                          ))}
                          {(order.items || []).length > 2 && (
                            <span className="text-xs text-gray-400">
                              +{order.items.length - 2} sản phẩm khác
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <span className="text-sm font-semibold text-gray-800">
                          {formatPrice(order.total)}
                        </span>
                      </td>
                      {/* Trạng thái */}
                      <td className="px-4 py-3.5">
                        <StatusBadge status={order.status} />
                      </td>
                      {/* Thời gian đặt */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="text-xs text-gray-500">
                          {formatOrderDate(order.date)}
                        </span>
                      </td>
                      {/* Hành động */}
                      <td className="px-4 py-3.5 text-center">
                        {["shipping", "completed", "cancelled"].includes(
                          order.status,
                        ) ? (
                          <span className="text-gray-300 text-xs">_</span>
                        ) : (
                          <button
                            onClick={() => setDeleteId(order.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-2.5 py-1.5 rounded-lg transition"
                          >
                            Hủy đơn
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6}>
                      <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
                        <div className="w-14 h-14 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center">
                          <ShoppingBag size={22} className="text-gray-300" />
                        </div>
                        <p className="text-sm text-gray-400">
                          {loadError
                            ? "Không thể tải đơn hàng"
                            : "Không tìm thấy đơn hàng nào"}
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
        title="Hủy đơn hàng"
        description="Bạn có chắc chắn muốn hủy đơn hàng này? Hành động này không thể hoàn tác."
      />
    </div>
  );
}
