import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import AdminTable from "../../../components/AdminTable";
import AdminBreadcrumb from "../../../components/AdminBreadcrumb";
import AdminSearch from "../../../components/AdminSearch";
import AdminSort from "../../../components/AdminSort";
import AdminPagination from "../../../components/AdminPagination";
import AdminConfirmDeleteModal from "../../../components/AdminConfirmDeleteModal";
import AdminConfirmStatusModal from "../../../components/AdminConfirmStatusModal";
import CategoriesAPI from "../../../api/content-comics-api/CategoriesAPI";

/* ───────────── CONSTANTS ───────────── */

const CATEGORY_STATUS = {
  show: { label: "Hiển thị", style: "bg-green-100 text-green-700" },
  hide: { label: "Ẩn", style: "bg-yellow-100 text-yellow-700" },
};

const sortOptions = [
  { label: "Tất cả", value: "all" },
  { label: "A → Z", value: "az" },
  { label: "Z → A", value: "za" },
];

const filterOptions = [
  { label: "Hiển thị", value: "show" },
  { label: "Ẩn", value: "hide" },
];

const columns = [
  { title: "Mã danh mục", align: "text-center" },
  { title: "Tên danh mục" },
  { title: "Mô tả" },
  { title: "Trạng thái", align: "text-center" },
  { title: "Ngày tạo", align: "text-center" },
  { title: "Hành động", align: "text-center" },
];

/* ───────────── HELPER ───────────── */

const formatDate = (isoString) => {
  if (!isoString) return "";
  const d = new Date(isoString);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
};

/* ───────────── COMPONENT ───────────── */

function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortType, setSortType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showSort, setShowSort] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [pendingChange, setPendingChange] = useState(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get("page") || "1");
  const itemsPerPage = 5;

  /* ───────── FETCH DATA ───────── */

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await CategoriesAPI.getAll();
        setCategories(res.data);
      } catch {
        toast.error("Không thể tải danh sách danh mục!");
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  /* ───────── FILTER + SORT ───────── */

  let filteredCategories = [...categories];

  if (search) {
    filteredCategories = filteredCategories.filter((cat) =>
      cat.name.toLowerCase().includes(search.toLowerCase()),
    );
  }

  if (statusFilter) {
    filteredCategories = filteredCategories.filter(
      (cat) => cat.status === statusFilter,
    );
  }

  // Sort mặc định theo ngày mới nhất
  filteredCategories.sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  );

  if (sortType === "az") {
    filteredCategories.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortType === "za") {
    filteredCategories.sort((a, b) => b.name.localeCompare(a.name));
  }

  /* ───────── PAGINATION ───────── */

  const totalPages = Math.ceil(filteredCategories.length / itemsPerPage);

  if (currentPage > totalPages && totalPages > 0) {
    setSearchParams((prev) => {
      prev.set("page", totalPages);
      return prev;
    });
  }

  const indexOfFirst = (currentPage - 1) * itemsPerPage;
  const currentCategories = filteredCategories.slice(
    indexOfFirst,
    indexOfFirst + itemsPerPage,
  );

  /* ───────── ĐỔI TRẠNG THÁI ───────── */

  const confirmStatusChange = async () => {
    const { id, newStatus } = pendingChange;
    try {
      await CategoriesAPI.update(id, { status: newStatus });
      setCategories((prev) =>
        prev.map((cat) =>
          cat._id === id ? { ...cat, status: newStatus } : cat,
        ),
      );
      toast.success(`Đã chuyển sang "${CATEGORY_STATUS[newStatus].label}"`);
    } catch {
      toast.error("Cập nhật trạng thái thất bại!");
    } finally {
      setPendingChange(null);
    }
  };

  /* ───────── XÓA ───────── */

  const handleDelete = async (id) => {
    try {
      await CategoriesAPI.delete(id);
      setCategories((prev) => prev.filter((cat) => cat._id !== id));
      toast.success("Xóa danh mục truyện thành công!");
    } catch {
      toast.error("Xóa danh mục thất bại!");
    } finally {
      setDeleteId(null);
    }
  };

  /* ───────── RENDER ───────── */

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        Đang tải dữ liệu...
      </div>
    );
  }

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb title="Danh sách danh mục" />

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <AdminSearch
              value={search}
              placeholder="Tìm kiếm danh mục..."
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

          <Link to="/content-comics/categories/create">
            <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              <span className="text-lg">+</span>
              Thêm danh mục
            </button>
          </Link>
        </div>

        <AdminTable
          columns={columns}
          data={currentCategories}
          currentPage={currentPage}
          renderRow={(cat) => {
            const cfg = CATEGORY_STATUS[cat.status] ?? CATEGORY_STATUS.show;

            return (
              <tr key={cat._id} className="border-t hover:bg-gray-50">
                <td className="px-5 py-3.5 text-center text-sm text-slate-500">
                  {cat.code}
                </td>

                <td className="px-5 py-3.5 font-medium">{cat.name}</td>

                <td className="px-5 py-3.5 text-gray-600 truncate">
                  {cat.description || "—"}
                </td>

                <td className="px-5 py-3.5 text-center">
                  <select
                    value={cat.status}
                    onChange={(e) =>
                      setPendingChange({
                        id: cat._id,
                        newStatus: e.target.value,
                      })
                    }
                    className={`cursor-pointer px-2 py-1 text-xs rounded-full font-medium border-0 outline-none ${cfg.style}`}
                    style={{ textAlignLast: "center" }}
                  >
                    {Object.entries(CATEGORY_STATUS).map(([key, option]) => (
                      <option key={key} value={key}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </td>

                <td className="px-5 py-3.5 text-center">
                  {formatDate(cat.createdAt)}
                </td>

                <td className="px-5 py-3.5">
                  <div className="flex justify-center gap-2">
                    <Link
                      to={`/content-comics/categories/update/${cat._id}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-sm"
                    >
                      Sửa
                    </Link>
                    <button
                      onClick={() => setDeleteId(cat._id)}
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

      <AdminConfirmStatusModal
        pendingChange={pendingChange}
        config={CATEGORY_STATUS}
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingChange(null)}
        reversible={true}
      />

      {deleteId && (
        <AdminConfirmDeleteModal
          onCancel={() => setDeleteId(null)}
          onConfirm={() => handleDelete(deleteId)}
        />
      )}
    </div>
  );
}

export default Categories;
