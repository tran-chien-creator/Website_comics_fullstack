import { Link } from "react-router-dom";

function AdminBreadcrumb({ title, items }) {
  // Chuẩn hóa: nếu chỉ truyền title thì chuyển thành items 1 phần tử
  const crumbs = items ?? (title ? [{ label: title }] : []);

  return (
    <div className="mb-6 rounded-xl bg-white px-6 py-4 shadow-sm border border-slate-200">
      <div className="flex items-center flex-wrap gap-y-1 text-sm text-slate-600">
        {/* Trang chủ luôn là cấp đầu tiên */}
        <Link to="/" className="hover:text-indigo-600 transition">
          Trang chủ
        </Link>

        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <span key={index} className="flex items-center">
              <span className="mx-2 text-slate-400">/</span>

              {isLast || !crumb.to ? (
                // Cấp cuối hoặc không có link → hiện dạng text
                <span
                  className={
                    isLast
                      ? "font-medium text-slate-800"
                      : "hover:text-indigo-600"
                  }
                >
                  {crumb.label}
                </span>
              ) : (
                // Cấp giữa có link → có thể click
                <Link
                  to={crumb.to}
                  className="hover:text-indigo-600 transition"
                >
                  {crumb.label}
                </Link>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default AdminBreadcrumb;
