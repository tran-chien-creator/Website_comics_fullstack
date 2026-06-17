import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import AdminTable from "../../components/AdminTable";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import AdminSearch from "../../components/AdminSearch";
import AdminSort from "../../components/AdminSort";
import AdminPagination from "../../components/AdminPagination";
import AdminConfirmDeleteModal from "../../components/AdminConfirmDeleteModal";
import AdminConfirmStatusModal from "../../components/AdminConfirmStatusModal";
import SuppliersAPI from "../../api/suppliers-api/SuppliersAPI";

/* ───────── STATUS CONFIG ───────── */

const SUPPLIER_STATUS = {
  active: { label: "Đang hợp tác", style: "bg-green-100 text-green-700" },
  pause: { label: "Tạm ngừng hợp tác", style: "bg-yellow-100 text-yellow-700" },
  stop: { label: "Ngừng hợp tác", style: "bg-red-100 text-red-700" },
};

/* ───────── SORT / FILTER OPTIONS ───────── */

const sortOptions = [
  { label: "Tất cả", value: "all" },
  { label: "A → Z", value: "az" },
  { label: "Z → A", value: "za" },
];

const filterOptions = [
  { label: "Đang hợp tác", value: "active" },
  { label: "Tạm ngừng hợp tác", value: "pause" },
  { label: "Ngừng hợp tác", value: "stop" },
];

/* ───────── COLUMNS ───────── */

const COLUMNS = [
  { title: "Mã nhà cung cấp", align: "text-center", width: "w-[170px]" },
  { title: "Tên nhà cung cấp", width: "w-[180px]" },
  { title: "Email" },
  { title: "Số điện thoại", align: "text-center" },
  { title: "Trạng thái", align: "text-center" },
  { title: "Ngày tạo", align: "text-center" },
  { title: "Hành động", align: "text-center" },
];

const ITEMS_PER_PAGE = 5;

/* ───────── COMPONENT ───────── */

function ListSuppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortType, setSortType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showSort, setShowSort] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [pendingChange, setPendingChange] = useState(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get("page") || "1");

  /* ───────── Fetch danh sách ───────── */

  useEffect(() => {
    const fetchSuppliers = async () => {
      try {
        setLoading(true);
        const res = await SuppliersAPI.getAll();
        setSuppliers(res.data);
      } catch (error) {
        toast.error("Không thể tải danh sách nhà cung cấp!");
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchSuppliers();
  }, []);

  /* ───────── Filter + Sort ───────── */

  const filteredSuppliers = useMemo(() => {
    let filtered = suppliers.filter((sup) =>
      sup.name.toLowerCase().includes(search.toLowerCase()),
    );

    if (statusFilter) {
      filtered = filtered.filter((sup) => sup.status === statusFilter);
    }

    filtered = [...filtered].sort((a, b) => {
      const toDate = (str) => new Date(str);
      return toDate(b.createdAt) - toDate(a.createdAt);
    });

    if (sortType === "az")
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    if (sortType === "za")
      return [...filtered].sort((a, b) => b.name.localeCompare(a.name));
    return filtered;
  }, [suppliers, search, sortType, statusFilter]);

  /* ───────── Pagination ───────── */

  const totalPages = Math.ceil(filteredSuppliers.length / ITEMS_PER_PAGE);
  const indexOfFirst = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentSuppliers = filteredSuppliers.slice(
    indexOfFirst,
    indexOfFirst + ITEMS_PER_PAGE,
  );

  if (currentPage > totalPages && totalPages > 0) {
    setSearchParams((prev) => {
      prev.set("page", totalPages);
      return prev;
    });
  }

  /* ───────── Đổi trạng thái ───────── */

  const confirmStatusChange = async () => {
    const { id, newStatus } = pendingChange;
    try {
      await SuppliersAPI.update(id, { status: newStatus });
      setSuppliers((prev) =>
        prev.map((sup) =>
          sup._id === id ? { ...sup, status: newStatus } : sup,
        ),
      );
      toast.success(`Đã chuyển sang "${SUPPLIER_STATUS[newStatus].label}"`);
    } catch (error) {
      toast.error("Cập nhật trạng thái thất bại!");
      console.error(error);
    } finally {
      setPendingChange(null);
    }
  };

  /* ───────── Xóa ───────── */

  const handleDelete = async (id) => {
    try {
      await SuppliersAPI.delete(id);
      setSuppliers((prev) => prev.filter((sup) => sup._id !== id));
      toast.success("Xóa nhà cung cấp thành công!");
    } catch (error) {
      toast.error("Xóa nhà cung cấp thất bại!");
      console.error(error);
    } finally {
      setDeleteId(null);
    }
  };

  /* ───────── Render ───────── */

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb title="Danh sách nhà cung cấp" />

      <div className="bg-white rounded-xl shadow-sm p-6">
        {/* Search + Sort */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <AdminSearch
              value={search}
              placeholder="Tìm kiếm nhà cung cấp..."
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

          <Link to="/suppliers/create">
            <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              <span className="text-lg">+</span>
              Thêm nhà cung cấp
            </button>
          </Link>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="flex justify-center items-center py-16 text-slate-400 text-sm">
            Đang tải dữ liệu...
          </div>
        ) : (
          <AdminTable
            columns={COLUMNS}
            data={currentSuppliers}
            currentPage={currentPage}
            renderRow={(sup) => (
              <tr key={sup._id} className="border-t hover:bg-gray-50">
                <td className="px-5 py-3.5 text-center text-slate-500 text-sm">
                  {sup.code}
                </td>

                <td className="px-5 py-3.5 font-medium">{sup.name}</td>

                <td className="px-5 py-3.5 text-gray-600">{sup.email}</td>

                <td className="px-5 py-3.5 text-center">{sup.phone}</td>

                {/* Trạng thái */}
                <td className="px-5 py-3.5 text-center">
                  <select
                    value={sup.status}
                    onChange={(e) =>
                      setPendingChange({
                        id: sup._id,
                        newStatus: e.target.value,
                      })
                    }
                    className={`cursor-pointer px-3 py-1 text-xs rounded-full font-medium border-0 outline-none ${SUPPLIER_STATUS[sup.status]?.style}`}
                    style={{ textAlignLast: "center" }}
                  >
                    {Object.entries(SUPPLIER_STATUS).map(([key, value]) => (
                      <option key={key} value={key}>
                        {value.label}
                      </option>
                    ))}
                  </select>
                </td>

                <td className="px-5 py-3.5 text-center">
                  {new Date(sup.createdAt).toLocaleDateString("vi-VN")}
                </td>

                <td className="px-5 py-3.5">
                  <div className="flex justify-center gap-2">
                    <Link
                      to={`/suppliers/update/${sup._id}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-sm"
                    >
                      Sửa
                    </Link>
                    <button
                      onClick={() => setDeleteId(sup._id)}
                      className="bg-[#f1f5f9] hover:bg-[#e2e8f0] text-gray-700 px-3 py-1.5 rounded-md text-sm"
                    >
                      Xóa
                    </button>
                  </div>
                </td>
              </tr>
            )}
          />
        )}

        <AdminPagination totalPages={totalPages} />
      </div>

      {/* Modal xác nhận đổi trạng thái */}
      <AdminConfirmStatusModal
        pendingChange={pendingChange}
        config={SUPPLIER_STATUS}
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingChange(null)}
      />

      {/* Modal xác nhận xóa */}
      {deleteId && (
        <AdminConfirmDeleteModal
          onCancel={() => setDeleteId(null)}
          onConfirm={() => handleDelete(deleteId)}
        />
      )}
    </div>
  );
}

export default ListSuppliers;
