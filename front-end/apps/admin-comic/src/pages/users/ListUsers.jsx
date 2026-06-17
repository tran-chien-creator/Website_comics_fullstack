import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";

import AdminTable from "../../components/AdminTable";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import AdminSearch from "../../components/AdminSearch";
import AdminSort from "../../components/AdminSort";
import AdminPagination from "../../components/AdminPagination";
import AdminConfirmDeleteModal from "../../components/AdminConfirmDeleteModal";
import AdminConfirmStatusModal from "../../components/AdminConfirmStatusModal";

const API_BASE = "http://localhost:5000/content-comics/users";

/* ───────── STATUS CONFIG ───────── */

const USER_STATUS = {
  active: {
    label: "Hoạt động",
    style: "bg-green-100 text-green-700",
  },
  inactive: {
    label: "Tạm khóa",
    style: "bg-yellow-100 text-yellow-700",
  },
  banned: {
    label: "Bị cấm",
    style: "bg-red-100 text-red-700",
  },
};

/* SORT OPTIONS */

const sortOptions = [
  { label: "Tất cả", value: "all" },
  { label: "A → Z", value: "az" },
  { label: "Z → A", value: "za" },
];

/* FILTER OPTIONS */

const filterOptions = [
  { label: "Hoạt động", value: "active" },
  { label: "Tạm khóa", value: "inactive" },
  { label: "Bị cấm", value: "banned" },
];

function ListUsers() {
  const [users, setUsers] = useState([]);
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

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await axios.get(API_BASE);
      setUsers(response.data);
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi tải danh sách người dùng");
    } finally {
      setLoading(false);
    }
  };

  /* ───────── FILTER + SORT ───────── */

  let filteredUsers = [...users];

  /* SEARCH */

  filteredUsers = filteredUsers.filter(
    (user) =>
      user.name.toLowerCase().includes(search.toLowerCase()) ||
      user.email.toLowerCase().includes(search.toLowerCase()),
  );

  /* FILTER STATUS */

  if (statusFilter) {
    filteredUsers = filteredUsers.filter(
      (user) => user.status === statusFilter,
    );
  }

  /* SORT THEO NGÀY */

  filteredUsers.sort((a, b) => {
    const dateA = new Date(a.createdAt);
    const dateB = new Date(b.createdAt);
    return dateB - dateA;
  });

  /* SORT A-Z */

  if (sortType === "az") {
    filteredUsers.sort((a, b) => a.name.localeCompare(b.name));
  }

  /* SORT Z-A */

  if (sortType === "za") {
    filteredUsers.sort((a, b) => b.name.localeCompare(a.name));
  }

  /* ───────── PAGINATION ───────── */

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

  if (currentPage > totalPages && totalPages > 0) {
    setSearchParams((prev) => {
      prev.set("page", totalPages);
      return prev;
    });
  }

  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;

  const currentUsers = filteredUsers.slice(indexOfFirst, indexOfLast);

  /* ───────── ĐỔI TRẠNG THÁI ───────── */

  const confirmStatusChange = async () => {
    const { id, newStatus } = pendingChange;
    try {
      await axios.patch(`${API_BASE}/${id}/status`, { status: newStatus });
      toast.success(`Đã chuyển sang "${USER_STATUS[newStatus].label}"`);
      fetchUsers(); // Refresh data
      setPendingChange(null);
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi cập nhật trạng thái");
    }
  };

  /* ───────── XÓA ───────── */

  const handleDelete = async (id) => {
    try {
      await axios.delete(`${API_BASE}/${id}`);
      toast.success("Xóa tài khoản thành công!");
      fetchUsers(); // Refresh data
      setDeleteId(null);
    } catch (err) {
      console.error(err);
      toast.error("Lỗi khi xóa người dùng");
    }
  };

  const columns = [
    { title: "Mã tài khoản", align: "text-center" },
    { title: "Tên người dùng" },
    { title: "Email" },
    { title: "Vai trò", align: "text-center" },
    { title: "Trạng thái", align: "text-center" },
    { title: "Ngày tạo", align: "text-center" },
    { title: "Hành động", align: "text-center" },
  ];

  if (loading) return <div className="p-6">Đang tải...</div>;

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb title="Danh sách tài khoản" />

      <div className="bg-white rounded-xl shadow-sm p-6">
        {/* Search + Sort */}

        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <AdminSearch
              value={search}
              placeholder="Tìm kiếm người dùng..."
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

          <Link to="/users/create">
            <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              <span className="text-lg">+</span>
              Thêm tài khoản
            </button>
          </Link>
        </div>

        {/* Table */}

        <AdminTable
          columns={columns}
          data={currentUsers}
          currentPage={currentPage}
          renderRow={(user) => (
            <tr key={user._id} className="border-t hover:bg-gray-50">
              <td className="px-5 py-3.5 text-center">{user.code}</td>

              <td className="px-5 py-3.5 font-medium">{user.name}</td>

              <td className="px-5 py-3.5 text-gray-600 break-all">
                {user.email}
              </td>

              <td className="px-5 py-3.5 text-center">
                {user.role === "admin" ? "Admin" : "Khách hàng"}
              </td>

              {/* STATUS */}

              <td className="px-5 py-3.5 text-center">
                <select
                  value={user.status}
                  onChange={(e) =>
                    setPendingChange({
                      id: user._id,
                      newStatus: e.target.value,
                    })
                  }
                  className={`cursor-pointer px-3 py-1 text-xs rounded-full font-medium border-0 outline-none ${USER_STATUS[user.status].style}`}
                  style={{ textAlignLast: "center" }}
                >
                  {Object.entries(USER_STATUS).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value.label}
                    </option>
                  ))}
                </select>
              </td>

              <td className="px-5 py-3.5 text-center">
                {new Date(user.createdAt).toLocaleDateString("vi-VN")}
              </td>

              <td className="px-5 py-3.5">
                <div className="flex justify-center gap-2">
                  <Link
                    to={`/users/update/${user._id}`}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-sm"
                  >
                    Sửa
                  </Link>

                  <button
                    onClick={() => setDeleteId(user._id)}
                    className="bg-[#f1f5f9] hover:bg-[#e2e8f0] text-gray-700 px-3 py-1.5 rounded-md text-sm"
                  >
                    Xóa
                  </button>
                </div>
              </td>
            </tr>
          )}
        />

        {/* Pagination */}

        <AdminPagination totalPages={totalPages} />
      </div>

      {/* Modal đổi trạng thái */}

      <AdminConfirmStatusModal
        pendingChange={pendingChange}
        config={USER_STATUS}
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingChange(null)}
        reversible={true}
      />

      {/* Modal xóa */}

      {deleteId && (
        <AdminConfirmDeleteModal
          onCancel={() => setDeleteId(null)}
          onConfirm={() => handleDelete(deleteId)}
        />
      )}
    </div>
  );
}

export default ListUsers;
