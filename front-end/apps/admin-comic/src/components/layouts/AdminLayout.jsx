import { useState } from "react";
import { Outlet, NavLink, useLocation, useNavigate } from "react-router-dom";
import { clearAdminSession } from "../ProtectedRoute";

const getRouteMenu = (pathname) => {
  if (
    pathname.startsWith("/content-comics/categories") ||
    pathname.startsWith("/content-comics/genres") ||
    pathname.startsWith("/content-comics/comics")
  )
    return "content";
  if (
    pathname.startsWith("/stocks/list_imports") ||
    pathname.startsWith("/stocks/import_detail") ||
    pathname.startsWith("/stocks/create") ||
    pathname.startsWith("/stocks/edit_import")
  )
    return "imports";
  if (pathname.startsWith("/stocks")) return "stocks";
  if (pathname.startsWith("/suppliers")) return "suppliers";
  if (pathname.startsWith("/users")) return "users";
  if (pathname.startsWith("/contacts")) return "contacts";
  if (pathname.startsWith("/reports")) return "reports";
  if (pathname.startsWith("/orders")) return "orders";
  if (pathname.startsWith("/comments")) return "comments";
  if (pathname.startsWith("/coupons")) return "discount-codes";
  if (pathname.startsWith("/settings")) return "settings";
  if (pathname === "/") return "home";
  return "";
};

const getActiveChild = (pathname) => {
  if (
    pathname.startsWith("/stocks/statistics") ||
    pathname.startsWith("/stocks/import_stock")
  )
    return "/stocks/list";
  if (
    pathname.startsWith("/stocks/update_import") ||
    pathname.startsWith("/stocks/import_stock") ||
    pathname.startsWith("/stocks/import_detail") ||
    pathname.startsWith("/stocks/edit_import") ||
    pathname.startsWith("/stocks/create")
  )
    return "/stocks/list_imports";
  return pathname;
};

function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();

  const adminName = localStorage.getItem("adminName") || "Admin";

  const handleLogout = () => {
    clearAdminSession();
    navigate("/login", { replace: true });
  };

  const activeHighlight = getRouteMenu(location.pathname);

  const [openGroup, setOpenGroup] = useState(activeHighlight);
  const [lastPathname, setLastPathname] = useState(location.pathname);

  if (location.pathname !== lastPathname) {
    setLastPathname(location.pathname);
    setOpenGroup(activeHighlight);
  }

  const toggleMenu = (key) => {
    setOpenGroup((prev) => (prev === key ? "" : key));
  };

  const navItem = "flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400";

  const navClass =
    (to = "") =>
    ({ isActive }) => {
      const active = isActive || getActiveChild(location.pathname) === to;
      return `${navItem} ${
        active ? "text-white font-medium" : "hover:text-white"
      } hover:bg-slate-700 transition-all duration-300 ease-out hover:pl-5`;
    };

  const parentClass = (key) =>
    activeHighlight === key
      ? `${navItem} !bg-blue-600 !text-white shadow`
      : `${navItem} hover:bg-slate-700 hover:text-white`;

  return (
    <div className="h-screen flex bg-slate-100">
      {/* Sidebar */}
      <aside className="w-64 bg-gradient-to-b from-slate-900 to-slate-800 text-slate-200 flex flex-col">
        {/* Logo */}
        <div className="h-44 flex items-center justify-center border-b border-slate-700">
          <img
            src="/src/assets/Logo/logo.png"
            alt="Admin Logo"
            className="h-36 w-auto object-contain drop-shadow-2xl"
          />
        </div>

        {/* Menu */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto text-sm [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {/* Trang chủ */}
          <NavLink to="/" end className={`${parentClass("home")} group`}>
            <div className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
              <svg
                className="w-5 h-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 9.75L12 4l9 5.75V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1V9.75z"
                />
              </svg>
              <span>Trang chủ</span>
            </div>
          </NavLink>

          {/* Nội dung truyện */}
          <details open={openGroup === "content"} className="group">
            <summary
              onClick={(e) => {
                e.preventDefault();
                toggleMenu("content");
              }}
              className={`${parentClass("content")} group cursor-pointer flex items-center justify-between list-none`}
            >
              <span className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
                <svg
                  className="w-5 h-5 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 6v12m-6-9h12M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1z"
                  />
                </svg>
                <span>Nội dung truyện</span>
              </span>
              <svg
                className="w-4 h-4 transition-transform duration-300 group-open:rotate-90"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
            </summary>
            <div className="ml-4 mt-1 space-y-1 overflow-hidden max-h-0 opacity-0 transition-all duration-300 ease-out group-open:max-h-40 group-open:opacity-100">
              <NavLink
                to="/content-comics/categories"
                className={navClass("/categories")}
              >
                Danh sách danh mục
              </NavLink>
              <NavLink
                to="/content-comics/genres"
                className={navClass("/genres")}
              >
                Danh sách thể loại
              </NavLink>
              <NavLink
                to="/content-comics/comics"
                className={navClass("/comics")}
              >
                Danh sách truyện
              </NavLink>
            </div>
          </details>

          {/* Quản lý tồn kho */}
          <details open={openGroup === "stocks"} className="group">
            <summary
              onClick={(e) => {
                e.preventDefault();
                toggleMenu("stocks");
              }}
              className={`${parentClass("stocks")} list-none cursor-pointer`}
            >
              <div className="flex items-center justify-between w-full transition-transform duration-300 ease-out group-hover:translate-x-1">
                <span className="flex items-center gap-3">
                  <svg
                    className="w-5 h-5 shrink-0"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 7l9 5 9-5M3 7v10l9 5 9-5V7M12 12v10"
                    />
                  </svg>
                  <span>Kho</span>
                </span>
                <svg
                  className="w-4 h-4 shrink-0 transition-transform duration-300 group-open:rotate-90"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </div>
            </summary>
            <div className="ml-4 mt-1 space-y-1 overflow-hidden max-h-0 opacity-0 transition-all duration-300 ease-out group-open:max-h-40 group-open:opacity-100">
              <NavLink to="/stocks/list" className={navClass("/stocks/list")}>
                Danh sách tồn kho
              </NavLink>
            </div>
          </details>
          {/* Quản lý đơn nhập — nav riêng */}
          <NavLink
            to="/stocks/list_imports"
            className={`${parentClass("imports")} group`}
          >
            <div className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
              <svg
                className="w-5 h-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 13h6m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414A1 1 0 0119 9.414V19a2 2 0 01-2 2z"
                />
              </svg>
              <span>Quản lý đơn nhập</span>
            </div>
          </NavLink>
          {/* Nhà cung cấp */}
          <NavLink
            to="/suppliers/list"
            className={`${parentClass("suppliers")} group`}
          >
            <div className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
              <svg
                className="w-5 h-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 17a2 2 0 11-4 0 2 2 0 014 0zm10 0a2 2 0 11-4 0 2 2 0 014 0zM5 17h2m10 0h2M3 5h11v12M14 9h4l3 4v4h-3"
                />
              </svg>
              <span>Nhà cung cấp</span>
            </div>
          </NavLink>

          {/* Đơn hàng */}
          <NavLink
            to="/orders/list"
            className={`${parentClass("orders")} group`}
          >
            <div className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
              <svg
                className="w-5 h-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12h6m-6 4h6M7 4h10l2 2v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6a2 2 0 012-2z"
                />
              </svg>
              <span>Đơn hàng</span>
            </div>
          </NavLink>

          {/* Quản lý mã giảm giá */}
          <NavLink
            to="/coupons/list"
            className={`${parentClass("discount-codes")} group`}
          >
            <div className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
              <svg
                className="w-5 h-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                />
              </svg>
              <span>Quản lý mã giảm giá</span>
            </div>
          </NavLink>

          {/* Người dùng */}
          <NavLink to="/users/list" className={`${parentClass("users")} group`}>
            <div className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
              <svg
                className="w-5 h-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 12a4 4 0 100-8 4 4 0 000 8z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 20a8 8 0 0116 0"
                />
              </svg>
              <span>Người dùng</span>
            </div>
          </NavLink>

          {/* Quản lý bình luận */}
          <NavLink
            to="/comments/list"
            className={`${parentClass("comments")} group`}
          >
            <div className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
              <svg
                className="w-5 h-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-4l-4 4z"
                />
              </svg>
              <span>Quản lý bình luận</span>
            </div>
          </NavLink>

          {/* Liên hệ */}
          <NavLink
            to="/contacts/list"
            className={`${parentClass("contacts")} group`}
          >
            <div className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
              <svg
                className="w-5 h-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              <span>Liên hệ</span>
            </div>
          </NavLink>

          {/* Báo cáo */}
          <NavLink
            to="/reports/all"
            className={`${parentClass("reports")} group`}
          >
            <div className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
              <svg
                className="w-5 h-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 3v18m4-10v10m4-6v6M3 17h18"
                />
              </svg>
              <span>Báo cáo doanh thu</span>
            </div>
          </NavLink>

          {/* Hệ thống */}
          <details open={openGroup === "settings"} className="group">
            <summary
              onClick={(e) => {
                e.preventDefault();
                toggleMenu("settings");
              }}
              className={`${parentClass("settings")} group cursor-pointer flex items-center justify-between list-none`}
            >
              <span className="flex items-center gap-3 transition-transform duration-300 ease-out group-hover:translate-x-1">
                <svg
                  className="w-5 h-5 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11.983 5.845a1.5 1.5 0 012.034 0l.284.262a1.5 1.5 0 001.835.164l.34-.196a1.5 1.5 0 012.048.548l.196.34a1.5 1.5 0 001.375.752h.327a1.5 1.5 0 011.5 1.5v.392a1.5 1.5 0 01-.752 1.375l-.34.196a1.5 1.5 0 00-.548 2.048l.196.34a1.5 1.5 0 01-.548 2.048l-.34.196a1.5 1.5 0 00-.752 1.375v.392a1.5 1.5 0 01-1.5 1.5h-.327a1.5 1.5 0 00-1.375.752l-.196.34a1.5 1.5 0 01-2.048.548l-.34-.196a1.5 1.5 0 00-1.835.164l-.284.262a1.5 1.5 0 01-2.034 0l-.284-.262a1.5 1.5 0 00-1.835-.164l-.34.196a1.5 1.5 0 01-2.048-.548l-.196-.34a1.5 1.5 0 00-1.375-.752H3.5a1.5 1.5 0 01-1.5-1.5v-.392a1.5 1.5 0 01.752-1.375l.34-.196a1.5 1.5 0 00.548-2.048l-.196-.34a1.5 1.5 0 01.548-2.048l.34-.196A1.5 1.5 0 004.5 9.22v-.392a1.5 1.5 0 011.5-1.5h.327a1.5 1.5 0 001.375-.752l.196-.34a1.5 1.5 0 012.048-.548l.34.196a1.5 1.5 0 001.835-.164l.284-.262z"
                  />
                </svg>
                <span>Hệ thống</span>
              </span>
              <svg
                className="w-4 h-4 transition-transform duration-300 group-open:rotate-90"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M9 5l7 7-7 7" />
              </svg>
            </summary>
            <div className="ml-4 mt-1 space-y-1 overflow-hidden max-h-0 opacity-0 transition-all duration-300 ease-out group-open:max-h-40 group-open:opacity-100">
              <NavLink
                to="/settings/banners"
                className={navClass("/settings/banners")}
              >
                Quản lý banner
              </NavLink>
            </div>
          </details>
        </nav>

        <div className="p-4 border-t border-slate-700 text-xs text-slate-400">
          © 2026 Comic Admin
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b flex items-center justify-between px-6 shrink-0">
          <div className="w-1/3 relative">
            <span className="absolute inset-y-0 right-3 flex items-center text-slate-400 pointer-events-none">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Tìm kiếm..."
              className="w-full pr-10 pl-4 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex items-center gap-4 relative">
            <button className="relative text-slate-500 hover:text-indigo-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5m6 0a3 3 0 11-6 0h6z"
                />
              </svg>
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>

            <button className="relative text-slate-500 hover:text-indigo-600">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />
            </button>

            <div className="relative group">
              <div
                className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold cursor-pointer text-sm"
                title={adminName}
              >
                {adminName.charAt(0).toUpperCase()}
              </div>
              <div className="absolute right-0 top-full pt-2 hidden group-hover:block z-50">
                <div className="w-48 bg-white border rounded-lg shadow-lg">
                  <div className="px-4 py-2 text-xs text-slate-500 border-b truncate">
                    {adminName}
                  </div>
                  <button
                    type="button"
                    className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
                  >
                    Thông tin cá nhân
                  </button>
                  <hr className="my-1" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-slate-100"
                  >
                    Đăng xuất
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <main
          key={location.pathname}
          className="flex-1 overflow-y-auto p-6 bg-slate-100"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
