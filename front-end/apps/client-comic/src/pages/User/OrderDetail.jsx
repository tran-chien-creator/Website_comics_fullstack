import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  CreditCard,
  Hash,
  Calendar,
  ChevronRight,
} from "lucide-react";
import AccountSidebar from "../../components/AccountSidebar.jsx";
import { getOrderDetailApi } from "../../apis/userOrdersApi.js";

/* ─────────────────────────── constants ──────────────────────────── */

const STATUS_CONFIG = {
  pending: {
    label: "Chờ duyệt",
    color: "text-amber-600",
    bg: "bg-amber-50",
    border: "border-amber-200",
    dot: "bg-amber-400",
    icon: Clock,
    step: 0,
  },
  approved: {
    label: "Đã duyệt",
    color: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-400",
    icon: Package,
    step: 1,
  },
  packing: {
    label: "Đang đóng gói",
    color: "text-orange-600",
    bg: "bg-orange-50",
    border: "border-orange-200",
    dot: "bg-orange-400",
    icon: Package,
    step: 2,
  },
  shipping: {
    label: "Đang vận chuyển",
    color: "text-indigo-600",
    bg: "bg-indigo-50",
    border: "border-indigo-200",
    dot: "bg-indigo-400",
    icon: Truck,
    step: 3,
  },
  completed: {
    label: "Hoàn thành",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
    icon: CheckCircle,
    step: 4,
  },
  cancelled: {
    label: "Đã huỷ",
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    dot: "bg-red-400",
    icon: XCircle,
    step: -1,
  },
};

const PROGRESS_STEPS = [
  { key: "pending", label: "Chờ duyệt", icon: Clock },
  { key: "approved", label: "Đã duyệt", icon: Package },
  { key: "packing", label: "Đóng gói", icon: Package },
  { key: "shipping", label: "Vận chuyển", icon: Truck },
  { key: "completed", label: "Hoàn thành", icon: CheckCircle },
];

/* ─────────────────────────── helpers ────────────────────────────── */

const formatPrice = (price) => Number(price || 0).toLocaleString("vi-VN") + "đ";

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

/* ─────────────────────── sub-components ─────────────────────────── */

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border ${cfg.color} ${cfg.bg} ${cfg.border}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      <Icon size={13} />
      {cfg.label}
    </span>
  );
}

function ProgressTracker({ status }) {
  const currentStep = STATUS_CONFIG[status]?.step ?? 0;
  if (status === "cancelled") {
    return (
      <div className="flex items-center gap-2 text-sm text-red-500 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
        <XCircle size={16} />
        Đơn hàng đã bị huỷ
      </div>
    );
  }
  return (
    <div className="flex items-center w-full">
      {PROGRESS_STEPS.map((step, idx) => {
        const Icon = step.icon;
        const done = idx <= currentStep;
        const active = idx === currentStep;
        return (
          <div
            key={step.key}
            className="flex items-center flex-1 last:flex-none"
          >
            {/* node */}
            <div className="flex flex-col items-center gap-1 min-w-[56px]">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-300
                  ${active ? "border-blue-500 bg-blue-500 text-white shadow-md shadow-blue-200" : ""}
                  ${done && !active ? "border-emerald-500 bg-emerald-500 text-white" : ""}
                  ${!done ? "border-gray-200 bg-white text-gray-300" : ""}
                `}
              >
                <Icon size={14} />
              </div>
              <span
                className={`text-[10px] font-medium text-center leading-tight ${
                  active
                    ? "text-blue-600"
                    : done
                      ? "text-emerald-600"
                      : "text-gray-400"
                }`}
              >
                {step.label}
              </span>
            </div>
            {/* connector */}
            {idx < PROGRESS_STEPS.length - 1 && (
              <div className="flex-1 h-0.5 mx-1 mb-4 rounded-full">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    idx < currentStep ? "bg-emerald-400" : "bg-gray-200"
                  }`}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function InfoCard({ icon: Icon, title, children }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-7 h-7 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center">
          <Icon size={14} className="text-gray-500" />
        </div>
        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
          {title}
        </h3>
      </div>
      {children}
    </div>
  );
}

function OrderItemRow({ item, isLast }) {
  return (
    <div
      className={`flex gap-4 py-4 ${!isLast ? "border-b border-gray-100" : ""}`}
    >
      {/* thumbnail */}
      {item.thumbnail ? (
        <img
          src={item.thumbnail}
          alt={item.title}
          className="w-20 h-28 object-cover rounded-lg border border-gray-100"
        />
      ) : (
        <div className="w-16 h-16 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0">
          <Package size={20} className="text-gray-300" />
        </div>
      )}

      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-800 leading-snug line-clamp-2">
          {item.title || item.name || "Sản phẩm"}
        </p>
        {item.variant && (
          <p className="text-xs text-gray-400 mt-0.5">{item.variant}</p>
        )}
        <div className="flex items-center gap-3 mt-2">
          {item.price && (
            <span className="text-xs text-gray-500">
              {formatPrice(item.price)} / quyển
            </span>
          )}
          {item.quantity && (
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">
              x{item.quantity}
            </span>
          )}
        </div>
      </div>

      {item.price && item.quantity && (
        <div className="text-sm font-semibold text-gray-800 shrink-0 self-center">
          {formatPrice(Number(item.price) * Number(item.quantity))}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── main page ────────────────────────────── */

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDetail = useCallback(async () => {
    if (!id) return;

    setLoading(true);
    setError("");

    try {
      const res = await getOrderDetailApi(id);
      console.log(res.data);
      setOrder(res?.data?.order ?? null);
    } catch (err) {
      setError(
        err.response?.data?.message || "Không tải được thông tin đơn hàng.",
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  /* ── skeleton ── */
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-7xl px-4 lg:px-6 flex flex-col md:flex-row gap-6">
          <AccountSidebar />
          <main className="flex-1 space-y-4">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-xl h-28 animate-pulse border border-gray-100"
              />
            ))}
          </main>
        </div>
      </div>
    );
  }

  /* ── error ── */
  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-7xl px-4 lg:px-6 flex flex-col md:flex-row gap-6">
          <AccountSidebar />
          <main className="flex-1 flex flex-col items-center justify-center py-20 gap-4 text-center">
            <XCircle size={40} className="text-red-300" />
            <p className="text-gray-500 text-sm">
              {error || "Không tìm thấy đơn hàng."}
            </p>
            <button
              onClick={() => navigate(-1)}
              className="text-sm text-blue-500 hover:underline flex items-center gap-1"
            >
              <ArrowLeft size={14} /> Quay lại
            </button>
          </main>
        </div>
      </div>
    );
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const subtotal = order.subtotal ?? order.total ?? 0;
  const shippingFee = order.shippingFee ?? 0;
  const discount = order.discount ?? 0;
  const total = order.total ?? 0;

  return (
    <div className="min-h-screen bg-gray-50 p-6 text-gray-800">
      <div className="mx-auto max-w-7xl px-4 lg:px-6 flex flex-col md:flex-row gap-6">
        <AccountSidebar />

        <main className="flex-1 space-y-4">
          {/* ── header ── */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate(-1)}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
              >
                <ArrowLeft size={15} className="text-gray-500" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-gray-800">
                    Đơn hàng
                  </h2>
                  <span className="text-sm font-mono text-gray-500 bg-gray-50 border border-gray-200 rounded px-2 py-0.5">
                    #{order.id}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                  <Calendar size={11} />
                  {formatDate(order.date)}
                </p>
              </div>
            </div>
            <StatusBadge status={order.status} />
          </div>

          {/* ── progress tracker ── */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-5">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
              Trạng thái đơn hàng
            </p>
            <ProgressTracker status={order.status} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* ── left column ── */}
            <div className="lg:col-span-2 space-y-4">
              {/* products */}
              <InfoCard icon={Package} title="Sản phẩm">
                <div>
                  {items.length > 0 ? (
                    items.map((item, idx) => (
                      <OrderItemRow
                        key={idx}
                        item={item}
                        isLast={idx === items.length - 1}
                      />
                    ))
                  ) : (
                    <p className="text-sm text-gray-400 py-4 text-center">
                      Không có sản phẩm
                    </p>
                  )}
                </div>
              </InfoCard>

              {/* shipping address */}
              {order.address && (
                <InfoCard icon={MapPin} title="Địa chỉ giao hàng">
                  <div className="text-sm space-y-1.5 text-gray-600">
                    {order.address.name && (
                      <p className="font-medium text-gray-800">
                        {order.address.name}
                      </p>
                    )}
                    {order.address.phone && (
                      <p className="text-gray-500">{order.address.phone}</p>
                    )}
                    <p>
                      {[
                        order.address.street,
                        order.address.ward,
                        order.address.district,
                        order.address.city,
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  </div>
                </InfoCard>
              )}
            </div>

            {/* ── right column ── */}
            <div className="space-y-4">
              {/* payment summary */}
              <InfoCard icon={CreditCard} title="Thanh toán">
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between text-gray-500">
                    <span>Tạm tính</span>
                    <span className="text-gray-700">
                      {formatPrice(subtotal)}
                    </span>
                  </div>

                  {shippingFee > 0 && (
                    <div className="flex justify-between text-gray-500">
                      <span>Phí vận chuyển</span>
                      <span className="text-gray-700">
                        {formatPrice(shippingFee)}
                      </span>
                    </div>
                  )}

                  {discount > 0 && (
                    <div className="flex justify-between text-gray-500">
                      <span>Giảm giá</span>
                      <span className="text-emerald-600">
                        −{formatPrice(discount)}
                      </span>
                    </div>
                  )}

                  <div className="pt-2.5 border-t border-dashed border-gray-200 flex justify-between items-center">
                    <span className="font-semibold text-gray-800">
                      Tổng cộng
                    </span>
                    <span className="text-lg font-bold text-gray-900">
                      {formatPrice(total)}
                    </span>
                  </div>

                  {order.paymentMethod && (
                    <div className="pt-2 border-t border-gray-100 flex justify-between text-xs text-gray-400">
                      <span>Phương thức</span>
                      <span className="font-medium text-gray-600">
                        {order.paymentMethod}
                      </span>
                    </div>
                  )}

                  {order.paymentStatus && (
                    <div className="flex justify-between text-xs text-gray-400">
                      <span>Thanh toán</span>
                      <span
                        className={`font-medium ${
                          order.paymentStatus === "paid"
                            ? "text-emerald-600"
                            : "text-amber-500"
                        }`}
                      >
                        {order.paymentStatus === "paid"
                          ? "Đã thanh toán"
                          : "Chưa thanh toán"}
                      </span>
                    </div>
                  )}
                </div>
              </InfoCard>

              {/* order meta */}
              <InfoCard icon={Hash} title="Thông tin đơn">
                <div className="space-y-2 text-xs text-gray-500">
                  <div className="flex justify-between gap-2">
                    <span>Mã đơn</span>
                    <span className="font-mono font-medium text-gray-700 truncate">
                      {order.id}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span>Ngày đặt</span>
                    <span className="text-gray-700">
                      {formatDate(order.date)}
                    </span>
                  </div>
                  {order.updatedAt && (
                    <div className="flex justify-between gap-2">
                      <span>Cập nhật</span>
                      <span className="text-gray-700">
                        {formatDate(order.updatedAt)}
                      </span>
                    </div>
                  )}
                  {order.note && (
                    <div className="pt-2 border-t border-gray-100">
                      <p className="text-gray-400 mb-1">Ghi chú</p>
                      <p className="text-gray-600 italic">"{order.note}"</p>
                    </div>
                  )}
                </div>
              </InfoCard>

              {/* actions */}
              {order.status === "pending" && (
                <button
                  type="button"
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-red-500 text-sm font-medium hover:bg-red-50 transition-colors"
                  onClick={() => {
                    /* TODO: call cancel API */
                  }}
                >
                  <XCircle size={15} />
                  Huỷ đơn hàng
                </button>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
