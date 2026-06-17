import Order from "../../models/admin-comic/order.model.js";

const displayOrderCode = (doc) => {
  if (doc.orderCode?.trim()) return doc.orderCode.trim();
  return `DH${doc._id.toString().slice(-6).toUpperCase()}`;
};

const formatLineItems = (items) => {
  if (!items?.length) {
    return ["Đang cập nhật danh sách sản phẩm"];
  }
  return items.map((i) => {
    const q = i.quantity > 1 ? ` ×${i.quantity}` : "";
    return `${i.title}${q}`;
  });
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const payload = orders.map((o) => ({
      id: displayOrderCode(o),
      _id: String(o._id),
      date: o.createdAt,
      total: o.total,
      status: o.status,
      items: formatLineItems(o.items),
    }));

    return res.status(200).json({ orders: payload });
  } catch (error) {
    console.error("getMyOrders:", error.message);
    return res.status(500).json({ message: error.message });
  }
};
