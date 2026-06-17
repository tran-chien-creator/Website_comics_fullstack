import { useMemo, useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ChevronRight,
  Tag,
  Truck,
  Shield,
  RotateCcw,
  ArrowLeft,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { useCart } from "../../contexts/CartContext";
import { getMeApi } from "../../apis/authApi.js";
import couponApi from "../../apis/couponApi.js";
import CouponPopup from "../../components/CouponModel";

/* ───────── Helpers ───────── */
const formatVnd = (v) => `${Number(v || 0).toLocaleString("vi-VN")}đ`;

function mediaUrl(path) {
  if (!path) return "";
  return String(path).startsWith("http")
    ? path
    : `http://localhost:5000${path}`;
}

function normalizeRow(item) {
  const populated =
    item.comicId &&
    typeof item.comicId === "object" &&
    item.comicId !== null &&
    (item.comicId._id || item.comicId.id);
  const comic = populated ? item.comicId : null;
  const id = String(
    comic?._id ??
      comic?.id ??
      item?.comicId?._id ??
      item?.comicId?.id ??
      item.comicId ??
      "",
  );
  const title = comic?.title || comic?.name || item.name || "Sản phẩm";
  const thumb = comic?.thumbnail ?? item.thumbnail;
  const slug = comic?.slug || item.slug || "";
  const stock =
    comic?.stock != null && comic.stock !== "" ? Number(comic.stock) : 9999;
  return {
    id,
    title,
    image: mediaUrl(thumb),
    price: Number(item.price) || 0,
    oldPrice: comic?.oldPrice != null ? Number(comic.oldPrice) : null,
    qty: Number(item.quantity) || 1,
    stock,
    slug: slug || id,
  };
}

/* ───────── CartItem ───────── */
function CartItem({ item, checked, onToggle, onQtyChange, onRemove }) {
  const discount =
    item.oldPrice && item.oldPrice > item.price
      ? Math.round((1 - item.price / item.oldPrice) * 100)
      : null;

  return (
    <div className="flex gap-3 py-5 border-b border-gray-200 last:border-0">
      <label className="flex items-center shrink-0 cursor-pointer self-center">
        <input
          type="checkbox"
          checked={checked}
          onChange={() => onToggle(item.id)}
          className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
          aria-label={`Chọn ${item.title}`}
        />
      </label>
      <Link to={`/comic/${item.slug}`} className="shrink-0">
        <img
          src={item.image || "https://via.placeholder.com/200x280?text=Comic"}
          alt={item.title}
          className="w-20 h-28 object-cover rounded-xl border border-gray-200"
        />
      </Link>

      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <Link
            to={`/comic/${item.slug}`}
            className="text-sm font-semibold text-gray-800 hover:text-blue-600 transition line-clamp-2"
          >
            {item.title}
          </Link>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-base font-bold text-red-600">
              {formatVnd(item.price)}
            </span>
            {item.oldPrice != null && item.oldPrice > item.price && (
              <span className="text-xs text-gray-400 line-through">
                {formatVnd(item.oldPrice)}
              </span>
            )}
            {discount != null && (
              <span className="text-xs bg-red-50 text-red-500 font-semibold px-1.5 py-0.5 rounded">
                -{discount}%
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center border rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => onQtyChange(item.id, item.qty - 1)}
              disabled={item.qty <= 1}
              className="px-3 py-2 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Minus size={14} />
            </button>
            <span className="w-10 text-center text-sm font-semibold">
              {item.qty}
            </span>
            <button
              type="button"
              onClick={() => onQtyChange(item.id, item.qty + 1)}
              disabled={item.qty >= item.stock}
              className="px-3 py-2 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-gray-800">
              {formatVnd(item.price * item.qty)}
            </span>
            <button
              type="button"
              onClick={() => onRemove(item.id)}
              className="text-gray-300 hover:text-red-500 transition"
              aria-label="Xoá"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ───────── Page ───────── */
export default function CartPage() {
  const navigate = useNavigate();
  const { cartItems, updateQuantity, removeFromCart, loading } = useCart();

  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const prevItemIdsRef = useRef([]);

  const [coupon, setCoupon] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [appliedCouponData, setAppliedCouponData] = useState(null);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [userTier, setUserTier] = useState("bronze");
  const [showCouponPopup, setShowCouponPopup] = useState(false);

  const items = useMemo(
    () => (Array.isArray(cartItems) ? cartItems.map(normalizeRow) : []),
    [cartItems],
  );

  /* Đồng bộ chọn: mặc định tất cả được tích; sản phẩm mới thêm cũng được tích */
  useEffect(() => {
    const ids = items.map((i) => i.id);
    const prevIds = prevItemIdsRef.current;

    setSelectedIds((sel) => {
      const next = new Set();
      for (const id of ids) {
        if (sel.has(id)) next.add(id);
        else if (!prevIds.includes(id)) next.add(id);
      }
      if (prevIds.length === 0 && ids.length > 0) {
        ids.forEach((id) => next.add(id));
      }
      return next;
    });

    prevItemIdsRef.current = ids;
  }, [items]);

  const selectedItems = useMemo(
    () => items.filter((i) => selectedIds.has(i.id)),
    [items, selectedIds],
  );

  const allSelected =
    items.length > 0 && items.every((i) => selectedIds.has(i.id));
  const someSelected = items.some((i) => selectedIds.has(i.id));

  const toggleItem = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(items.map((i) => i.id)));
    }
  };

  useEffect(() => {
    const loadUserInfo = async () => {
      const token = localStorage.getItem("accessToken");
      if (!token) return; // Nếu không có token, khỏi gọi API đỡ tốn request và đỡ lỗi
      try {
        const res = await getMeApi();
        const user = res?.data?.user;
        if (user?.tier) {
          setUserTier(user.tier);
        }
      } catch (err) {
        if (err.response?.status !== 401) {
          console.error("Failed to load user info:", err);
        }
      }
    };

    const loadCoupons = async () => {
      try {
        const res = await couponApi.getActiveCoupons();
        setAvailableCoupons(res.data || []);
      } catch (err) {
        console.error("Failed to load coupons:", err);
      }
    };

    loadUserInfo();
    loadCoupons();
  }, []);

  const handleQtyChange = async (id, newQty) => {
    if (newQty < 1) return;
    const row = items.find((i) => i.id === id);
    if (!row) return;
    try {
      await updateQuantity(id, Math.min(newQty, row.stock));
    } catch {
      //
    }
  };

  const handleRemove = async (id) => {
    try {
      await removeFromCart(id);
    } catch {
      //
    }
  };

  const findCoupon = (code) =>
    availableCoupons.find(
      (item) => item.code?.toUpperCase() === code.toUpperCase(),
    );

  const getCouponDiscount = (couponData, subtotal) => {
    if (!couponData) return 0;
    if (couponData.discountType === "percentage") {
      const discount = Math.round(subtotal * (couponData.discountValue / 100));
      if (couponData.maxDiscount && discount > couponData.maxDiscount) {
        return couponData.maxDiscount;
      }
      return discount;
    }
    return couponData.discountValue || 0;
  };

  /* Áp dụng mã — dùng chung cho cả nhập tay lẫn chọn từ popup */
  const applyCode = async (code) => {
    const upper = code.toUpperCase();
    const matchedCoupon = findCoupon(upper);

    if (!matchedCoupon) {
      setCouponError("Mã giảm giá không hợp lệ hoặc đã hết hạn.");
      setCouponApplied(false);
      setCoupon("");
      setAppliedCouponData(null);
      localStorage.removeItem("appliedCoupon");
      return;
    }

    try {
      await couponApi.validateCoupon({
        code: upper,
        subtotal,
        userTier,
      });

      setCoupon(upper);
      setCouponInput(upper);
      setCouponApplied(true);
      setAppliedCouponData(matchedCoupon);
      setCouponError("");
      localStorage.setItem(
        "appliedCoupon",
        JSON.stringify({
          code: upper,
          data: matchedCoupon,
        }),
      );
    } catch (err) {
      const errorMessage =
        err?.response?.data?.message ||
        "Mã giảm giá không hợp lệ hoặc đã hết hạn.";
      setCouponError(errorMessage);
      setCouponApplied(false);
      setCoupon("");
      setAppliedCouponData(null);
      localStorage.removeItem("appliedCoupon");
    }
  };

  const handleApplyCoupon = () => {
    if (!couponInput.trim()) return;
    applyCode(couponInput.trim());
  };

  const handleCheckout = () => {
    if (selectedItems.length === 0) return;
    if (!couponApplied) {
      localStorage.removeItem("appliedCoupon");
    }
    navigate("/checkout", {
      state: { selectedIds: selectedItems.map((i) => i.id) },
    });
  };

  /* Tính toán theo sản phẩm đã chọn */
  const subtotal = selectedItems.reduce((s, i) => s + i.price * i.qty, 0);
  const totalQty = selectedItems.reduce((s, i) => s + i.qty, 0);
  const shipping = subtotal >= 300000 ? 0 : 14000;
  const discount = couponApplied
    ? getCouponDiscount(appliedCouponData, subtotal)
    : 0;
  const couponLabel = appliedCouponData
    ? appliedCouponData.discountType === "percentage"
      ? `giảm ${appliedCouponData.discountValue}%`
      : `giảm ${formatVnd(appliedCouponData.discountValue)}`
    : "";
  const total = subtotal + shipping - discount;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <Loader2 className="h-10 w-10 animate-spin text-blue-600" aria-hidden />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 w-full py-16 text-center">
            <ShoppingBag size={48} className="text-gray-200 mx-auto mb-4" />
            <h2 className="text-lg font-bold text-gray-800 mb-2">
              Giỏ hàng trống
            </h2>
            <p className="text-sm text-gray-500 mb-6">
              Bạn chưa thêm sản phẩm nào vào giỏ hàng.
            </p>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition"
            >
              <ShoppingBag size={16} />
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <nav className="flex items-center gap-1.5 text-xs text-gray-400 mb-6">
          <Link to="/" className="hover:text-blue-500 transition-colors">
            Trang chủ
          </Link>
          <ChevronRight size={12} />
          <span className="text-gray-700 font-medium">Giỏ hàng</span>
        </nav>

        <h1 className="text-xl font-bold text-gray-900 mb-6">
          Giỏ hàng (
          {items.reduce((s, i) => s + i.qty, 0)} sản phẩm)
        </h1>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left */}
          <div className="flex-1 min-w-0 space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 px-6">
              <div className="flex items-center gap-3 py-4 border-b border-gray-200">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected && !allSelected;
                    }}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                  <span className="text-sm font-semibold text-gray-700">
                    Chọn tất cả ({items.length})
                  </span>
                </label>
              </div>
              {items.map((item) => (
                <CartItem
                  key={item.id}
                  item={item}
                  checked={selectedIds.has(item.id)}
                  onToggle={toggleItem}
                  onQtyChange={handleQtyChange}
                  onRemove={handleRemove}
                />
              ))}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  {
                    icon: <Truck size={18} />,
                    title: "Miễn phí vận chuyển",
                    desc: "Đơn hàng từ 300.000đ",
                  },
                  {
                    icon: <RotateCcw size={18} />,
                    title: "Đổi trả 7 ngày",
                    desc: "Nếu hàng lỗi hoặc sai",
                  },
                  {
                    icon: <Shield size={18} />,
                    title: "Hàng chính hãng",
                    desc: "Cam kết 100% chính hãng",
                  },
                ].map(({ icon, title, desc }) => (
                  <div key={title} className="flex items-start gap-3">
                    <span className="text-blue-500 mt-0.5 shrink-0">
                      {icon}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {title}
                      </p>
                      <p className="text-xs text-gray-400">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Link
              to="/categories"
              className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 transition"
            >
              <ArrowLeft size={15} /> Tiếp tục mua sắm
            </Link>
          </div>

          {/* Right */}
          <div className="lg:w-96 shrink-0 space-y-4">
            {/* ── Coupon section ── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <Tag size={15} className="text-blue-500" />
                Mã giảm giá
              </h3>

              {/* Button mở popup */}
              <button
                type="button"
                onClick={() => setShowCouponPopup(true)}
                className="w-full flex items-center justify-between border border-dashed border-blue-300 rounded-xl px-4 py-2.5 text-sm text-blue-600 hover:bg-blue-50 transition mb-3"
              >
                <span className="flex items-center gap-2">
                  <Tag size={14} />
                  Xem tất cả mã giảm giá
                </span>
                <ChevronDown size={15} />
              </button>

              {/* Nhập tay */}
              <div className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    setCouponError("");
                  }}
                  placeholder="Nhập mã hoặc chọn từ danh sách..."
                  className="flex-1 border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition"
                >
                  Áp dụng
                </button>
              </div>

              {couponError && (
                <p className="text-xs text-red-500 mt-2">{couponError}</p>
              )}
              {couponApplied && appliedCouponData && (
                <p className="text-xs text-green-600 mt-2 font-medium">
                  ✓ Đã áp dụng mã <span className="font-bold">{coupon}</span> —{" "}
                  {couponLabel}
                </p>
              )}
            </div>

            {/* Order summary */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-4">
                Tóm tắt đơn hàng
              </h3>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Tạm tính ({totalQty} sản phẩm đã chọn)</span>
                  <span>{formatVnd(subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Phí vận chuyển</span>
                  {shipping === 0 ? (
                    <span className="text-green-600 font-medium">Miễn phí</span>
                  ) : (
                    <span>{formatVnd(shipping)}</span>
                  )}
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Giảm giá ({coupon})</span>
                    <span>-{formatVnd(discount)}</span>
                  </div>
                )}
                {shipping > 0 && subtotal < 300000 && (
                  <div className="p-3 bg-blue-50 rounded-lg text-xs text-blue-700">
                    Mua thêm{" "}
                    <span className="font-bold">
                      {formatVnd(300000 - subtotal)}
                    </span>{" "}
                    để được miễn phí vận chuyển!
                  </div>
                )}
              </div>

              <div className="border-t border-gray-200 mt-4 pt-4 flex justify-between items-center">
                <span className="font-bold text-gray-900">Tổng cộng</span>
                <span className="text-xl font-bold text-red-600">
                  {formatVnd(total)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                disabled={selectedItems.length === 0}
                className="mt-4 w-full bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2"
              >
                Tiến hành thanh toán
                <ChevronRight size={16} />
              </button>
              {selectedItems.length === 0 && (
                <p className="text-xs text-red-500 text-center mt-2">
                  Vui lòng chọn ít nhất một sản phẩm để thanh toán
                </p>
              )}

              <p className="text-xs text-gray-400 text-center mt-3">
                Bằng cách đặt hàng, bạn đồng ý với{" "}
                <Link to="/terms" className="underline hover:text-gray-600">
                  điều khoản dịch vụ
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Coupon popup */}
      <CouponPopup
        isOpen={showCouponPopup}
        onClose={() => setShowCouponPopup(false)}
        onApply={applyCode}
        coupons={availableCoupons}
      />
    </div>
  );
}
