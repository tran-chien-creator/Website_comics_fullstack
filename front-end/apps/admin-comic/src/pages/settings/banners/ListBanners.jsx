import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import AdminTable from "../../../components/AdminTable";
import AdminBreadcrumb from "../../../components/AdminBreadcrumb";
import AdminSearch from "../../../components/AdminSearch";
import AdminSort from "../../../components/AdminSort";
import AdminPagination from "../../../components/AdminPagination";
import AdminConfirmDeleteModal from "../../../components/AdminConfirmDeleteModal";
import AdminConfirmStatusModal from "../../../components/AdminConfirmStatusModal";

/* ───────────── STATUS CONFIG ───────────── */

const BANNER_STATUS = {
  show: { label: "Hiển thị", style: "bg-green-100 text-green-700" },
  hide: { label: "Ẩn", style: "bg-yellow-100 text-yellow-700" },
};

/* SORT OPTIONS */

const sortOptions = [
  { label: "Tất cả", value: "all" },
  { label: "A → Z", value: "az" },
  { label: "Z → A", value: "za" },
];

/* FILTER OPTIONS */

const filterOptions = [
  { label: "Hiển thị", value: "show" },
  { label: "Ẩn", value: "hide" },
];

function Banners() {
  const [banners, setBanners] = useState([
    {
      id: 1,
      name: "Banner Trang Chủ",
      image: "https://via.placeholder.com/120x60",
      status: "show",
      createdAt: "01/03/2026",
    },
    {
      id: 2,
      name: "Banner Khuyến Mãi",
      image: "https://via.placeholder.com/120x60",
      status: "show",
      createdAt: "02/03/2026",
    },
    {
      id: 3,
      name: "Banner Sidebar",
      image: "https://via.placeholder.com/120x60",
      status: "hide",
      createdAt: "03/03/2026",
    },
  ]);

  const [search, setSearch] = useState("");
  const [sortType, setSortType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showSort, setShowSort] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [pendingChange, setPendingChange] = useState(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get("page") || "1");
  const itemsPerPage = 5;

  /* ───────── FILTER + SORT ───────── */

  let filteredBanners = [...banners];

  filteredBanners = filteredBanners.filter((banner) =>
    banner.name.toLowerCase().includes(search.toLowerCase()),
  );

  if (statusFilter) {
    filteredBanners = filteredBanners.filter(
      (banner) => banner.status === statusFilter,
    );
  }

  filteredBanners.sort((a, b) => {
    const dateA = new Date(a.createdAt.split("/").reverse().join("-"));
    const dateB = new Date(b.createdAt.split("/").reverse().join("-"));
    return dateB - dateA;
  });

  if (sortType === "az") {
    filteredBanners.sort((a, b) => a.name.localeCompare(b.name));
  }

  if (sortType === "za") {
    filteredBanners.sort((a, b) => b.name.localeCompare(a.name));
  }

  /* ───────── PAGINATION ───────── */

  const totalPages = Math.ceil(filteredBanners.length / itemsPerPage);

  if (currentPage > totalPages && totalPages > 0) {
    setSearchParams((prev) => {
      prev.set("page", totalPages);
      return prev;
    });
  }

  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;

  const currentBanners = filteredBanners.slice(indexOfFirst, indexOfLast);

  /* ───────── ĐỔI TRẠNG THÁI ───────── */

  const confirmStatusChange = () => {
    const { id, newStatus } = pendingChange;

    setBanners((prev) =>
      prev.map((banner) =>
        banner.id === id ? { ...banner, status: newStatus } : banner,
      ),
    );

    toast.success(`Đã chuyển sang "${BANNER_STATUS[newStatus].label}"`);

    setPendingChange(null);
  };

  /* ───────── XÓA ───────── */

  const handleDelete = (id) => {
    setBanners((prev) => prev.filter((banner) => banner.id !== id));

    toast.success("Xóa banner thành công!");

    setDeleteId(null);
  };

  const columns = [
    { title: "Mã banner", align: "text-center" },
    { title: "Hình ảnh", align: "text-center" },
    { title: "Tên banner" },
    { title: "Trạng thái", align: "text-center" },
    { title: "Ngày tạo", align: "text-center" },
    { title: "Hành động", align: "text-center" },
  ];

  return (
    <div className="bg-slate-100">
      <AdminBreadcrumb title="Danh sách banner" />

      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <AdminSearch
              value={search}
              placeholder="Tìm kiếm banner..."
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

          <Link to="/settings/banners/create">
            <button className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              <span className="text-lg">+</span>
              Thêm banner
            </button>
          </Link>
        </div>

        <AdminTable
          columns={columns}
          data={currentBanners}
          currentPage={currentPage}
          renderRow={(banner) => {
            const cfg = BANNER_STATUS[banner.status];

            return (
              <tr key={banner.id} className="border-t hover:bg-gray-50">
                <td className="px-5 py-3.5 text-center">{banner.id}</td>

                <td className="px-5 py-3.5 text-center">
                  <img
                    src={banner.image}
                    alt={banner.name}
                    className="h-12 w-auto mx-auto rounded"
                  />
                </td>

                <td className="px-5 py-3.5 font-medium">{banner.name}</td>

                <td className="px-5 py-3.5 text-center">
                  <select
                    value={banner.status}
                    onChange={(e) =>
                      setPendingChange({
                        id: banner.id,
                        newStatus: e.target.value,
                      })
                    }
                    className={`cursor-pointer px-2 py-1 text-xs rounded-full font-medium border-0 outline-none ${cfg.style}`}
                    style={{ textAlignLast: "center" }}
                  >
                    {Object.entries(BANNER_STATUS).map(([key, option]) => (
                      <option key={key} value={key}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </td>

                <td className="px-5 py-3.5 text-center">{banner.createdAt}</td>

                <td className="px-5 py-3.5">
                  <div className="flex justify-center gap-2">
                    <Link
                      to={`/settings/banners/update/${banner.id}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-sm"
                    >
                      Sửa
                    </Link>

                    <button
                      onClick={() => setDeleteId(banner.id)}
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
        config={BANNER_STATUS}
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

export default Banners;
