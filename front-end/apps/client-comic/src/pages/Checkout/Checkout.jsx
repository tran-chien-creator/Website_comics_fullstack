import { useState, useMemo, useEffect, useCallback } from "react";
import Select from "react-select";
import { createOrderApi } from "../../apis/orderApi.js";
import paymentApi from "../../apis/paymentApi.js";
import { useCart } from "../../contexts/CartContext";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  ChevronRight,
  MapPin,
  CreditCard,
  Truck,
  Shield,
  Tag,
  Banknote,
  ChevronDown,
} from "lucide-react";
import { getMeApi } from "../../apis/authApi.js";
import couponApi from "../../apis/couponApi.js";
import CouponPopup from "../../components/CouponModel";

/* ───────── Helpers ───────── */
const formatVnd = (v) => `${Number(v || 0).toLocaleString("vi-VN")}đ`;

const EMPTY_FORM_ERRORS = {
  name: "",
  phone: "",
  email: "",
  province: "",
  district: "",
  ward: "",
  address: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^0(3|5|7|8|9)\d{8}$/;
const NAME_REGEX = /^[\p{L}\s.'-]{2,}$/u;

function validateCheckoutForm(form) {
  const errs = { ...EMPTY_FORM_ERRORS };

  const name = form.name.trim();
  if (!name) errs.name = "Vui lòng nhập họ và tên.";
  else if (name.length < 2) errs.name = "Họ và tên phải có ít nhất 2 ký tự.";
  else if (name.length > 100) errs.name = "Họ và tên không được quá 100 ký tự.";
  else if (!NAME_REGEX.test(name))
    errs.name = "Họ và tên chỉ được chứa chữ cái.";

  const phone = form.phone.trim().replace(/\s/g, "");
  if (!phone) errs.phone = "Vui lòng nhập số điện thoại.";
  else if (!PHONE_REGEX.test(phone))
    errs.phone =
      "Số điện thoại không hợp lệ (10 số, bắt đầu bằng 0, ví dụ: 0901234567).";

  const email = form.email.trim();
  if (!email) errs.email = "Vui lòng nhập email.";
  else if (!EMAIL_REGEX.test(email)) errs.email = "Email không đúng định dạng.";

  if (!form.province?.trim()) errs.province = "Vui lòng chọn tỉnh / thành phố.";
  if (!form.district?.trim()) errs.district = "Vui lòng chọn quận / huyện.";
  if (!form.ward?.trim()) errs.ward = "Vui lòng chọn phường / xã.";

  const address = form.address.trim();
  if (!address) errs.address = "Vui lòng nhập địa chỉ cụ thể.";
  else if (address.length < 5)
    errs.address = "Địa chỉ cụ thể phải có ít nhất 5 ký tự.";

  return errs;
}

function hasFormErrors(errs) {
  return Object.values(errs).some(Boolean);
}

/* ───────── Checkout Page ───────── */
export default function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const buyNowId = location.state?.buyNowId
    ? String(location.state.buyNowId)
    : null;
  const selectedIdsFromCart = useMemo(() => {
    const ids = location.state?.selectedIds;
    if (!Array.isArray(ids) || ids.length === 0) return null;
    return new Set(ids.map(String));
  }, [location.state?.selectedIds]);
  const { cartItems, clearCart, loading } = useCart();

  /* Media URL helper */
  function mediaUrl(path) {
    if (!path) return "https://via.placeholder.com/200x280?text=Comic";
    return String(path).startsWith("http")
      ? path
      : `http://localhost:5000${path}`;
  }

  /* Normalize cart items */
  const normalizeRow = useCallback((item) => {
    const comic = item.comicId;
    return {
      id: String(comic?._id || item.comicId),
      title: comic?.title || item.name || "Sản phẩm",
      image: mediaUrl(comic?.thumbnail || item.thumbnail),
      price: Number(item.price) || 0,
      oldPrice: comic?.oldPrice ?? null,
      qty: Number(item.quantity) || 1,
      stock: comic?.stock ?? 9999,
      slug: comic?.slug || item.slug || "",
    };
  }, []);

  const items = useMemo(() => {
    const list = Array.isArray(cartItems) ? cartItems.map(normalizeRow) : [];
    if (buyNowId) return list.filter((i) => i.id === buyNowId);
    if (selectedIdsFromCart) {
      return list.filter((i) => selectedIdsFromCart.has(i.id));
    }
    return list;
  }, [cartItems, normalizeRow, buyNowId, selectedIdsFromCart]);

  /* Computed */
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);

  /* Location states */
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);
  const [loadingProvince, setLoadingProvince] = useState(false);
  const [loadingDistrict, setLoadingDistrict] = useState(false);
  const [loadingWard, setLoadingWard] = useState(false);

  /* Form state */
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    province: "",
    district: "",
    ward: "",
    address: "",
    note: "",
  });

  const [shipping, setShipping] = useState("standard");
  const [payment, setPayment] = useState("cod");
  const [placing, setPlacing] = useState(false);
  const [errors, setErrors] = useState(EMPTY_FORM_ERRORS);

  /* ── Coupon state ── */
  const [couponInput, setCouponInput] = useState("");
  const [couponErr, setCouponErr] = useState("");
  const [couponOk, setCouponOk] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState("");
  const [showCouponPopup, setShowCouponPopup] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [appliedCouponData, setAppliedCouponData] = useState(null);

  /* Load user data */
  useEffect(() => {
    const loadUserData = async () => {
      try {
        const res = await getMeApi();
        const user = res?.data?.user;
        if (user) {
          setForm((f) => ({
            ...f,
            name: user.name || "",
            phone: user.phone || "",
            email: user.email || "",
            province: user.province || "",
            district: user.district || "",
            ward: user.ward || "",
            address: user.address || "",
          }));
        }
      } catch (err) {
        console.error("Failed to load user data:", err);
      }
    };
    loadUserData();
  }, []);

  /* Load available coupons + restore applied coupon from Cart */
  useEffect(() => {
    const loadCoupons = async () => {
      try {
        const res = await couponApi.getActiveCoupons();
        setAvailableCoupons(res.data);
      } catch (err) {
        console.error("Failed to load coupons:", err);
      }
    };

    const restoreCoupon = async () => {
      try {
        let userTierValue = "bronze";

        try {
          const userRes = await getMeApi();
          userTierValue = userRes?.data?.user?.tier || "bronze";
        } catch {
          // guest dùng bronze
        }

        const savedCoupon = localStorage.getItem("appliedCoupon");

        if (!savedCoupon) return;

        const { code } = JSON.parse(savedCoupon);

        const res = await couponApi.validateCoupon({
          code,
          subtotal,
          userTier: userTierValue,
        });

        if (res.data?.valid) {
          setAppliedCoupon(code);
          setCouponInput(code);
          setAppliedCouponData(res.data.coupon);
          setCouponOk(true);
        }
      } catch (err) {
        console.error(err);
      }
    };

    loadCoupons();
    restoreCoupon();
  }, [subtotal]);

  /* Load districts when province changes */
  useEffect(() => {
    if (form.province && provinces.length > 0) {
      const provinceOption = provinces.find((p) => p.name === form.province);
      if (provinceOption) {
        const fetchDistricts = async () => {
          try {
            setLoadingDistrict(true);
            const res = await fetch(
              `https://provinces.open-api.vn/api/p/${provinceOption.code}?depth=2`,
            );
            const data = await res.json();
            setDistricts(data.districts || []);
          } catch (err) {
            console.error(err);
          } finally {
            setLoadingDistrict(false);
          }
        };
        fetchDistricts();
      }
    } else {
      setDistricts([]);
      setWards([]);
    }
  }, [form.province, provinces]);

  /* Load wards when district changes */
  useEffect(() => {
    if (form.district && districts.length > 0) {
      const districtOption = districts.find((d) => d.name === form.district);
      if (districtOption) {
        const fetchWards = async () => {
          try {
            setLoadingWard(true);
            const res = await fetch(
              `https://provinces.open-api.vn/api/d/${districtOption.code}?depth=2`,
            );
            const data = await res.json();
            setWards(data.wards || []);
          } catch (err) {
            console.error(err);
          } finally {
            setLoadingWard(false);
          }
        };
        fetchWards();
      }
    } else {
      setWards([]);
    }
  }, [form.district, districts]);

  const clearError = (key) => {
    setErrors((prev) => (prev[key] ? { ...prev, [key]: "" } : prev));
  };

  const setField = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    clearError(k);
  };

  /* Fetch provinces */
  useEffect(() => {
    const fetchProvinces = async () => {
      try {
        setLoadingProvince(true);
        const res = await fetch("https://provinces.open-api.vn/api/p/");
        const data = await res.json();
        setProvinces(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingProvince(false);
      }
    };
    fetchProvinces();
  }, []);

  /* Shipping & Payment */
  const SHIPPING_METHODS = [
    {
      id: "standard",
      label: "Giao hàng tiêu chuẩn",
      desc: "3–5 ngày làm việc",
      price: 14000,
    },
    {
      id: "express",
      label: "Giao hàng nhanh",
      desc: "1–2 ngày làm việc",
      price: 25000,
    },
  ];

  const PAYMENT_METHODS = [
    {
      id: "cod",
      label: "Thanh toán khi nhận hàng",
      icon: <Banknote size={18} />,
    },
    {
      id: "vnpay",
      label: "Thanh toán VNPAY",
      icon: <CreditCard size={18} />,
    },
  ];

  /* Province change */
  const handleProvinceChange = async (e) => {
    const code = e.target.value;
    setForm((f) => ({ ...f, province: "", district: "", ward: "" }));
    setDistricts([]);
    setWards([]);
    if (!code) return;
    try {
      setLoadingDistrict(true);
      const res = await fetch(
        `https://provinces.open-api.vn/api/p/${code}?depth=2`,
      );
      const data = await res.json();
      setDistricts(data.districts || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingDistrict(false);
    }
  };

  /* District change */
  const handleDistrictChange = async (e) => {
    const code = e.target.value;
    setForm((f) => ({ ...f, district: "", ward: "" }));
    setWards([]);
    if (!code) return;
    try {
      setLoadingWard(true);
      const res = await fetch(
        `https://provinces.open-api.vn/api/d/${code}?depth=2`,
      );
      const data = await res.json();
      setWards(data.wards || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingWard(false);
    }
  };
  const getCouponDiscount = (couponData, subtotal) => {
    if (!couponData) return 0;

    if (couponData.discountType === "percentage") {
      let discount = Math.round(subtotal * (couponData.discountValue / 100));

      if (couponData.maxDiscount && discount > couponData.maxDiscount) {
        discount = couponData.maxDiscount;
      }

      return discount;
    }

    return couponData.discountValue || 0;
  };

  /* Computed */
  const shippingFee =
    SHIPPING_METHODS.find((m) => m.id === shipping)?.price ?? 14000;
  const discount = getCouponDiscount(appliedCouponData, subtotal);
  const total = subtotal + shippingFee - discount;
  const totalQty = items.reduce((s, i) => s + i.qty, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="rounded-2xl bg-white p-8 shadow-sm text-center">
          <div className="mb-3 text-sm text-gray-500">Đang tải giỏ hàng...</div>
          <div className="h-12 w-12 mx-auto rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
        </div>
      </div>
    );
  }

  if (!loading && items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="rounded-2xl bg-white p-8 shadow-sm text-center max-w-md">
          <p className="text-lg font-bold text-gray-900 mb-3">
            Giỏ hàng của bạn đang trống
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Vui lòng thêm sản phẩm vào giỏ hàng trước khi đến trang thanh toán.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl text-sm font-semibold transition"
          >
            Quay lại mua sắm
          </Link>
        </div>
      </div>
    );
  }

  /* ── Apply coupon (dùng chung cho nhập tay + popup) ── */
  const applyCode = async (code) => {
    try {
      let userTierValue = "bronze";

      try {
        const userRes = await getMeApi();
        userTierValue = userRes?.data?.user?.tier || "bronze";
      } catch {
        // chưa đăng nhập -> mặc định bronze
      }

      const res = await couponApi.validateCoupon({
        code: code.toUpperCase(),
        subtotal,
        userTier: userTierValue,
      });

      if (res.data.valid) {
        setAppliedCoupon(code.toUpperCase());
        setCouponInput(code.toUpperCase());
        setAppliedCouponData(res.data.coupon);
        setCouponOk(true);
        setCouponErr("");

        localStorage.setItem(
          "appliedCoupon",
          JSON.stringify({
            code: code.toUpperCase(),
            data: res.data.coupon,
          }),
        );
      }
    } catch (error) {
      setCouponErr(
        error?.response?.data?.message || "Mã giảm giá không hợp lệ.",
      );

      setCouponOk(false);
      setAppliedCoupon("");
      setAppliedCouponData(null);
    }
  };

  const handleApplyCoupon = () => {
    if (!couponInput.trim()) return;
    applyCode(couponInput.trim());
  };

  /* Place order */
  const handlePlaceOrder = async () => {
    const validationErrors = validateCheckoutForm(form);
    setErrors(validationErrors);

    if (hasFormErrors(validationErrors)) {
      const firstKey = Object.keys(validationErrors).find(
        (k) => validationErrors[k],
      );
      if (firstKey) {
        document
          .querySelector(`[data-field="${firstKey}"]`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    try {
      setPlacing(true);
      const orderResponse = await createOrderApi({
        items: items.map((i) => ({
          comicId: i.id,
          title: i.title,
          price: i.price,
          quantity: i.qty,
          image: i.image,
        })),
        shippingAddress: {
          name: form.name,
          phone: form.phone,
          province: form.province,
          district: form.district,
          ward: form.ward,
          address: form.address,
          note: form.note,
        },
        shippingMethod: shipping,
        paymentMethod: payment,
        subtotal,
        shippingFee,
        discount,
        total,
        couponCode: appliedCoupon || null,
      });

      const order = orderResponse.data?.order;
      if (!order) {
        throw new Error("Không tạo được đơn hàng");
      }

      // Apply coupon usage if used
      if (appliedCoupon) {
        await couponApi.applyCoupon({ code: appliedCoupon });
        localStorage.removeItem("appliedCoupon");
      }

      if (payment === "vnpay") {
        const paymentResponse = await paymentApi.createVnpayLink({
          amount: total,
          orderId: order._id,
        });

        const paymentUrl = paymentResponse.data?.paymentUrl;
        if (!paymentUrl) {
          throw new Error("Không nhận được URL thanh toán VNPAY");
        }

        window.location.href = paymentUrl;
        return;
      }
      await clearCart();

      navigate(`/order-success?id=${order._id}`);
    } catch (err) {
      console.error(err);
      alert("Đặt hàng thất bại. Vui lòng thử lại.");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-gray-400 mb-6">
          <Link to="/" className="hover:text-blue-500 transition-colors">
            Trang chủ
          </Link>
          <ChevronRight size={12} />
          <Link to="/cart" className="hover:text-blue-500 transition-colors">
            Giỏ hàng
          </Link>
          <ChevronRight size={12} />
          <span className="text-gray-700 font-medium">Thanh toán</span>
        </nav>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* LEFT */}
          <div className="flex-1 min-w-0 space-y-5">
            <SectionCard
              icon={<MapPin size={16} />}
              title="Thông tin giao hàng"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Họ và tên" required error={errors.name}>
                  <input
                    data-field="name"
                    className={inputCls(errors.name)}
                    placeholder="Nguyễn Văn A"
                    value={form.name}
                    onChange={setField("name")}
                  />
                </Field>
                <Field label="Số điện thoại" required error={errors.phone}>
                  <input
                    data-field="phone"
                    className={inputCls(errors.phone)}
                    placeholder="0901234567"
                    type="tel"
                    value={form.phone}
                    onChange={setField("phone")}
                  />
                </Field>
                <Field label="Email" required error={errors.email}>
                  <input
                    data-field="email"
                    className={inputCls(errors.email)}
                    placeholder="example@email.com"
                    type="email"
                    value={form.email}
                    onChange={setField("email")}
                  />
                </Field>

                {/* Tỉnh / Thành phố */}
                <Field
                  label="Tỉnh / Thành phố"
                  required
                  error={errors.province}
                >
                  <div className="relative" data-field="province">
                    <Select
                      placeholder="Chọn tỉnh / thành"
                      options={provinces.map((p) => ({
                        value: p.code,
                        label: p.name,
                      }))}
                      value={
                        provinces
                          .map((p) => ({ value: p.code, label: p.name }))
                          .find((opt) => opt.label === form.province) || null
                      }
                      onChange={(option) => {
                        handleProvinceChange({
                          target: { value: option?.value },
                        });
                        setForm((f) => ({
                          ...f,
                          province: option?.label || "",
                          district: "",
                          ward: "",
                        }));
                        setErrors((prev) => ({
                          ...prev,
                          province: "",
                          district: "",
                          ward: "",
                        }));
                      }}
                      maxMenuHeight={180}
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      classNames={{
                        control: () =>
                          selectControlCls(Boolean(errors.province)),
                      }}
                    />
                    {loadingProvince && (
                      <span className="absolute right-8 top-1/2 -translate-y-1/2 text-xs text-blue-500">
                        ...
                      </span>
                    )}
                  </div>
                </Field>

                {/* Quận / Huyện */}
                <Field label="Quận / Huyện" required error={errors.district}>
                  <div className="relative" data-field="district">
                    <Select
                      placeholder={
                        form.province ? "Chọn quận / huyện" : "Chọn tỉnh trước"
                      }
                      isDisabled={!form.province}
                      options={districts.map((d) => ({
                        value: d.code,
                        label: d.name,
                      }))}
                      value={
                        districts
                          .map((d) => ({ value: d.code, label: d.name }))
                          .find((opt) => opt.label === form.district) || null
                      }
                      onChange={(option) => {
                        handleDistrictChange({
                          target: { value: option?.value },
                        });
                        setForm((f) => ({
                          ...f,
                          district: option?.label || "",
                          ward: "",
                        }));
                        setErrors((prev) => ({
                          ...prev,
                          district: "",
                          ward: "",
                        }));
                      }}
                      maxMenuHeight={180}
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      classNames={{
                        control: () =>
                          selectControlCls(Boolean(errors.district)),
                      }}
                    />
                    {loadingDistrict && (
                      <span className="absolute right-8 top-1/2 -translate-y-1/2 text-xs text-blue-500">
                        ...
                      </span>
                    )}
                  </div>
                </Field>

                {/* Phường / Xã */}
                <Field label="Phường / Xã" required error={errors.ward}>
                  <div className="relative" data-field="ward">
                    <Select
                      placeholder={
                        form.district ? "Chọn phường / xã" : "Chọn quận trước"
                      }
                      isDisabled={!form.district}
                      options={wards.map((w) => ({
                        value: w.code,
                        label: w.name,
                      }))}
                      value={
                        wards
                          .map((w) => ({ value: w.code, label: w.name }))
                          .find((opt) => opt.label === form.ward) || null
                      }
                      onChange={(option) => {
                        setForm((f) => ({ ...f, ward: option?.label || "" }));
                        clearError("ward");
                      }}
                      maxMenuHeight={180}
                      menuPortalTarget={document.body}
                      menuPosition="fixed"
                      classNames={{
                        control: () => selectControlCls(Boolean(errors.ward)),
                      }}
                    />
                    {loadingWard && (
                      <span className="absolute right-8 top-1/2 -translate-y-1/2 text-xs text-blue-500">
                        ...
                      </span>
                    )}
                  </div>
                </Field>

                <div className="sm:col-span-2">
                  <Field label="Địa chỉ cụ thể" required error={errors.address}>
                    <input
                      data-field="address"
                      className={inputCls(errors.address)}
                      placeholder="Số nhà, tên đường..."
                      value={form.address}
                      onChange={setField("address")}
                    />
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Ghi chú đơn hàng">
                    <textarea
                      className={`${inputCls(errors.note)} resize-none`}
                      rows={2}
                      placeholder="Ghi chú thêm cho người giao hàng..."
                      value={form.note}
                      onChange={setField("note")}
                    />
                  </Field>
                </div>
              </div>
            </SectionCard>

            {/* Vận chuyển */}
            <SectionCard
              icon={<Truck size={16} />}
              title="Phương thức vận chuyển"
            >
              <div className="space-y-3">
                {SHIPPING_METHODS.map((m) => (
                  <label
                    key={m.id}
                    className={`flex items-center justify-between gap-4 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                      shipping === m.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping"
                        value={m.id}
                        checked={shipping === m.id}
                        onChange={() => setShipping(m.id)}
                        className="accent-blue-600"
                      />
                      <div>
                        <p className="text-sm font-semibold text-gray-800">
                          {m.label}
                        </p>
                        <p className="text-xs text-gray-400">{m.desc}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold shrink-0">
                      {formatVnd(m.price)}
                    </span>
                  </label>
                ))}
              </div>
            </SectionCard>

            {/* Thanh toán */}
            <SectionCard
              icon={<CreditCard size={16} />}
              title="Phương thức thanh toán"
            >
              <div className="space-y-3">
                {PAYMENT_METHODS.map((m) => (
                  <label
                    key={m.id}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-colors ${
                      payment === m.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={m.id}
                      checked={payment === m.id}
                      onChange={() => setPayment(m.id)}
                      className="accent-blue-600"
                    />
                    <span
                      className={`shrink-0 ${payment === m.id ? "text-blue-600" : "text-gray-400"}`}
                    >
                      {m.icon}
                    </span>
                    <span className="text-sm font-semibold text-gray-800">
                      {m.label}
                    </span>
                  </label>
                ))}
              </div>
            </SectionCard>
          </div>

          {/* RIGHT */}
          <div className="lg:w-96 shrink-0 space-y-4">
            {/* Danh sách sản phẩm */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="w-full flex items-center justify-between px-5 py-4 text-sm font-bold text-gray-800 border-b border-gray-100">
                <span>Đơn hàng ({totalQty} sản phẩm)</span>
              </div>
              <div className="px-5 pb-4 space-y-4 pt-4">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <div className="relative shrink-0">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-14 h-20 object-cover rounded-lg border border-gray-100"
                      />
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">
                        {item.qty}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 line-clamp-2">
                        {item.title}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-sm font-bold text-red-600">
                          {formatVnd(item.price)}
                        </span>
                        {item.oldPrice && (
                          <span className="text-xs text-gray-400 line-through">
                            {formatVnd(item.oldPrice)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        Thành tiền:{" "}
                        <span className="font-semibold text-gray-700">
                          {formatVnd(item.price * item.qty)}
                        </span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ── Coupon (đã cập nhật) ── */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
                <Tag size={15} className="text-blue-500" />
                Mã giảm giá
              </h3>

              {/* Nút mở popup */}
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
                    setCouponErr("");
                  }}
                  placeholder="Nhập mã hoặc chọn từ danh sách..."
                  className={`${inputCls} flex-1`}
                />
                <button
                  onClick={handleApplyCoupon}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition"
                >
                  Áp dụng
                </button>
              </div>

              {couponErr && (
                <p className="text-xs text-red-500 mt-2">{couponErr}</p>
              )}
              {couponOk && appliedCouponData && (
                <p className="text-xs text-green-600 mt-2 font-medium">
                  ✓ Đã áp dụng{" "}
                  <span className="font-bold">{appliedCoupon}</span> —{" "}
                  {appliedCouponData.discountType === "percentage"
                    ? `giảm ${appliedCouponData.discountValue}%`
                    : `giảm ${formatVnd(appliedCouponData.discountValue)}`}
                </p>
              )}
            </div>

            {/* Tóm tắt */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <h3 className="text-sm font-bold text-gray-800 mb-4">
                Tóm tắt đơn hàng
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Tạm tính</span>
                  <span>{formatVnd(subtotal)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Phí vận chuyển</span>
                  <span>{formatVnd(shippingFee)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Giảm giá ({appliedCoupon})</span>
                    <span>-{formatVnd(discount)}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-gray-100 mt-4 pt-4 flex justify-between items-center">
                <span className="font-bold text-gray-900">Tổng cộng</span>
                <span className="text-xl font-bold text-red-600">
                  {formatVnd(total)}
                </span>
              </div>

              <div className="mt-4 space-y-2">
                {[
                  { icon: <Truck size={13} />, text: "Giao hàng toàn quốc" },
                  { icon: <Shield size={13} />, text: "Hàng chính hãng 100%" },
                ].map(({ icon, text }) => (
                  <div
                    key={text}
                    className="flex items-center gap-2 text-xs text-gray-400"
                  >
                    <span className="text-blue-400 shrink-0">{icon}</span>
                    {text}
                  </div>
                ))}
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={placing}
                className="mt-5 w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed active:scale-95 text-white py-3 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2"
              >
                {placing ? (
                  <>
                    <svg
                      className="animate-spin w-4 h-4"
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
                        d="M4 12a8 8 0 018-8v8z"
                      />
                    </svg>
                    Đang xử lý...
                  </>
                ) : (
                  <>
                    Đặt hàng <ChevronRight size={16} />
                  </>
                )}
              </button>

              <p className="text-xs text-gray-400 text-center mt-3">
                Bằng cách đặt hàng, bạn đồng ý với{" "}
                <Link
                  to="/terms"
                  className="underline hover:text-gray-600 transition"
                >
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

      {/* Loading overlay */}
      {placing && (
        <div className="fixed inset-0 bg-white bg-opacity-90 flex items-center justify-center z-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-700">Đang xử lý thanh toán...</p>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────── Reusable Components ───────── */
function SectionCard({ icon, title, children }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="flex items-center gap-2.5 px-6 py-4 border-b border-gray-100">
        <span className="text-blue-500">{icon}</span>
        <h2 className="text-sm font-bold text-gray-800">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function Field({ label, required, error, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

const inputCls = (hasError) =>
  `w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 transition ${
    hasError
      ? "border-red-500 focus:ring-red-200 focus:border-red-500"
      : "border-gray-200 focus:ring-blue-200 focus:border-blue-400"
  }`;

const selectControlCls = (hasError) =>
  `!min-h-[42px] !rounded-xl !border !text-sm !shadow-none ${
    hasError ? "!border-red-500" : "!border-gray-200"
  }`;
