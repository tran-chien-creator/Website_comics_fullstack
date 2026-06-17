import { X, Tag, Copy, Check } from "lucide-react";
import { useState } from "react";

/* ───────── Helpers ───────── */
const TYPE_STYLE = {
  percentage: "bg-blue-50 text-blue-600 border-blue-200",
  fixed: "bg-purple-50 text-purple-600 border-purple-200",
};

const formatVnd = (v) => `${Number(v).toLocaleString("vi-VN")}đ`;

/* ───────── Component ───────── */

export default function CouponPopup({
  isOpen,
  onClose,
  onApply,
  coupons = [],
}) {
  const [copied, setCopied] = useState("");

  if (!isOpen) return null;

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(code);
    setTimeout(() => setCopied(""), 2000);
  };

  const handleApply = (code) => {
    onApply(code);
    onClose();
  };

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[80vh] flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Tag size={18} className="text-blue-500" />
              <h3 className="text-base font-bold text-gray-800">Mã giảm giá</h3>
              <span className="text-xs bg-blue-100 text-blue-600 px-2 py-0.5 rounded-full font-medium">
                {coupons.length} mã
              </span>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition"
            >
              <X size={20} />
            </button>
          </div>

          {/* List */}
          <div className="overflow-y-auto flex-1 px-4 py-3 space-y-3">
            {coupons.map((c) => (
              <div
                key={c._id}
                className={`rounded-xl border p-4 flex gap-4 items-start ${TYPE_STYLE[c.discountType]}`}
              >
                {/* Discount badge */}
                <div className="shrink-0 flex flex-col items-center justify-center w-16 h-16 rounded-xl bg-white border-2 border-dashed border-current">
                  <span className="text-xs font-bold leading-tight text-center">
                    {c.discountType === "percentage"
                      ? `${c.discountValue}%`
                      : formatVnd(c.discountValue)}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm font-bold">{c.name}</span>
                  </div>
                  <p className="text-xs opacity-80 mb-1">{c.description}</p>
                  {c.minOrderValue > 0 && (
                    <p className="text-xs opacity-70">
                      Đơn tối thiểu:{" "}
                      <span className="font-semibold">
                        {formatVnd(c.minOrderValue)}
                      </span>
                    </p>
                  )}
                  <p className="text-xs opacity-60 mt-0.5">
                    HSD: {new Date(c.endAt).toLocaleDateString("vi-VN")}
                  </p>

                  {/* Code + actions */}
                  <div className="flex items-center gap-2 mt-2.5">
                    <span className="font-mono text-xs font-bold bg-white/70 px-2 py-1 rounded-lg border border-current/20 tracking-widest">
                      {c.code}
                    </span>
                    <button
                      onClick={() => handleCopy(c.code)}
                      className="flex items-center gap-1 text-xs font-medium bg-white/70 hover:bg-white px-2 py-1 rounded-lg border border-current/20 transition"
                    >
                      {copied === c.code ? (
                        <Check size={12} />
                      ) : (
                        <Copy size={12} />
                      )}
                      {copied === c.code ? "Đã sao" : "Copy"}
                    </button>
                    <button
                      onClick={() => handleApply(c.code)}
                      className="ml-auto text-xs font-semibold bg-white hover:bg-gray-50 px-3 py-1.5 rounded-lg border border-current/30 transition"
                    >
                      Áp dụng
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Footer */}
          <div className="px-6 py-3 border-t border-gray-100">
            <p className="text-xs text-gray-400 text-center">
              Chọn mã phù hợp hoặc nhập trực tiếp ở ô bên dưới
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
