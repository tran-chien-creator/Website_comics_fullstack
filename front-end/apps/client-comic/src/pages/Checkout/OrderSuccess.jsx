import { Link, useLocation } from "react-router-dom";
import { CheckCircle, Home, Receipt } from "lucide-react";

export default function OrderSuccessPage() {
  const location = useLocation();

  // nếu bạn truyền orderId qua query sau này
  const params = new URLSearchParams(location.search);
  const orderId = params.get("id");

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 max-w-lg w-full p-8 text-center animate-fade-in">
        {/* Icon */}
        <div className="flex justify-center mb-4">
          <CheckCircle className="text-green-500 animate-bounce-in" size={64} />
        </div>

        {/* Title */}
        <h1 className="text-xl font-bold text-gray-800 mb-2 animate-slide-up">
          Đặt hàng thành công
        </h1>

        <p className="text-sm text-gray-500 mb-4 animate-slide-up-delay">
          Cảm ơn bạn đã mua hàng. Đơn hàng của bạn đang được xử lý.
        </p>

        {/* Order ID */}
        {orderId && (
          <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 mb-5 animate-slide-up-delay-2">
            <p className="text-xs text-gray-400">Mã đơn hàng</p>
            <p className="text-sm font-semibold text-gray-800">#{orderId}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 mt-4 animate-slide-up-delay-3">
          <Link
            to="/"
            className="flex-1 flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl text-sm font-semibold transition"
          >
            <Home size={16} /> Trang chủ
          </Link>
        </div>

        {/* Note */}
        <p className="text-xs text-gray-400 mt-5 animate-slide-up-delay-4">
          Bạn có thể theo dõi trạng thái đơn hàng trong mục "Đơn hàng của tôi".
        </p>
      </div>
    </div>
  );
}
