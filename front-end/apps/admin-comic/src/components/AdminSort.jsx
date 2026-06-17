import { useRef, useEffect } from "react";

function AdminSort({
  show,
  setShow,
  setSortType,
  sortOptions = [],
  filterOptions = [],
  onFilter,
}) {
  const sortRef = useRef(null);

  useEffect(() => {
    // Chỉ đăng ký sự kiện khi menu đang mở (show === true)
    if (!show) return;

    const handleClickOutside = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setShow(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [show, setShow]); // Thêm show vào dependency để tối ưu hiệu năng

  return (
    <div ref={sortRef} className="relative">
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="flex items-center justify-center w-10 h-10 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
      >
        <svg
          className={`w-5 h-5 text-gray-600 transition-transform duration-200 ${show ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 4h18M6 12h12M10 20h4"
          />
        </svg>
      </button>

      {show && (
        <div className="absolute left-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50 animate-in fade-in zoom-in duration-150">
          {sortOptions.length > 0 && (
            <div className="py-1">
              <p className="px-4 py-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                Sắp xếp
              </p>
              {sortOptions.map((item) => (
                <button
                  key={item.value}
                  onClick={() => {
                    setSortType(item.value);
                    setShow(false);
                  }}
                  className="block w-full text-left px-4 py-2 hover:bg-indigo-50 text-sm text-gray-700"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {filterOptions.length > 0 && (
            <div className="py-1 border-t border-gray-100">
              <p className="px-4 py-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                Lọc trạng thái
              </p>
              {filterOptions.map((item) => (
                <button
                  key={item.value}
                  onClick={() => {
                    onFilter(item.value);
                    setShow(false);
                  }}
                  className="block w-full text-left px-4 py-2 hover:bg-indigo-50 text-sm text-gray-700"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminSort;
