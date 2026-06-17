function AdminConfirmCancelModal({ onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50 animate-[modalFade_0.2s_ease]">
      <div className="bg-white rounded-lg shadow-lg w-[380px] p-6 animate-[modalPop_0.25s_ease]">
        <h3 className="text-lg font-semibold mb-2">Xác nhận hủy đơn</h3>

        <p className="text-sm text-gray-600 mb-6">
          Bạn có chắc muốn hủy đơn hàng này không?
        </p>

        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="flex-1 bg-slate-100 hover:bg-slate-200 text-gray-700 py-2 rounded-lg text-sm font-medium border"
          >
            Quay lại
          </button>

          <button
            onClick={onConfirm}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 rounded-lg text-sm font-medium"
          >
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
}

export default AdminConfirmCancelModal;
