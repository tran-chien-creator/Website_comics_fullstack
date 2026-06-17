import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import ContactAPI from "../../api/contactApi.js";

import AdminTable from "../../components/AdminTable";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import AdminSearch from "../../components/AdminSearch";
import AdminSort from "../../components/AdminSort";
import AdminPagination from "../../components/AdminPagination";
import AdminConfirmDeleteModal from "../../components/AdminConfirmDeleteModal";

/* ───────── STATUS CONFIG ───────── */
const CONTACT_STATUS = {
  pending: { label: "Chưa trả lời", style: "bg-yellow-100 text-yellow-700" },
  replied: { label: "Đã trả lời", style: "bg-green-100 text-green-700" },
};

/* ───────── SORT / FILTER OPTIONS ───────── */
const sortOptions = [
  { label: "Tất cả", value: "all" },
  { label: "A → Z", value: "az" },
  { label: "Z → A", value: "za" },
];

const filterOptions = [
  { label: "Chưa trả lời", value: "pending" },
  { label: "Đã trả lời", value: "replied" },
];

/* ───────── COLUMNS ───────── */
const COLUMNS = [
  { title: "Mã liên hệ", align: "text-center" },
  { title: "Tên người gửi" },
  { title: "Email" },
  { title: "Tiêu đề", align: "text-center" },
  { title: "Trạng thái", align: "text-center" },
  { title: "Ngày gửi", align: "text-center" },
  { title: "Hành động", align: "text-center" },
];

const ITEMS_PER_PAGE = 5;

/* ───────── COMPONENT ───────── */
function ListContact() {
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState("");
  const [sortType, setSortType] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showSort, setShowSort] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const [searchParams] = useSearchParams();
  const currentPage = parseInt(searchParams.get("page") || "1");

  /* ───────── FETCH DATA ───────── */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await ContactAPI.getAll();
        const data = res.data;

        const mapped = data.map((item) => ({
          id: item._id, // giữ lại để dùng cho Link và Delete
          code: item.code, // CT001, CT002...
          name: item.name,
          email: item.email,
          subject: item.subject,
          status: item.status === "resolved" ? "replied" : "pending",
          createdAt: new Date(item.createdAt).toLocaleDateString("vi-VN"),
        }));

        setContacts(mapped);
      } catch (err) {
        console.error("Lỗi lấy danh sách liên hệ:", err);
        toast.error("Không lấy được dữ liệu liên hệ");
      }
    };

    fetchData();
  }, []);

  /* ───────── FILTER + SORT ───────── */
  const filteredContacts = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    let list = contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(keyword) ||
        c.email.toLowerCase().includes(keyword) ||
        c.subject.toLowerCase().includes(keyword),
    );

    if (statusFilter) {
      list = list.filter((c) => c.status === statusFilter);
    }

    if (sortType === "az") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortType === "za") {
      return [...list].sort((a, b) => b.name.localeCompare(a.name));
    }

    return list;
  }, [contacts, search, sortType, statusFilter]);

  /* ───────── PAGINATION ───────── */
  const totalPages = Math.ceil(filteredContacts.length / ITEMS_PER_PAGE);
  const indexOfFirst = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentContacts = filteredContacts.slice(
    indexOfFirst,
    indexOfFirst + ITEMS_PER_PAGE,
  );

  /* ───────── XÓA ───────── */
  const handleDelete = async (id) => {
    try {
      await ContactAPI.delete(id);

      setContacts((prev) => prev.filter((c) => c.id !== id));

      toast.success("Đã xóa liên hệ");
    } catch (err) {
      console.error(err);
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
          { label: "Liên hệ", to: "/contacts/list" },
          { label: "Danh sách liên hệ" },
        ]}
      />

      <div className="bg-white rounded-xl shadow-sm p-6">
        {/* Search + Sort */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
            <AdminSearch
              value={search}
              placeholder="Tìm kiếm liên hệ..."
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
        </div>

        <p className="text-sm text-gray-400 italic mb-4">
          💡 Nhấn <strong>Trả lời</strong> để phản hồi liên hệ chưa được xử lý.
        </p>

        {/* Table */}
        <AdminTable
          columns={COLUMNS}
          data={currentContacts}
          currentPage={currentPage}
          renderRow={(contact) => {
            const cfg = CONTACT_STATUS[contact.status];

            return (
              <tr key={contact.id} className="border-t hover:bg-gray-50">
                {/* Mã liên hệ */}
                <td className="px-5 py-3.5 text-center text-sm text-slate-500">
                  {contact.code}
                </td>

                <td className="px-5 py-3.5 font-medium">{contact.name}</td>
                <td className="px-5 py-3.5 text-gray-600 ">{contact.email}</td>
                <td className="px-5 py-3.5 text-gray-600 text-center">
                  {contact.subject}
                </td>

                {/* Trạng thái */}
                <td className="px-5 py-3.5 text-center">
                  <span
                    className={`px-3 py-1 text-xs rounded-full font-medium ${cfg.style}`}
                  >
                    {cfg.label}
                  </span>
                </td>

                <td className="px-5 py-3.5 text-center">{contact.createdAt}</td>

                {/* Hành động */}
                <td className="px-5 py-3.5">
                  <div className="flex justify-center gap-2">
                    {contact.status === "pending" && (
                      <Link
                        to={`/contacts/reply/${contact.id}`}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-md text-sm"
                      >
                        Trả lời
                      </Link>
                    )}

                    <button
                      onClick={() => setDeleteId(contact.id)}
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

      {/* Modal xác nhận xóa */}
      {deleteId && (
        <AdminConfirmDeleteModal
          onCancel={() => setDeleteId(null)}
          onConfirm={() => handleDelete(deleteId)}
        />
      )}
    </>
  );
}

export default ListContact;
