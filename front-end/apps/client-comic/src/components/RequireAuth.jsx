import { Navigate, Outlet, useLocation } from "react-router-dom";

/**
 * Chỉ cho phép vào các route con khi còn accessToken (đồng bộ với ClientLayout / AuthPopup).
 * Không có token → về trang chủ (có thể mở popup đăng nhập sau nếu cần).
 */
export default function RequireAuth() {
  const location = useLocation();
  const token =
    typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;

  if (!token) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }

  return <Outlet />;
}
