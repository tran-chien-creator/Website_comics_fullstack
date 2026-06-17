import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import CouponAPI from "../../api/content-comics-api/CouponAPI";

/* format number */
const formatNumber = (val) => {
  if (!val) return "";
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

const parseNumber = (val) => val.replace(/\./g, "");

function CreateCoupon() {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);

  /* form state */
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [discountType, setDiscountType] = useState("percentage");
  const [discountValue, setDiscountValue] = useState("");
  const [minOrderValue, setMinOrderValue] = useState("");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [targetAudience, setTargetAudience] = useState("all");
  const [description, setDescription] = useState("");

  /* submit */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!code.trim() || !name.trim() || !discountValue || !startAt || !endAt) {
      toast.error("Vui lòng điền đầy đủ thông tin bắt buộc");
      return;
    }

    const parsedDiscountValue = Number(discountValue);
    if (Number.isNaN(parsedDiscountValue) || parsedDiscountValue <= 0) {
      toast.error("Giá trị giảm phải là số lớn hơn 0");
      return;
    }

    if (discountType === "percentage" && parsedDiscountValue > 100) {
      toast.error("Phần trăm giảm phải nhỏ hơn hoặc bằng 100");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        code: code.trim(),
        name: name.trim(),
        discountType,
        discountValue: parsedDiscountValue,
        minOrderValue: minOrderValue ? Number(minOrderValue) : 0,
        maxDiscount:
          discountType === "percentage" && maxDiscount
            ? Number(maxDiscount)
            : null,
        usageLimit: usageLimit ? Number(usageLimit) : null,
        startAt,
        endAt,
        targetAudience,
        description,
      };

      await CouponAPI.create(payload);

      toast.success("Thêm mã giảm giá thành công!");
      navigate("/coupons/list");
    } catch (error) {
      console.error(error);
      toast.error(
        error.response?.data?.message || "Thêm mã giảm giá thất bại!",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb
        items={[
          { label: "Khuyến mãi", to: "/coupons/list" },
          { label: "Thêm mã giảm giá" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        {/* LEFT */}
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-6">Thêm mã giảm giá mới</h2>

          <form id="coupon-form" onSubmit={handleSubmit} className="space-y-5">
            {/* Mã giảm giá */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Mã giảm giá *
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="VD: SUMMER20"
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Tên chương trình */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Tên chương trình *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="VD: Khuyến mãi mùa hè"
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Loại giảm giá */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Loại giảm giá *
              </label>
              <select
                value={discountType}
                onChange={(e) => {
                  const value = e.target.value;
                  setDiscountType(value);

                  if (value === "fixed") {
                    setMaxDiscount("");
                  }
                }}
                className="w-full border rounded-lg px-4 py-2"
              >
                <option value="percentage">Phần trăm (%)</option>
                <option value="fixed">Giảm số tiền cố định</option>
              </select>
            </div>

            {/* Giá trị giảm */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Giá trị giảm *
              </label>
              <input
                type="text"
                value={formatNumber(discountValue)}
                onChange={(e) => setDiscountValue(parseNumber(e.target.value))}
                placeholder={
                  discountType === "percentage" ? "VD: 20" : "VD: 50000"
                }
                className="w-full border rounded-lg px-4 py-2"
              />
              <p className="text-xs text-slate-400 mt-1">
                {discountType === "percentage"
                  ? "Nhập số phần trăm, ví dụ 20 = giảm 20%."
                  : "Nhập số tiền giảm, ví dụ 50000 = giảm 50.000đ."}
              </p>
            </div>

            {/* Đơn tối thiểu */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Đơn tối thiểu
              </label>
              <input
                type="text"
                value={formatNumber(minOrderValue)}
                onChange={(e) => setMinOrderValue(parseNumber(e.target.value))}
                placeholder="VD: 300000"
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Giảm tối đa chỉ hiện khi chọn % */}
            {discountType === "percentage" && (
              <div>
                <label className="block text-sm font-medium mb-1">
                  Giảm tối đa
                </label>

                <input
                  type="text"
                  value={formatNumber(maxDiscount)}
                  onChange={(e) => setMaxDiscount(parseNumber(e.target.value))}
                  placeholder="VD: 100000"
                  className="w-full border rounded-lg px-4 py-2"
                />

                <p className="text-xs text-slate-400 mt-1">
                  Chỉ áp dụng cho mã giảm theo phần trăm
                </p>
              </div>
            )}

            {/* Tổng lượt dùng */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Tổng lượt dùng
              </label>
              <input
                type="text"
                value={formatNumber(usageLimit)}
                onChange={(e) => setUsageLimit(parseNumber(e.target.value))}
                placeholder="VD: 500"
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Thời gian bắt đầu */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Thời gian bắt đầu *
              </label>
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Thời gian kết thúc */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Thời gian kết thúc *
              </label>
              <input
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Đối tượng sử dụng */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Đối tượng sử dụng *
              </label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              >
                <option value="all">Tất cả</option>
                <option value="bronze">Hạng Đồng trở lên</option>
                <option value="silver">Hạng Bạc trở lên</option>
                <option value="gold">Hạng Vàng trở lên</option>
                <option value="diamond">Hạng Kim cương</option>
              </select>
              <p className="text-xs text-slate-400 mt-1">
                Ví dụ: chọn Hạng Bạc trở lên thì Bạc, Vàng và Kim cương đều dùng
                được.
              </p>
            </div>

            {/* Mô tả */}
            <div>
              <label className="block text-sm font-medium mb-1">Mô tả</label>
              <textarea
                rows="4"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Nhập mô tả cho mã giảm giá..."
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>
          </form>
        </div>

        {/* RIGHT */}
        <div className="col-span-4">
          <div className="sticky top-6 space-y-6">
            {/* ACTION */}
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="font-semibold mb-4 text-gray-700">Hành động</h3>

              <div className="flex gap-3">
                <button
                  type="submit"
                  form="coupon-form"
                  disabled={saving}
                  className="flex-1 flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-2.5 rounded-lg text-sm font-medium"
                >
                  {saving ? "Đang lưu..." : "Lưu dữ liệu"}
                </button>

                <Link
                  to="/coupons/list"
                  className="flex-1 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium border"
                >
                  Quay lại
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CreateCoupon;
