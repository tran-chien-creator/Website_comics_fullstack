import { Trash2, X } from "lucide-react";

/**
 * ConfirmDeleteModal
 * Props:
 *  - isOpen: boolean
 *  - onCancel: () => void
 *  - onConfirm: () => void
 *  - title?: string
 *  - description?: string
 */
export default function ConfirmDeleteModal({
  isOpen,
  onCancel,
  onConfirm,
  title = "Xác nhận xóa",
  description = "Bạn có chắc chắn muốn xóa mục này? Hành động này không thể hoàn tác.",
}) {
  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 animate-[modalPop_0.2s_ease]">
          {/* Icon */}
          <div className="flex items-center justify-center w-14 h-14 rounded-full bg-red-50 mx-auto mb-4">
            <Trash2 size={24} className="text-red-500" />
          </div>

          {/* Content */}
          <h3 className="text-base font-bold text-gray-800 text-center mb-2">
            {title}
          </h3>
          <p className="text-sm text-gray-500 text-center leading-relaxed mb-6">
            {description}
          </p>

          {/* Actions */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 flex items-center justify-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl text-sm font-medium transition"
            >
              <X size={15} />
              Hủy
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="flex-1 flex items-center justify-center gap-1.5 bg-red-500 hover:bg-red-600 text-white py-2.5 rounded-xl text-sm font-medium transition active:scale-95"
            >
              <Trash2 size={15} />
              Xóa
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
