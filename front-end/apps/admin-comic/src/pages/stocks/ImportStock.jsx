import { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import AdminBreadcrumb from "../../components/AdminBreadcrumb";
import ComicsAPI from "../../api/content-comics-api/ComicsAPI";
import ImportsAPI from "../../api/content-comics-api/ImportsAPI";

function ImportStock() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  const [supplier, setSupplier] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");

  // ================= FETCH PRODUCT =================
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const res = await ComicsAPI.getStockById(id);
        const data = res.data;

        setProduct(data);
        setSupplier(
          typeof data?.supplier === "object"
            ? data?.supplier?.name
            : data?.supplier || "",
        );

        setPrice(data?.price || "");
      } catch {
        toast.error("Không tìm thấy sản phẩm");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  // ================= SUBMIT =================
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!product) return;

    const payload = {
      comicId: product._id || product.id,
      quantity: Number(quantity),
      importPrice: Number(price),
      supplier,
      note,
      importType: "existing",
      importDate: date,
    };

    try {
      await ImportsAPI.create(payload);

      toast.success(
        `Tạo đơn nhập ${quantity} cuốn "${product.name}" thành công!`,
      );

      navigate("/stocks/list_imports");
    } catch (error) {
      toast.error(error.response?.data?.message || "Tạo đơn nhập thất bại");
    }
  };

  if (loading) {
    return <p className="text-center py-10">Đang tải dữ liệu...</p>;
  }

  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "Danh sách tồn kho", to: "/stocks/list" },
          { label: "Nhập thêm hàng" },
        ]}
      />

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-8 bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-lg font-semibold mb-6">Tạo phiếu nhập hàng</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Tên sản phẩm */}
            <div>
              <label className="block text-sm font-medium mb-1">Sản phẩm</label>
              <input
                type="text"
                value={product?.name || ""}
                readOnly
                className="w-full border rounded-lg px-4 py-2 bg-slate-50"
              />
            </div>

            {/* Tồn kho */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Tồn kho hiện tại
              </label>
              <div className="flex items-center gap-3 bg-slate-50 border rounded-lg px-4 py-2 text-sm">
                <span className="font-semibold">
                  {product?.stock || 0} cuốn
                </span>
                <span>→</span>
                <span className="font-semibold text-blue-600">
                  {(product?.stock || 0) + Number(quantity || 0)} cuốn
                </span>
              </div>
            </div>

            {/* Supplier */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Nhà cung cấp
              </label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Quantity */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Số lượng nhập
              </label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Price */}
            <div>
              <label className="block text-sm font-medium mb-1">Giá nhập</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Date */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Ngày nhập
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>

            {/* Note */}
            <div>
              <label className="block text-sm font-medium mb-1">Ghi chú</label>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full border rounded-lg px-4 py-2"
              />
            </div>
          </form>
        </div>

        {/* ACTION */}
        <div className="col-span-4">
          <div className="bg-white rounded-xl shadow-sm p-5">
            <h3 className="font-semibold mb-4">Xuất bản</h3>
            <div className="flex gap-3">
              <button
                onClick={handleSubmit}
                className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg"
              >
                Xác nhận nhập
              </button>

              <Link
                to="/stocks/list"
                className="flex-1 bg-slate-100 py-2.5 rounded-lg text-center"
              >
                Quay lại
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default ImportStock;
