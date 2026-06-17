import { useMemo, useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import AdminTable from "../../components/AdminTable";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import AdminSearch from "../../components/AdminSearch";
import AdminSort from "../../components/AdminSort";
import AdminPagination from "../../components/AdminPagination";
import AdminConfirmCancelModal from "../../components/AdminConfirmCancelModel";
import AdminConfirmStatusModal from "../../components/AdminConfirmStatusModal";
import { getOrdersList, updateOrderStatus } from "../../api/orderApi.js";

/* ───────────── STATUS CONFIG ───────────── */
const STATUS_CONFIG = {
  pending: {
    label: "Chờ duyệt",
    style: "bg-yellow-100 text-yellow-700",
    order: 0,
  },
  approved: {
    label: "Đã duyệt",
    style: "bg-blue-100 text-blue-700",
    order: 1,
  },
  packing: {
    label: "Đóng gói",
    style: "bg-indigo-100 text-indigo-700",
    order: 2,
  },
  shipping: {
    label: "Đang giao",
    style: "bg-purple-100 text-purple-700",
    order: 3,
  },
  completed: {
    label: "Hoàn thành",
    style: "bg-green-100 text-green-700",
    order: 4,
  },
  cancelled: {
    label: "Đã hủy",
    style: "bg-red-100 text-red-600",
    order: 5,
  },
};

const getNextOptions = (status) => {
  if (status === "completed" || status === "cancelled") return [];

  const order = STATUS_CONFIG[status]?.order ?? 0;

  return Object.entries(STATUS_CONFIG)
    .filter(([key, val]) =>
      key === "cancelled"
        ? order <= 2
        : val.order > order && key !== "cancelled",
    )
    .map(([key]) => key);
};

/* ───────────── SORT / FILTER OPTIONS ───────────── */
const sortOptions = [
  { label: "Tất cả", value: "all" },
  { label: "A → Z", value: "az" },
  { label: "Z → A", value: "za" },
];

const filterOptions = [
  { label: "Chờ duyệt", value: "pending" },
  { label: "Đã duyệt", value: "approved" },
  { label: "Đóng gói", value: "packing" },
  { label: "Xuất kho", value: "shipping" },
  { label: "Hoàn thành", value: "completed" },
  { label: "Hủy", value: "cancelled" },
];

/* ───────────── HELPERS ───────────── */
const canCancel = (status) =>
  status !== "shipping" && status !== "completed" && status !== "cancelled";
const COLUMNS = [
  { title: "Mã đơn", width: "w-[120px]", align: "text-center" },
  { title: "Khách hàng", align: "text-center" },
  { title: "Số Sản Phẩm", align: "text-center" },
  { title: "Tổng tiền", align: "text-center" },
  { title: "Thanh toán", align: "text-center" },
  { title: "Trạng thái", align: "text-center" },
  { title: "Ngày tạo", align: "text-center" },
  { title: "Hành động", align: "text-center" },
];

const ITEMS_PER_PAGE = 5;

/* ───────────── COMPONENT ───────────── */
function ListOrders() {
  const [orders, setOrders] = useState([]);
  const [_loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [sortType, setSortType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showSort, setShowSort] = useState(false);
  const [pendingChange, setPendingChange] = useState(null);
  const [cancelId, setCancelId] = useState(null);

  const [searchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get("page") || "1");

  /* Fetch danh sách đơn hàng */
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);

        const res = await getOrdersList();

        const list = res.data?.data || [];

        const formatted = list.map((o) => ({
          id: o._id,
          code: o.orderCode || o._id,
          customerName: o.userId?.name || "Không rõ",
          totalItems: o.items?.length || 0,
          totalPrice: o.total || 0,
          method: o.paymentMethod?.toUpperCase() === "COD" ? "COD" : "Banking",
          status: o.status || "pending",
          createdAt: new Date(o.createdAt).toLocaleString("vi-VN"),
        }));

        setOrders(formatted);
      } catch (err) {
        console.error(err);
        toast.error("Không tải được danh sách đơn hàng");
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, []);

  /* Filter + Sort */
  const filteredOrders = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    let filtered = orders.filter((item) =>
      (item.customerName || "").toLowerCase().includes(keyword),
    );

    if (statusFilter) {
      filtered = filtered.filter((item) => item.status === statusFilter);
    }

    if (sortType === "az") {
      return [...filtered].sort((a, b) =>
        a.customerName.localeCompare(b.customerName),
      );
    }
    if (sortType === "za") {
      return [...filtered].sort((a, b) =>
        b.customerName.localeCompare(a.customerName),
      );
    }

    return filtered;
  }, [orders, search, sortType, statusFilter]);

  /* Pagination */
  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const indexOfFirst = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentOrders = filteredOrders.slice(
    indexOfFirst,
    indexOfFirst + ITEMS_PER_PAGE,
  );

  /* Xác nhận đổi trạng thái */
  const confirmStatusChange = async () => {
    const { id, newStatus } = pendingChange;

    try {
      // 1. gọi API
      await updateOrderStatus(id, newStatus);

      // 2. update UI
      setOrders((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: newStatus } : item,
        ),
      );

      toast.success(`Đã cập nhật "${STATUS_CONFIG[newStatus].label}"`);
      setPendingChange(null);
    } catch (err) {
      console.error(err);
      toast.error("Cập nhật thất bại");
    }
  };

  /* Hủy đơn hàng */
  const handleCancel = async (id) => {
    try {
      await updateOrderStatus(id, "cancelled");

      setOrders((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: "cancelled" } : item,
        ),
      );

      toast.success("Đã hủy đơn hàng");
      setCancelId(null);
    } catch (err) {
      console.error(err);
      toast.error("Hủy đơn hàng thất bại");
    }
  };

  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Quản lý đơn hàng", to: "/orders/list" },
          { label: "Danh sách đơn hàng" },
        ]}
      />

      <div className="bg-white rounded-xl shadow-sm p-6">
        {/* Search + Sort */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
            <AdminSearch
              value={search}
              placeholder="Tìm đơn hàng..."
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
          💡 Để xem chi tiết đơn hàng hãy nhấn vào mã đơn.
        </p>

        {/* Table */}
        <AdminTable
          columns={COLUMNS}
          data={currentOrders}
          currentPage={currentPage}
          renderRow={(item) => {
            const nextOptions = getNextOptions(item.status);
            const cfg = STATUS_CONFIG[item.status] || {
              label: "Không xác định",
              style: "",
            };

            return (
              <tr key={item.id} className="border-t hover:bg-gray-50">
                {/* Mã đơn */}
                <td className="px-5 py-3.5 text-center break-all">
                  <Link
                    to={`/orders/order_detail/${item.id}`}
                    className="text-blue-600 font-medium hover:underline"
                  >
                    #{item.code}
                  </Link>
                </td>

                {/* Khách hàng */}
                <td className="px-5 py-3.5 text-center">{item.customerName}</td>

                {/* Số sản phẩm */}
                <td className="px-5 py-3.5 text-center">{item.totalItems}</td>

                {/* Tổng tiền */}
                <td className="px-5 py-3.5 text-center">
                  {item.totalPrice?.toLocaleString("vi-VN")}₫
                </td>

                {/* Phương thức thanh toán */}
                <td className="px-5 py-3.5 text-center">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${
                      item.method === "COD"
                        ? "bg-orange-100 text-orange-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {item.method}
                  </span>
                </td>

                {/* Trạng thái */}
                <td className="px-5 py-3.5 text-center">
                  {nextOptions.length > 0 ? (
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          setPendingChange({
                            id: item.id,
                            newStatus: e.target.value,
                          });
                        }
                      }}
                      className={`cursor-pointer px-2 py-1 text-xs rounded-full font-medium border-0 outline-none ${cfg.style}`}
                      style={{ textAlignLast: "center" }}
                    >
                      <option value="" disabled hidden>
                        {cfg.label}
                      </option>
                      {nextOptions.map((key) => (
                        <option key={key} value={key}>
                          {STATUS_CONFIG[key].label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span
                      className={`px-3 py-1 text-xs rounded-full font-medium ${cfg.style}`}
                    >
                      {cfg.label}
                    </span>
                  )}
                </td>

                {/* Ngày tạo */}
                <td className="px-5 py-3.5 text-center">{item.createdAt}</td>

                {/* Hành động */}
                <td className="px-5 py-3.5">
                  <div className="flex justify-center gap-2">
                    {canCancel(item.status) && (
                      <button
                        onClick={() => setCancelId(item.id)}
                        className="bg-slate-100 hover:bg-slate-200 text-gray-700 px-3 py-1.5 rounded-md text-sm"
                      >
                        Hủy
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          }}
        />

        <AdminPagination totalPages={totalPages} />
      </div>

      {/* Modals */}
      <AdminConfirmStatusModal
        pendingChange={pendingChange}
        config={STATUS_CONFIG}
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingChange(null)}
      />

      {cancelId && (
        <AdminConfirmCancelModal
          onCancel={() => setCancelId(null)}
          onConfirm={() => handleCancel(cancelId)}
        />
      )}
    </>
  );
}

export default ListOrders;
