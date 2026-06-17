import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import CouponAPI from "../../api/content-comics-api/CouponAPI";

import AdminTable from "../../components/AdminTable";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import AdminSearch from "../../components/AdminSearch";
import AdminSort from "../../components/AdminSort";
import AdminPagination from "../../components/AdminPagination";
import AdminConfirmDeleteModal from "../../components/AdminConfirmDeleteModal";

/* ───────── STATUS CONFIG ───────── */
const COUPON_STATUS = {
  active: { label: "Hoạt động", style: "bg-green-100 text-green-700" },
  expired: { label: "Hết hạn", style: "bg-red-100 text-red-700" },
};

/* ───────── SORT / FILTER OPTIONS ───────── */
const sortOptions = [
  { label: "Mới nhất", value: "newest" },
  { label: "Giá trị giảm (Cao - Thấp)", value: "desc" },
  { label: "Giá trị giảm (Thấp - Cao)", value: "asc" },
];

const filterOptions = [
  { label: "Hoạt động", value: "active" },
  { label: "Hết hạn", value: "expired" },
];

/* ───────── COLUMNS ───────── */
const COLUMNS = [
  { title: "Mã Coupon", align: "text-left" },
  { title: "Loại giảm", align: "text-center" },
  { title: "Giá trị giảm", align: "text-right" },
  { title: "Đơn tối thiểu", align: "text-center" },
  { title: "Số lượt dùng", align: "text-center" },
  { title: "Thời hạn", align: "text-center" },
  { title: "Đối tượng", align: "text-center" },
  { title: "Trạng thái", align: "text-center" },
  { title: "Hành động", align: "text-center" },
];

const ITEMS_PER_PAGE = 5;

/* ───────── FAKE DATA ───────── */
const MOCK_DATA = [
  {
    id: "1",
    code: "SUMMER2026",
    type: "percentage", // hoặc "fixed"
    value: 20,
    minOrder: 500000,
    usedCount: 45,
    limitCount: 100,
    startDate: "2026-04-01",
    endDate: "2026-06-01",
    applyTo: "Toàn shop",
    status: "active",
  },
  {
    id: "2",
    code: "NEWUSER50",
    type: "fixed",
    value: 50000,
    minOrder: 0,
    usedCount: 150,
    limitCount: 150,
    startDate: "2026-01-01",
    endDate: "2026-03-01",
    applyTo: "Sản phẩm cụ thể",
    status: "expired",
  },
  {
    id: "3",
    code: "LUCKY77",
    type: "percentage",
    value: 10,
    minOrder: 200000,
    usedCount: 5,
    limitCount: 50,
    startDate: "2026-04-20",
    endDate: "2026-05-20",
    applyTo: "Toàn shop",
    status: "expired",
  },
];

function ListCoupon() {
  const [coupons, setCoupons] = useState([]);
  const [search, setSearch] = useState("");
  const [sortType, setSortType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showSort, setShowSort] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const [searchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get("page") || "1");

  const getDiscountValue = (coupon) =>
    Number(coupon.discountValue ?? coupon.value ?? 0);
  const getDiscountType = (coupon) =>
    coupon.discountType || coupon.type || "fixed";
  const getMinOrderValue = (coupon) =>
    Number(coupon.minOrderValue ?? coupon.minOrder ?? 0);
  const getUsageLimit = (coupon) =>
    coupon.usageLimit ?? coupon.limitCount ?? null;
  const getEndAt = (coupon) => coupon.endAt || coupon.endDate;
  const getTargetAudience = (coupon) => {
    if (coupon.targetAudience) return coupon.targetAudience;
    if (coupon.applyTo && coupon.applyTo.toLowerCase().includes("bạc"))
      return "silver";
    if (coupon.applyTo && coupon.applyTo.toLowerCase().includes("vàng"))
      return "gold";
    if (coupon.applyTo && coupon.applyTo.toLowerCase().includes("kim cương"))
      return "diamond";
    return "all";
  };

  /* ───────── FETCH DATA ───────── */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await CouponAPI.getAll();
        setCoupons(res.data);
      } catch (error) {
        console.error(error);
        toast.error("Không lấy được dữ liệu mã giảm giá");
      }
    };
    fetchData();
  }, []);

  /* ───────── FILTER + SORT ───────── */
  const filteredCoupons = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    let list = coupons.filter((c) =>
      (c.code || "").toLowerCase().includes(keyword),
    );

    if (statusFilter) {
      list = list.filter((c) => c.status === statusFilter);
    }

    if (sortType === "desc") {
      return [...list].sort(
        (a, b) => getDiscountValue(b) - getDiscountValue(a),
      );
    }
    if (sortType === "asc") {
      return [...list].sort(
        (a, b) => getDiscountValue(a) - getDiscountValue(b),
      );
    }

    return list;
  }, [coupons, search, sortType, statusFilter]);

  /* ───────── PAGINATION ───────── */
  const totalPages = Math.ceil(filteredCoupons.length / ITEMS_PER_PAGE);
  const indexOfFirst = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentCoupons = filteredCoupons.slice(
    indexOfFirst,
    indexOfFirst + ITEMS_PER_PAGE,
  );

  /* ───────── DELETE ───────── */
  const handleDelete = async (id) => {
    try {
      await CouponAPI.delete(id);
      setCoupons((prev) => prev.filter((c) => c._id !== id));
      toast.success("Đã xóa mã giảm giá");
    } catch (error) {
      console.error(error);
      toast.error("Xóa thất bại");
    } finally {
      setDeleteId(null);
    }
  };

  /* ───────── RENDER ───────── */
  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Khuyến mãi", to: "/coupons/list" },
          { label: "Danh sách Coupon" },
        ]}
      />

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <AdminSearch
              value={search}
              placeholder="Tìm mã coupon..."
              onChange={(e) => setSearch(e.target.value)}
            />

            <AdminSort
              show={showSort}
              setShow={setShowSort}
              setSortType={setSortType}
              sortOptions={sortOptions}
              filterOptions={filterOptions}
              onFilter={setStatusFilter}
            />
          </div>

          <Link to="/coupons/create">
            <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              <span className="text-lg">+</span>
              Thêm danh mục
            </button>
          </Link>
        </div>

        <AdminTable
          columns={COLUMNS}
          data={currentCoupons}
          currentPage={currentPage}
          renderRow={(coupon) => {
            const cfg = COUPON_STATUS[coupon.status] || COUPON_STATUS.active;
            const discountType = getDiscountType(coupon);
            const discountValue = getDiscountValue(coupon);
            const minOrderValue = getMinOrderValue(coupon);
            const usageLimit = getUsageLimit(coupon);
            const endAt = getEndAt(coupon);
            const targetAudience = getTargetAudience(coupon);

            return (
              <tr
                key={coupon._id || coupon.id}
                className="border-t hover:bg-gray-50"
              >
                {/* Code */}
                <td className="px-5 py-3.5 text-center text-sm text-slate-500">
                  {coupon.code}
                </td>

                {/* Loại giảm */}
                <td className="px-5 py-3.5 text-center">
                  <span
                    className={`px-3 py-1 text-xs rounded-full font-medium
            ${
              discountType === "percentage"
                ? "bg-purple-100 text-purple-700"
                : "bg-orange-100 text-orange-700"
            }`}
                  >
                    {discountType === "percentage" ? "%" : "đ"}
                  </span>
                </td>

                {/* Giá trị giảm */}
                <td className="px-5 py-3.5 text-center font-medium">
                  {discountType === "percentage"
                    ? `${discountValue}%`
                    : `${discountValue.toLocaleString()}đ`}
                </td>

                {/* Đơn tối thiểu */}
                <td className="px-5 py-3.5 text-center text-gray-600">
                  {Number(minOrderValue) > 0
                    ? `${Number(minOrderValue).toLocaleString()}đ`
                    : "-"}
                </td>

                {/* Lượt dùng */}
                <td className="px-5 py-3.5 text-center">
                  <span className="font-medium">
                    {coupon.usedCount ?? 0}
                    {usageLimit ? `/${usageLimit}` : ""}
                  </span>
                </td>

                {/* Thời hạn */}
                <td className="px-5 py-3.5 text-center text-sm text-gray-600">
                  {endAt ? new Date(endAt).toLocaleDateString("vi-VN") : "-"}
                </td>

                {/* Đối tượng */}
                <td className="px-5 py-3.5 text-center">
                  <span className="text-sm text-gray-600">
                    {targetAudience === "all"
                      ? "Tất cả"
                      : targetAudience === "bronze"
                        ? "Đồng+"
                        : targetAudience === "silver"
                          ? "Bạc+"
                          : targetAudience === "gold"
                            ? "Vàng+"
                            : "Kim cương"}
                  </span>
                </td>

                {/* Trạng thái */}
                <td className="px-5 py-3.5 text-center">
                  <span
                    className={`px-3 py-1 text-xs rounded-full font-medium ${cfg.style}`}
                  >
                    {cfg.label}
                  </span>
                </td>

                {/* Actions */}
                <td className="px-5 py-3.5">
                  <div className="flex justify-center gap-2">
                    <Link
                      to={`/coupons/update/${coupon._id}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-sm"
                    >
                      Sửa
                    </Link>

                    <button
                      onClick={() => setDeleteId(coupon._id)}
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

      {deleteId && (
        <AdminConfirmDeleteModal
          onCancel={() => setDeleteId(null)}
          onConfirm={() => handleDelete(deleteId)}
        />
      )}
    </>
  );
}

export default ListCoupon;
