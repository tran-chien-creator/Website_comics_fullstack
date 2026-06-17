import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import AdminBreadcrumb from "../../../components/AdminBreadcrumb";
import AdminSearch from "../../../components/AdminSearch";
import AdminSort from "../../../components/AdminSort";
import AdminTable from "../../../components/AdminTable";
import AdminPagination from "../../../components/AdminPagination";
import AdminConfirmDeleteModal from "../../../components/AdminConfirmDeleteModal";
import AdminConfirmStatusModal from "../../../components/AdminConfirmStatusModal";
import GenresAPI from "../../../api/content-comics-api/GenresAPI";

/* ───────────── CONSTANTS ───────────── */

const GENRE_STATUS = {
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
  { title: "Mã thể loại", align: "text-center" },
  { title: "Tên thể loại" },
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

function Genres() {
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortType, setSortType] = useState("");
  const [showSort, setShowSort] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [deleteId, setDeleteId] = useState(null);
  const [search, setSearch] = useState("");
  const [pendingChange, setPendingChange] = useState(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get("page") || "1");
  const itemsPerPage = 5;

  /* ───────── FETCH DATA ───────── */

  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const res = await GenresAPI.getAll();
        setGenres(res.data);
      } catch {
        toast.error("Không thể tải danh sách thể loại!");
      } finally {
        setLoading(false);
      }
    };

    fetchGenres();
  }, []);

  /* ───────── FILTER + SORT ───────── */

  let filteredGenres = [...genres];

  if (search) {
    filteredGenres = filteredGenres.filter((g) =>
      g.name.toLowerCase().includes(search.toLowerCase()),
    );
  }

  if (statusFilter) {
    filteredGenres = filteredGenres.filter((g) => g.status === statusFilter);
  }

  filteredGenres.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  if (sortType === "az") {
    filteredGenres.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortType === "za") {
    filteredGenres.sort((a, b) => b.name.localeCompare(a.name));
  }

  /* ───────── PAGINATION ───────── */

  const totalPages = Math.ceil(filteredGenres.length / itemsPerPage);

  if (currentPage > totalPages && totalPages > 0) {
    setSearchParams((prev) => {
      prev.set("page", totalPages);
      return prev;
    });
  }

  const indexOfFirst = (currentPage - 1) * itemsPerPage;
  const currentGenres = filteredGenres.slice(
    indexOfFirst,
    indexOfFirst + itemsPerPage,
  );

  /* ───────── ĐỔI TRẠNG THÁI ───────── */

  const confirmStatusChange = async () => {
    const { id, newStatus } = pendingChange;
    try {
      await GenresAPI.update(id, { status: newStatus });
      setGenres((prev) =>
        prev.map((g) => (g._id === id ? { ...g, status: newStatus } : g)),
      );
      toast.success(`Đã chuyển sang "${GENRE_STATUS[newStatus].label}"`);
    } catch {
      toast.error("Cập nhật trạng thái thất bại!");
    } finally {
      setPendingChange(null);
    }
  };

  /* ───────── XÓA ───────── */

  const handleDelete = async (id) => {
    try {
      await GenresAPI.delete(id);
      setGenres((prev) => prev.filter((g) => g._id !== id));
      toast.success("Xóa thể loại truyện thành công!");
    } catch {
      toast.error("Xóa thể loại thất bại!");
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
      <AdminBreadcrumb title="Danh sách thể loại" />

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <AdminSearch
              placeholder="Tìm kiếm thể loại..."
              value={search}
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

          <Link to="/content-comics/genres/create">
            <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              <span className="text-lg">+</span>
              Thêm thể loại
            </button>
          </Link>
        </div>

        <AdminTable
          columns={columns}
          data={currentGenres}
          currentPage={currentPage}
          renderRow={(g) => {
            const cfg = GENRE_STATUS[g.status] ?? GENRE_STATUS.show;

            return (
              <tr key={g._id} className="border-t hover:bg-gray-50">
                <td className="px-5 py-3.5  text-sm text-center text-slate-500">
                  {g.code}
                </td>

                <td className="px-5 py-3.5 font-medium">{g.name}</td>

                <td className="px-5 py-3.5 text-gray-600 truncate">
                  {g.description || "—"}
                </td>

                <td className="px-5 py-3.5 text-center">
                  <select
                    value={g.status}
                    onChange={(e) =>
                      setPendingChange({ id: g._id, newStatus: e.target.value })
                    }
                    className={`cursor-pointer px-2 py-1 text-xs rounded-full font-medium border-0 outline-none ${cfg.style}`}
                    style={{ textAlignLast: "center" }}
                  >
                    {Object.entries(GENRE_STATUS).map(([key, option]) => (
                      <option key={key} value={key}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </td>

                <td className="px-5 py-3.5 text-center">
                  {formatDate(g.createdAt)}
                </td>

                <td className="px-5 py-3.5">
                  <div className="flex justify-center gap-2">
                    <Link
                      to={`/content-comics/genres/update/${g._id}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-sm"
                    >
                      Sửa
                    </Link>
                    <button
                      onClick={() => setDeleteId(g._id)}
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
        config={GENRE_STATUS}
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

export default Genres;
