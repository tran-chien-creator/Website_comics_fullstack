import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { getOrderDetail } from "../../api/orderApi.js";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import { resolveMediaUrl } from "../../utils/mediaUrl";

/* ───────────── STATUS CONFIG ───────────── */

const STATUS_CONFIG = {
  pending: {
    label: "Chờ duyệt",
    style: "bg-yellow-100 text-yellow-700",
    dot: "bg-yellow-400",
    order: 0,
  },
  approved: {
    label: "Đã duyệt",
    style: "bg-blue-100 text-blue-700",
    dot: "bg-blue-400",
    order: 1,
  },
  packing: {
    label: "Đóng gói",
    style: "bg-indigo-100 text-indigo-700",
    dot: "bg-indigo-400",
    order: 2,
  },
  shipping: {
    label: "Xuất kho",
    style: "bg-purple-100 text-purple-700",
    dot: "bg-purple-400",
    order: 3,
  },
  completed: {
    label: "Hoàn thành",
    style: "bg-green-100 text-green-700",
    dot: "bg-green-400",
    order: 4,
  },
  cancelled: {
    label: "Hủy",
    style: "bg-red-100 text-red-600",
    dot: "bg-red-400",
    order: 5,
  },
};

/* ───────────── TIMELINE STEP ───────────── */

function TimelineStep({ entry, isLast }) {
  const cfg = STATUS_CONFIG[entry.status];
  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center">
        <div className={`w-3 h-3 rounded-full shrink-0 mt-1 ${cfg.dot}`} />
        {!isLast && <div className="w-px flex-1 bg-slate-200 mt-1" />}
      </div>
      <div className="pb-5">
        <div className="flex items-center gap-2 mb-0.5">
          <span
            className={`px-2 py-0.5 text-xs rounded-full font-medium ${cfg.style}`}
          >
            {cfg.label}
          </span>
        </div>
        <p className="text-xs text-slate-500">
          {entry.time} · {entry.actor}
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
      <p className="text-sm font-medium text-slate-800">{value}</p>
    </div>
  );
}

/* ───────────── COMPONENT ───────────── */

function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const res = await getOrderDetail(id);
        const data = res.data?.data;
        if (data) {
          setOrder({
            id: data._id,
            code:
              data.orderCode ||
              `ORD-${new Date(data.createdAt).getFullYear()}-${String(data._id).slice(-3)}`,
            customerName: data.userId?.name || "Không rõ",
            email: data.userId?.email || "",
            phone: data.shippingAddress?.phone || "",
            address: `${data.shippingAddress?.address || ""}, ${data.shippingAddress?.ward || ""}, ${data.shippingAddress?.district || ""}, ${data.shippingAddress?.province || ""}`,
            totalItems: data.items?.length || 0,
            totalPrice: data.total || 0,
            method:
              data.paymentMethod?.toUpperCase() === "COD" ? "COD" : "Banking",

            payment:
              data.paymentMethod !== "cod" ? true : data.status === "completed",
            status: data.status || "pending",
            createdAt: new Date(data.createdAt).toLocaleString("vi-VN"),
            note: data.shippingAddress?.note || "",
            products:
              data.items?.map((item) => ({
                name:
                  item.title ||
                  item.comicId?.name ||
                  item.comicId?.title ||
                  "Không rõ",
                thumbnail:
                  resolveMediaUrl(
                    item.image ||
                      item.comicId?.thumbnail ||
                      item.comicId?.image,
                  ) || "https://picsum.photos/60/80",
                quantity: item.quantity || 0,
                price: item.price || 0,
              })) || [],
            statusHistory: [
              {
                status: data.status,
                time: new Date(data.createdAt).toLocaleString("vi-VN"),
                actor: data.userId?.name || "Hệ thống",
              },
            ],
          });
        }
      } catch (err) {
        console.error(err);
        toast.error("Không tải được chi tiết đơn hàng");
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <>
        <AdminBreadcrumb
          items={[
            { label: "Danh sách đơn hàng", to: "/orders/list" },
            { label: "Chi tiết đơn hàng" },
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
          <p className="text-base font-medium">Không tìm thấy đơn hàng</p>
          <Link
            to="/orders/list"
            className="mt-4 text-sm text-indigo-600 hover:underline"
          >
            Quay lại danh sách
          </Link>
        </div>
      </>
    );
  }

  const cfg = STATUS_CONFIG[order.status];

  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Danh sách đơn hàng", to: "/orders/list" },
          { label: "Chi tiết đơn hàng" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        {/* ────────── LEFT ────────── */}
        <div className="col-span-8 space-y-6">
          {/* Thông tin đơn hàng */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-base font-semibold text-slate-800">
                  Chi tiết đơn hàng
                </h2>
                <p className="text-sm text-slate-400 mt-0.5">{order.code}</p>
              </div>
              <span
                className={`px-3 py-1 text-xs rounded-full font-medium ${cfg.style}`}
              >
                {cfg.label}
              </span>
            </div>

            {/* Thông tin khách hàng */}
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
              Thông tin khách hàng
            </h3>
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 mb-6">
              <InfoRow label="Họ tên" value={order.customerName} />
              <InfoRow label="Email" value={order.email} />
              <InfoRow label="Số điện thoại" value={order.phone} />
              <InfoRow label="Ngày đặt" value={order.createdAt} />
              <div className="col-span-2">
                <InfoRow label="Địa chỉ giao hàng" value={order.address} />
              </div>
            </div>

            {/* Thanh toán */}
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3 border-t pt-4">
              Thanh toán
            </h3>
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              <InfoRow label="Phương thức" value={order.method} />
              <div>
                <p className="text-xs text-slate-400 mb-0.5">Trạng thái</p>
                <span
                  className={`px-2 py-0.5 text-xs rounded-full font-medium ${order.payment ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}
                >
                  {order.payment ? "Đã thanh toán" : "Chưa thanh toán"}
                </span>
              </div>
            </div>
          </div>

          {/* Danh sách sản phẩm */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">
              Sản phẩm đặt mua
            </h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-slate-400 border-b">
                  <th className="pb-2 text-left font-medium">Hình ảnh</th>
                  <th className="pb-2 text-left font-medium">Tên sản phẩm</th>
                  <th className="pb-2 text-center font-medium">Số lượng</th>
                  <th className="pb-2 text-right font-medium">Thành tiền</th>
                </tr>
              </thead>
              <tbody>
                {order.products.map((p, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="py-3">
                      <img
                        src={p.thumbnail}
                        alt={p.name}
                        className="w-10 h-14 object-cover rounded shadow-sm"
                      />
                    </td>
                    <td className="py-3 text-slate-800">{p.name}</td>
                    <td className="py-3 text-center text-slate-600">
                      {p.quantity}
                    </td>
                    <td className="py-3 text-right font-medium text-slate-800">
                      {p.price.toLocaleString("vi-VN")}₫
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Tổng tiền */}
            <div className="flex justify-end border-t pt-4 mt-2">
              <div className="text-right">
                <p className="text-xs text-slate-400 mb-0.5">
                  Tổng giá trị đơn
                </p>
                <p className="text-xl font-bold text-indigo-600">
                  {order.totalPrice.toLocaleString("vi-VN")}₫
                </p>
              </div>
            </div>
          </div>

          {/* Ghi chú */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">
              Ghi chú
            </h3>
            {order.note ? (
              <p className="text-sm text-slate-600 leading-relaxed">
                {order.note}
              </p>
            ) : (
              <p className="text-sm text-slate-400 italic">Không có ghi chú.</p>
            )}
          </div>
        </div>

        {/* ────────── RIGHT ────────── */}
        <div className="col-span-4 self-start sticky top-6 space-y-6">
          {/* Lịch sử trạng thái */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-sm font-semibold text-slate-700 mb-5">
              Lịch sử trạng thái
            </h3>
            <div>
              {order.statusHistory.map((entry, index) => (
                <TimelineStep
                  key={index}
                  entry={entry}
                  isLast={index === order.statusHistory.length - 1}
                />
              ))}
            </div>
          </div>

          {/* Hành động */}
          {/* Hành động */}
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-4">
              Hành động
            </h3>
            <div className="space-y-2">
              {(order.status === "pending" || order.status === "approved") && (
                <button className="w-full flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 py-2.5 rounded-lg text-sm font-medium border border-red-200 transition-colors">
                  Hủy đơn hàng
                </button>
              )}
              <button className="w-full flex items-center justify-center gap-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 py-2.5 rounded-lg text-sm font-medium border border-emerald-200 transition-colors">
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
              <Link
                to="/orders/list"
                className="w-full flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium border transition-colors"
              >
                Quay lại danh sách
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default OrderDetail;
