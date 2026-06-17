import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import AdminBreadcrumb from "../../../components/AdminBreadcrumb";
import AdminSearch from "../../../components/AdminSearch";
import AdminSort from "../../../components/AdminSort";
import AdminTable from "../../../components/AdminTable";
import AdminPagination from "../../../components/AdminPagination";
import AdminConfirmDeleteModal from "../../../components/AdminConfirmDeleteModal";
import AdminConfirmStatusModal from "../../../components/AdminConfirmStatusModal";

import ComicsAPI from "../../../api/content-comics-api/ComicsAPI";

/* STATUS */

const STATUS_CONFIG = {
  selling: { label: "Đang bán", style: "bg-green-100 text-green-700" },
  hidden: { label: "Tạm ẩn", style: "bg-yellow-100 text-yellow-700" },
  out_of_stock: { label: "Hết hàng", style: "bg-red-100 text-red-600" },
};

/* SORT */

const sortOptions = [
  { label: "Tất cả", value: "all" },
  { label: "A → Z", value: "az" },
  { label: "Z → A", value: "za" },
];

/* FILTER */

const filterOptions = [
  { label: "Đang bán", value: "selling" },
  { label: "Tạm ẩn", value: "hidden" },
  { label: "Hết hàng", value: "out_of_stock" },
];

/* TABLE */

const COLUMNS = [
  { title: "Mã Truyện", width: "w-[120px]" },
  { title: "Hình Ảnh" },
  { title: "Tên truyện", width: "w-[130px]" },
  { title: "Danh mục", width: "w-[125px]" },
  { title: "Thể loại", width: "w-[117px]" },
  { title: "Giá", align: "text-center" },
  { title: "Tồn kho", align: "text-center" },
  { title: "Trạng thái", align: "text-center" },
  { title: "Ngày tạo", align: "text-center" },
  { title: "Hành động", align: "text-center", width: "w-[130px]" },
];

const ITEMS_PER_PAGE = 5;

const formatPrice = (price) =>
  new Intl.NumberFormat("vi-VN").format(price || 0) + "đ";

/* COMPONENT */

function Comics() {
  const [comics, setComics] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [sortType, setSortType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [showSort, setShowSort] = useState(false);

  const [deleteId, setDeleteId] = useState(null);
  const [pendingChange, setPendingChange] = useState(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get("page") || "1");

  /* FETCH DATA */

  useEffect(() => {
    const fetchComics = async () => {
      try {
        setLoading(true);
        const res = await ComicsAPI.getAll();
        setComics(res.data || []);
      } catch (error) {
        toast.error("Không thể tải danh sách truyện!");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchComics();
  }, []);

  /* FILTER + SORT */

  const filteredComics = useMemo(() => {
    let filtered = comics.filter((c) =>
      (c.name || "").toLowerCase().includes(search.toLowerCase()),
    );

    if (statusFilter) {
      filtered = filtered.filter((c) => c.status === statusFilter);
    }

    filtered = [...filtered].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    );

    if (sortType === "az")
      filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));

    if (sortType === "za")
      filtered = [...filtered].sort((a, b) => b.name.localeCompare(a.name));

    return filtered;
  }, [comics, search, sortType, statusFilter]);

  /* PAGINATION */

  const totalPages = Math.ceil(filteredComics.length / ITEMS_PER_PAGE);

  if (currentPage > totalPages && totalPages > 0) {
    setSearchParams((prev) => {
      prev.set("page", totalPages);
      return prev;
    });
  }

  const indexOfFirst = (currentPage - 1) * ITEMS_PER_PAGE;

  const currentComics = filteredComics.slice(
    indexOfFirst,
    indexOfFirst + ITEMS_PER_PAGE,
  );

  /* CHANGE STATUS */

  const confirmStatusChange = async () => {
    const { id, newStatus } = pendingChange;

    try {
      await ComicsAPI.update(id, { status: newStatus });

      setComics((prev) =>
        prev.map((c) => (c._id === id ? { ...c, status: newStatus } : c)),
      );

      toast.success(`Đã chuyển sang "${STATUS_CONFIG[newStatus].label}"`);
    } catch (error) {
      toast.error("Cập nhật trạng thái thất bại!");
      console.error(error);
    } finally {
      setPendingChange(null);
    }
  };

  /* DELETE */

  const handleDelete = async (id) => {
    try {
      await ComicsAPI.delete(id);

      setComics((prev) => prev.filter((c) => c._id !== id));

      toast.success("Xóa truyện thành công!");
    } catch (error) {
      toast.error("Xóa truyện thất bại!");
      console.error(error);
    } finally {
      setDeleteId(null);
    }
  };

  /* HANDLERS (RESET PAGE LIKE CATEGORIES) */

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setSearchParams({ page: "1" });
  };

  const handleSortChange = (val) => {
    setSortType(val);
    setSearchParams({ page: "1" });
  };

  const handleFilterChange = (val) => {
    setStatusFilter(val);
    setSearchParams({ page: "1" });
  };

  /* RENDER */

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb title="Danh sách truyện" />

      <div className="bg-white rounded-xl shadow-sm p-6">
        {/* SEARCH + SORT */}

        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <AdminSearch
              placeholder="Tìm kiếm truyện..."
              value={search}
              onChange={handleSearchChange}
            />

            <AdminSort
              show={showSort}
              setShow={setShowSort}
              setSortType={handleSortChange}
              sortOptions={sortOptions}
              filterOptions={filterOptions}
              onFilter={handleFilterChange}
            />
          </div>

          <Link to="/content-comics/comics/create">
            <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              <span className="text-lg">+</span>
              Thêm truyện
            </button>
          </Link>
        </div>

        {/* LOADING */}

        {loading ? (
          <div className="flex justify-center py-16 text-slate-400">
            Đang tải dữ liệu...
          </div>
        ) : (
          <AdminTable
            columns={COLUMNS}
            data={currentComics}
            currentPage={currentPage}
            renderRow={(c) => {
              const cfg = STATUS_CONFIG[c.status];

              return (
                <tr key={c._id} className="border-t hover:bg-gray-50">
                  <td className="px-5 py-3 text-sm text-center text-slate-500">
                    {c.code}
                  </td>

                  <td className="px-5 py-3">
                    <img
                      src={`http://localhost:5000${c.thumbnail}`}
                      alt={c.name}
                      className="w-16 h-24 object-cover rounded"
                    />
                  </td>

                  <td className="px-5 py-3 font-medium">{c.name}</td>

                  <td className="px-5 py-3">{c.category?.name || "—"}</td>

                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(c.genres || []).map((g, i) => (
                        <span
                          key={i}
                          className="bg-slate-200 text-xs px-2 py-0.5 rounded"
                        >
                          {g?.name || g}
                        </span>
                      ))}
                    </div>
                  </td>

                  <td className="px-5 py-3 text-center">
                    {formatPrice(c.price)}
                  </td>

                  <td className="px-5 py-3 text-center">{c.stock}</td>

                  <td className="px-5 py-3 text-center">
                    <select
                      value={c.status}
                      onChange={(e) =>
                        setPendingChange({
                          id: c._id,
                          newStatus: e.target.value,
                        })
                      }
                      className={`cursor-pointer px-2 py-1 text-xs rounded-full font-medium border-0 outline-none ${cfg.style}`}
                      style={{ textAlignLast: "center" }}
                    >
                      {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="px-5 py-3 text-center">
                    {new Date(c.createdAt).toLocaleDateString("vi-VN")}
                  </td>

                  <td className="px-5 py-3">
                    <div className="flex justify-center gap-2">
                      <Link
                        to={`/content-comics/comics/update/${c._id}`}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm"
                      >
                        Sửa
                      </Link>

                      <button
                        onClick={() => setDeleteId(c._id)}
                        className="bg-slate-200 hover:bg-slate-300 px-3 py-1 rounded text-sm"
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              );
            }}
          />
        )}

        <AdminPagination totalPages={totalPages} />
      </div>

      {pendingChange && (
        <AdminConfirmStatusModal
          pendingChange={pendingChange}
          config={STATUS_CONFIG}
          onConfirm={confirmStatusChange}
          onCancel={() => setPendingChange(null)}
        />
      )}

      {deleteId && (
        <AdminConfirmDeleteModal
          onCancel={() => setDeleteId(null)}
          onConfirm={() => handleDelete(deleteId)}
        />
      )}
    </div>
  );
}

export default Comics;
