import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import CouponAPI from "../../api/content-comics-api/CouponAPI";

/* format number */
const formatNumber = (val) => {
  if (!val) return "";
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

const parseNumber = (val) => val.replace(/\./g, "");

function UpdateCoupon() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  /* form */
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

  /* fetch detail */
  useEffect(() => {
    const fetchCoupon = async () => {
      try {
        setLoading(true);

        const res = await CouponAPI.getById(id);
        const coupon = res.data;

        setCode(coupon.code || "");
        setName(coupon.name || "");

        setDiscountType(coupon.discountType || "percentage");
        setDiscountValue(coupon.discountValue || "");

        setMinOrderValue(coupon.minOrderValue || "");
        setMaxDiscount(coupon.maxDiscount || "");

        setUsageLimit(coupon.usageLimit || "");

        setStartAt(coupon.startAt ? new Date(coupon.startAt).toISOString().slice(0, 16) : "");
        setEndAt(coupon.endAt ? new Date(coupon.endAt).toISOString().slice(0, 16) : "");

        setTargetAudience(coupon.targetAudience || "all");
        setDescription(coupon.description || "");
      } catch (error) {
        console.error(error);
        toast.error("Không tải được dữ liệu mã giảm giá");
      } finally {
        setLoading(false);
      }
    };

    fetchCoupon();
  }, [id]);

  /* update */
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const payload = {
        code,
        name,
        discountType,
        discountValue,
        minOrderValue,
        maxDiscount,
        usageLimit,
        startAt,
        endAt,
        targetAudience,
        description,
      };

      await CouponAPI.update(id, payload);

      toast.success("Cập nhật mã giảm giá thành công!");
      navigate("/coupons/list");
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || "Cập nhật thất bại!");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-slate-500">Đang tải dữ liệu...</div>;
  }

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb
        items={[
          { label: "Khuyến mãi", to: "/coupons/list" },
          { label: "Cập nhật mã giảm giá" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        {/* LEFT */}
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-6">Cập nhật mã giảm giá</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* code */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Mã giảm giá *
              </label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* name */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Tên chương trình *
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* type */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Loại giảm giá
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

            {/* value */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Giá trị giảm
              </label>
              <input
                value={formatNumber(discountValue)}
                onChange={(e) => setDiscountValue(parseNumber(e.target.value))}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* min order */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Đơn tối thiểu
              </label>
              <input
                value={formatNumber(minOrderValue)}
                onChange={(e) => setMinOrderValue(parseNumber(e.target.value))}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* max discount only % */}
            {discountType === "percentage" && (
              <div>
                <label className="block text-sm font-medium mb-1">
                  Giảm tối đa
                </label>
                <input
                  value={formatNumber(maxDiscount)}
                  onChange={(e) => setMaxDiscount(parseNumber(e.target.value))}
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>
            )}

            {/* usage */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Tổng lượt dùng
              </label>
              <input
                value={formatNumber(usageLimit)}
                onChange={(e) => setUsageLimit(parseNumber(e.target.value))}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* start */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Thời gian bắt đầu
              </label>
              <input
                type="datetime-local"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* end */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Thời gian kết thúc
              </label>
              <input
                type="datetime-local"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* audience */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Đối tượng sử dụng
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
            </div>

            {/* description */}
            <div>
              <label className="block text-sm font-medium mb-1">Mô tả</label>
              <textarea
                rows="4"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>
          </form>
        </div>

        {/* RIGHT */}
        <div className="col-span-4">
          <div className="sticky top-6 space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="font-semibold mb-4 text-gray-700">Hành động</h3>

              <div className="flex gap-3">
                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  className="flex-1 flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-2.5 rounded-lg text-sm font-medium"
                >
                  {saving ? "Đang cập nhật..." : "Cập nhật dữ liệu"}
                </button>

                <Link
                  to="/coupons/list"
                  className="flex-1 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-gray-700 py-2.5 rounded-lg text-sm font-medium border"
                >
                  Quay lại
                </Link>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-5">
              <h3 className="font-semibold mb-4 text-gray-700">
                Thông tin hiện tại
              </h3>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-500">Mã:</span>
                  <span className="font-medium">{code}</span>
                </div>

                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-500">Loại giảm:</span>
                  <span className="font-medium">
                    {discountType === "percentage" ? "Phần trăm" : "Cố định"}
                  </span>
                </div>

                <div className="flex justify-between border-b pb-2">
                  <span className="text-slate-500">Giá trị:</span>
                  <span className="font-medium">
                    {discountType === "percentage"
                      ? `${discountValue}%`
                      : `${formatNumber(discountValue)}đ`}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-slate-500">Lượt dùng:</span>
                  <span className="font-medium">
                    {formatNumber(usageLimit)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UpdateCoupon;
