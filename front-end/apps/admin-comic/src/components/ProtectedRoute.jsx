import { Navigate, Outlet, useLocation } from "react-router-dom";

export const ADMIN_TOKEN_KEY = "adminToken";
export const ADMIN_ROLE_SLUG_KEY = "adminRoleSlug";

/** Phiên đăng nhập hợp lệ cho cổng quản trị (chỉ admin). */
export function isAdminSession() {
  const token = localStorage.getItem(ADMIN_TOKEN_KEY);
  const roleSlug = localStorage.getItem(ADMIN_ROLE_SLUG_KEY);
  return Boolean(token && roleSlug === "admin");
}

export function clearAdminSession() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem("adminName");
  localStorage.removeItem("adminRole");
  localStorage.removeItem(ADMIN_ROLE_SLUG_KEY);
}

/**
 * Bọc các route cần đăng nhập admin. Không có phiên hợp lệ → chuyển /login.
 */
export default function ProtectedRoute() {
  const location = useLocation();

  if (!isAdminSession()) {
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );
  }

  return <Outlet />;
}
