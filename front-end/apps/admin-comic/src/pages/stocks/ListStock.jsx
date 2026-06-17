import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import AdminTable from "../../components/AdminTable";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import AdminSearch from "../../components/AdminSearch";
import AdminSort from "../../components/AdminSort";
import AdminPagination from "../../components/AdminPagination";
import AdminConfirmStatusModal from "../../components/AdminConfirmStatusModal";
import ComicsAPI from "../../api/content-comics-api/ComicsAPI";
import { resolveMediaUrl } from "../../utils/mediaUrl";

const STATUS_CONFIG = {
  active: { label: "Đang bán", style: "bg-green-100 text-green-700" },
  hidden: { label: "Tạm ẩn", style: "bg-yellow-100 text-yellow-700" },
  soldout: { label: "Hết hàng", style: "bg-red-100 text-red-600" },
};

const sortOptions = [
  { label: "Tất cả", value: "all" },
  { label: "A → Z", value: "az" },
  { label: "Z → A", value: "za" },
];

const filterOptions = [
  { label: "Đang bán", value: "active" },
  { label: "Tạm ẩn", value: "hidden" },
  { label: "Hết hàng", value: "soldout" },
  { label: "Truyện hết hàng", value: "outstock" },
];

const toUiStatus = (status) => {
  if (status === "selling") return "active";
  if (status === "hidden") return "hidden";
  return "soldout";
};

const toServerStatus = (status) => {
  if (status === "active") return "selling";
  if (status === "hidden") return "hidden";
  return "out_of_stock";
};

function ListStock() {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortType, setSortType] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showSort, setShowSort] = useState(false);
  const [pendingChange, setPendingChange] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const currentPage = parseInt(searchParams.get("page") || "1");
  const itemsPerPage = 5;

  const fetchStocks = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await ComicsAPI.getStocks();
      const normalized = (res.data?.items || []).map((item) => ({
        ...item,
        id: item._id || item.id, // ✅ unify id
        status: toUiStatus(item.status),
      }));
      setStocks(normalized);
    } catch (error) {
      if (!silent) {
        toast.error(
          error.response?.data?.message || "Không tải được dữ liệu tồn kho.",
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStocks();
    const timer = setInterval(() => {
      fetchStocks(true);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const filteredStocks = useMemo(() => {
    let data = [...stocks];

    data = data.filter((item) =>
      item.name.toLowerCase().includes(search.toLowerCase()),
    );

    if (statusFilter === "outstock") {
      data = data.filter((item) => Number(item.stock) === 0);
    } else if (statusFilter !== "all") {
      data = data.filter((item) => item.status === statusFilter);
    }

    if (sortType === "az") data.sort((a, b) => a.name.localeCompare(b.name));
    if (sortType === "za") data.sort((a, b) => b.name.localeCompare(a.name));

    return data;
  }, [stocks, search, statusFilter, sortType]);

  const totalPages = Math.ceil(filteredStocks.length / itemsPerPage);

  if (currentPage > totalPages && totalPages > 0) {
    setSearchParams((prev) => {
      prev.set("page", totalPages);
      return prev;
    });
  }

  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentStocks = filteredStocks.slice(indexOfFirst, indexOfLast);

  const confirmStatusChange = async () => {
    const { id, newStatus } = pendingChange;

    try {
      await ComicsAPI.updateStockStatus(id, toServerStatus(newStatus));

      setStocks((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, status: newStatus } : item,
        ),
      );

      toast.success(`Đã chuyển sang "${STATUS_CONFIG[newStatus].label}"`);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể cập nhật trạng thái.",
      );
    } finally {
      setPendingChange(null);
    }
  };

  const columns = [
    { title: "Mã truyện", align: "text-center" },
    { title: "Hình ảnh" },
    { title: "Tên truyện" },
    { title: "Tồn kho", align: "text-center" },
    { title: "Đang giữ", align: "text-center" },
    { title: "Có thể bán", align: "text-center" },
    { title: "Giá", align: "text-center" },
    { title: "Trạng thái", align: "text-center" },
    { title: "Hành động", align: "text-center" },
  ];

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb title="Danh sách tồn kho" />

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <AdminSearch
              value={search}
              placeholder="Tìm kiếm sản phẩm..."
              onChange={(e) => setSearch(e.target.value)}
            />

            <AdminSort
              show={showSort}
              setShow={setShowSort}
              setSortType={(val) => {
                setSortType(val);
                if (val === "all") setStatusFilter("all");
              }}
              sortOptions={sortOptions}
              filterOptions={filterOptions}
              onFilter={setStatusFilter}
            />
          </div>

          <Link to="/stocks/statistics">
            <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm">
              Biểu đồ thống kê
            </button>
          </Link>
        </div>

        <AdminTable
          columns={columns}
          data={loading ? [] : currentStocks}
          currentPage={currentPage}
          renderRow={(item) => {
            const cfg = STATUS_CONFIG[item.status];

            return (
              <tr key={item.id} className="border-t hover:bg-gray-50">
                <td className="px-5 py-3.5 text-center">
                  {item.code || item.id.slice(-6)}
                </td>

                <td className="px-5 py-3.5">
                  <img
                    src={resolveMediaUrl(item.thumbnail)}
                    alt={item.name}
                    className="w-16 h-24 object-cover rounded"
                  />
                </td>

                <td className="px-5 py-3.5 font-medium">{item.name}</td>

                <td className="px-5 py-3.5 text-center">{item.stock}</td>
                <td className="px-5 py-3.5 text-center">{item.holding}</td>
                <td className="px-5 py-3.5 text-center">{item.canSell}</td>

                <td className="px-5 py-3.5 text-center">
                  {Number(item.price || 0).toLocaleString("vi-VN")} đ
                </td>

                <td className="px-5 py-3.5 text-center">
                  <select
                    value={item.status}
                    onChange={(e) =>
                      setPendingChange({
                        id: item.id,
                        newStatus: e.target.value,
                      })
                    }
                    className={`cursor-pointer px-2 py-1 text-xs rounded-full font-medium border-0 outline-none ${cfg.style}`}
                    style={{ textAlignLast: "center" }}
                  >
                    {Object.entries(STATUS_CONFIG).map(([key, option]) => (
                      <option key={key} value={key}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </td>

                <td className="px-5 py-3.5 text-center">
                  <Link
                    to={`/stocks/import_stock/${item.id}`}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1.5 rounded-md text-sm"
                  >
                    Nhập hàng
                  </Link>
                </td>
              </tr>
            );
          }}
        />

        {loading && (
          <p className="text-center py-4 text-sm text-gray-500">
            Đang tải dữ liệu...
          </p>
        )}

        <AdminPagination totalPages={totalPages} />
      </div>

      <AdminConfirmStatusModal
        pendingChange={pendingChange}
        config={STATUS_CONFIG}
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingChange(null)}
        reversible
      />
    </div>
  );
}

export default ListStock;
