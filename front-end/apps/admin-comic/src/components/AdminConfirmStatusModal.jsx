function AdminConfirmStatusModal({
  pendingChange,
  config,
  currentStatus,
  getAvailableStatusOptions,
  onConfirm,
  onCancel,
  reversible = false,
}) {
  if (!pendingChange) return null;

  const { newStatus } = pendingChange;
  const availableOptions = getAvailableStatusOptions
    ? getAvailableStatusOptions(currentStatus)
    : {};
  const label =
    availableOptions[newStatus]?.label ||
    config[newStatus]?.label ||
    "Không rõ";
  const style =
    availableOptions[newStatus]?.style || config[newStatus]?.style || "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-[modalFade_0.2s_ease]">
      <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-sm mx-4 animate-[modalPop_0.25s_ease]">
        <h3 className="text-base font-semibold text-slate-800 mb-2">
          Xác nhận thay đổi trạng thái
        </h3>

        <p className="text-sm text-slate-500 mb-6">
          Bạn có chắc muốn chuyển sang{" "}
          <span
            className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${style}`}
          >
            {label}
          </span>
          ? {!reversible && <span>Hành động này không thể hoàn tác.</span>}
        </p>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 py-2 rounded-lg text-sm font-medium border"
          >
            Hủy bỏ
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg text-sm font-medium"
          >
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminConfirmStatusModal;
