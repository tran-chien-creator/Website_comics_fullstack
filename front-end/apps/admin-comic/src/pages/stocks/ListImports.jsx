import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import AdminTable from "../../components/AdminTable";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import AdminSearch from "../../components/AdminSearch";
import AdminSort from "../../components/AdminSort";
import AdminPagination from "../../components/AdminPagination";
import AdminConfirmCancelModal from "../../components/AdminConfirmCancelModel";
import AdminConfirmStatusModal from "../../components/AdminConfirmStatusModal";
import ImportsAPI from "../../api/content-comics-api/ImportsAPI.js";
import { resolveMediaUrl } from "../../utils/mediaUrl";

const STATUS_CONFIG = {
  pending: {
    label: "Chờ duyệt",
    style: "bg-yellow-100 text-yellow-700",
    order: 0,
  },
  approved: { label: "Đã duyệt", style: "bg-blue-100 text-blue-700", order: 1 },
  imported: {
    label: "Đang nhập kho",
    style: "bg-indigo-100 text-indigo-700",
    order: 2,
  },
  completed: {
    label: "Hoàn thành",
    style: "bg-green-100 text-green-700",
    order: 3,
  },
  canceled: { label: "Hủy", style: "bg-red-100 text-red-600", order: 4 },
};

const sortOptions = [
  { label: "Tất cả", value: "all" },
  { label: "A → Z", value: "az" },
  { label: "Z → A", value: "za" },
];

const filterOptions = [
  { label: "Chờ duyệt", value: "pending" },
  { label: "Đã duyệt", value: "approved" },
  { label: "Đang nhập kho", value: "imported" },
  { label: "Hoàn thành", value: "completed" },
  { label: "Hủy", value: "canceled" },
];

const COLUMNS = [
  { title: "Mã đơn", align: "text-center", width: "w-[120px]" },
  { title: "Hình ảnh" },
  { title: "Tên truyện" },
  { title: "Số lượng nhập", align: "text-center" },
  { title: "Đơn giá", align: "text-center" },
  { title: "Trạng thái", align: "text-center" },
  { title: "Ngày nhập", align: "text-center" },
  { title: "Hành động", align: "text-center" },
];

const ITEMS_PER_PAGE = 5;
const canEdit = (status) => status === "pending" || status === "approved";
const getNextOptions = (status) => {
  if (status === "completed" || status === "canceled") return [];
  const currentOrder = STATUS_CONFIG[status]?.order ?? 0;
  return Object.entries(STATUS_CONFIG)
    .filter(([key, val]) =>
      key === "canceled"
        ? currentOrder <= 2
        : val.order > currentOrder && key !== "canceled",
    )
    .map(([key]) => key);
};

function ListImports() {
  const [imports, setImports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortType, setSortType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showSort, setShowSort] = useState(false);
  const [pendingChange, setPendingChange] = useState(null);
  const [cancelId, setCancelId] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get("page") || "1");

  const loadImports = async () => {
    setLoading(true);
    try {
      const res = await ImportsAPI.getAll();
      setImports(res.data?.items || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không tải được danh sách đơn nhập.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadImports();
  }, []);

  const filteredImports = useMemo(() => {
    const keyword = search.toLowerCase();
    let filtered = imports.filter((item) =>
      item.name.toLowerCase().includes(keyword),
    );
    if (statusFilter)
      filtered = filtered.filter((item) => item.status === statusFilter);
    if (sortType === "az")
      filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    if (sortType === "za")
      filtered = [...filtered].sort((a, b) => b.name.localeCompare(a.name));
    return filtered;
  }, [imports, search, sortType, statusFilter]);

  const totalPages = Math.ceil(filteredImports.length / ITEMS_PER_PAGE);
  const indexOfFirst = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentImports = filteredImports.slice(
    indexOfFirst,
    indexOfFirst + ITEMS_PER_PAGE,
  );

  if (currentPage > totalPages && totalPages > 0) {
    setSearchParams((prev) => {
      prev.set("page", totalPages);
      return prev;
    });
  }

  const confirmStatusChange = async () => {
    try {
      const { id, newStatus } = pendingChange;
      const res = await ImportsAPI.updateStatus(id, newStatus);
      setImports((prev) =>
        prev.map((item) => (item.id === id ? res.data : item)),
      );
      toast.success(
        `Cập nhật trạng thái thành "${STATUS_CONFIG[newStatus].label}"`,
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Không thể cập nhật trạng thái.",
      );
    } finally {
      setPendingChange(null);
    }
  };

  const handleCancel = async (id) => {
    try {
      const res = await ImportsAPI.cancel(id);
      setImports((prev) =>
        prev.map((item) => (item.id === id ? res.data : item)),
      );
      toast.success("Đã hủy đơn nhập hàng!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Không thể hủy đơn nhập.");
    } finally {
      setCancelId(null);
    }
  };

  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Quản lý kho", to: "/stocks/list" },
          { label: "Danh sách đơn nhập" },
        ]}
      />
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
            <AdminSearch
              value={search}
              placeholder="Tìm kiếm đơn nhập..."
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
          <Link to="/stocks/create">
            <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              <span className="text-lg">+</span>Tạo đơn nhập
            </button>
          </Link>
        </div>
        <p className="text-sm text-gray-400 italic mb-4">
          💡 Để xem chi tiết đơn hàng hãy nhấn vào mã đơn.
        </p>
        <AdminTable
          columns={COLUMNS}
          data={loading ? [] : currentImports}
          currentPage={currentPage}
          renderRow={(item, index) => {
            const nextOptions = getNextOptions(item.status);
            const editable = canEdit(item.status);
            const cfg = STATUS_CONFIG[item.status];
            return (
              <tr key={item.id} className="border-t hover:bg-gray-50">
                <td className="px-5 py-3.5 text-center break-all">
                  <Link
                    to={`/stocks/import_detail/${item.id}`}
                    className="text-indigo-600 hover:text-indigo-800 hover:underline"
                  >
                    {item.code || `IMP-${indexOfFirst + index + 1}`}
                  </Link>
                </td>
                <td className="px-5 py-3.5">
                  <img
                    src={resolveMediaUrl(item.thumbnail)}
                    alt={item.name}
                    className="w-16 h-24 object-cover rounded"
                  />
                </td>
                <td className="px-5 py-3.5 font-medium">
                  <div className="flex flex-col">
                    <span>{item.name}</span>
                    <span className="text-xs text-slate-500">
                      {item.importType === "new"
                        ? "Truyện mới"
                        : "Truyện đã có"}
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-center font-medium">
                  {item.quantity}
                </td>
                <td className="px-5 py-3.5 text-center">
                  {Number(item.price || 0).toLocaleString("vi-VN")} đ
                </td>
                <td className="px-5 py-3.5 text-center">
                  {nextOptions.length > 0 ? (
                    <select
                      value=""
                      onChange={(e) =>
                        e.target.value &&
                        setPendingChange({
                          id: item.id,
                          newStatus: e.target.value,
                        })
                      }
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
                <td className="px-5 py-3.5 text-center text-slate-600">
                  {item.createdAt
                    ? new Date(item.createdAt).toLocaleDateString("vi-VN")
                    : ""}
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex justify-center gap-2">
                    {editable ? (
                      <>
                        <Link
                          to={
                            item.importType === "new"
                              ? `/stocks/create?importId=${item.id}`
                              : `/stocks/import_stock/${item.comicId}?importId=${item.id}`
                          }
                          className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-sm"
                        >
                          Sửa
                        </Link>
                        <button
                          onClick={() => setCancelId(item.id)}
                          className="bg-slate-100 hover:bg-slate-200 text-gray-700 px-3 py-1.5 rounded-md text-sm"
                        >
                          Hủy
                        </button>
                      </>
                    ) : item.importType === "new" &&
                      item.status === "completed" &&
                      !item.createdComicId ? (
                      <Link
                        to="/content-comics/comics/create"
                        state={{
                          fromImportId: item.id,
                          importDraft: item.draftComic || {},

                          importQuantity: item.quantity,
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-md text-sm"
                      >
                        Thêm truyện
                      </Link>
                    ) : item.importType === "new" &&
                      item.status === "completed" &&
                      item.createdComicId ? (
                      <span className="text-green-600 text-sm font-medium">
                        Đã tạo truyện
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 italic">—</span>
                    )}
                  </div>
                </td>
              </tr>
            );
          }}
        />
        {loading && (
          <p className="text-center text-sm text-gray-500 py-4">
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

export default ListImports;
