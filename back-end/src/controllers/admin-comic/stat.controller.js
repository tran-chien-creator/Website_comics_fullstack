import Comic from "../../models/admin-comic/comic.model.js";
import Order from "../../models/admin-comic/order.model.js";
import User from "../../models/client-comic/user.model.js";

export const getStockStats = async (req, res) => {
  try {
    const comics = await Comic.find();

    // map data giống FE
    const stocks = comics.map((c) => ({
      name: c.name,
      stock: c.stock,
      price: c.price,
    }));

    // ===== Tổng =====
    const totalProduct = stocks.length;
    const totalStock = stocks.reduce((s, i) => s + i.stock, 0);
    const totalValue = stocks.reduce((s, i) => s + i.stock * i.price, 0);

    // ===== Overview =====
    const dangBan = comics.filter((c) => c.status === "selling").length;
    const tamAn = comics.filter((c) => c.status === "hidden").length;
    const hetHang = comics.filter((c) => c.status === "out_of_stock").length;

    const overview = [
      { name: "Đang bán", value: dangBan },
      { name: "Tạm ẩn", value: tamAn },
      { name: "Hết hàng", value: hetHang },
    ];

    // ===== Top tồn kho =====
    const topStock = [...stocks].sort((a, b) => b.stock - a.stock).slice(0, 10);

    // ===== Sắp hết =====
    const lowStock = stocks.filter((i) => i.stock <= 10);

    // ===== Giá trị =====
    const valueStock = stocks
      .map((i) => ({
        name: i.name,
        value: i.stock * i.price,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);

    res.json({
      totalProduct,
      totalStock,
      totalValue,
      overview,
      topStock,
      lowStock,
      valueStock,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

export const getDashboardStats = async (req, res) => {
  try {
    const totalProduct = await Comic.countDocuments();
    const totalOrders = await Order.countDocuments();
    const totalUsers = await User.countDocuments();

    const revenueResult = await Order.aggregate([
      { $match: { status: "completed" } },
      { $group: { _id: null, totalRevenue: { $sum: "$total" } } },
    ]);

    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    // Tính ngày hôm nay
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Today stats
    const todayProducts = await Comic.countDocuments({
      createdAt: { $gte: today, $lt: tomorrow },
    });

    const todayOrders = await Order.countDocuments({
      createdAt: { $gte: today, $lt: tomorrow },
    });

    const todayUsers = await User.countDocuments({
      createdAt: { $gte: today, $lt: tomorrow },
    });

    const todayRevenueResult = await Order.aggregate([
      {
        $match: {
          status: "completed",
          createdAt: { $gte: today, $lt: tomorrow },
        },
      },
      { $group: { _id: null, todayRevenue: { $sum: "$total" } } },
    ]);

    const todayRevenue = todayRevenueResult[0]?.todayRevenue || 0;

    const startDate = new Date();
    startDate.setHours(0, 0, 0, 0);
    startDate.setDate(startDate.getDate() - 6);

    const weeklyRevenueResults = await Order.aggregate([
      {
        $match: {
          status: "completed",
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
              timezone: "Asia/Ho_Chi_Minh",
            },
          },
          revenue: { $sum: "$total" },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const revenueByDate = weeklyRevenueResults.reduce((acc, item) => {
      acc[item._id] = item.revenue;
      return acc;
    }, {});

    const dailyLabels = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
    const weeklyRevenue = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + index);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
        2,
        "0",
      )}-${String(date.getDate()).padStart(2, "0")}`;
      const day = date.getDay();
      const label = day === 0 ? "CN" : `T${day + 1}`;

      return {
        label,
        revenue: revenueByDate[key] || 0,
      };
    });

    const topComicsAgg = await Order.aggregate([
      { $unwind: "$items" },
      {
        $group: {
          _id: { comicId: "$items.comicId", title: "$items.title" },
          sales: { $sum: "$items.quantity" },
        },
      },
      {
        $lookup: {
          from: "comics",
          localField: "_id.comicId",
          foreignField: "_id",
          as: "comic",
        },
      },
      { $unwind: { path: "$comic", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: "$_id.title",
          sales: 1,
          views: { $ifNull: ["$comic.views", 0] },
        },
      },
      { $sort: { sales: -1 } },
      { $limit: 4 },
    ]);

    const topComics = topComicsAgg.map((item) => ({
      id: item._id?.comicId?.toString() || item.name,
      name: item.name,
      views: item.views || 0,
      sales: item.sales,
    }));

    const orders = await Order.find().sort({ createdAt: -1 }).limit(5).lean();

    const recentTransactions = orders.map((order) => ({
      id: order.orderCode || order._id.toString(),
      customer: order.shippingAddress?.name || "Khách lạ",
      amount: order.total || 0,
      status: order.status,
      date: order.createdAt ? order.createdAt.toLocaleDateString("vi-VN") : "",
      items:
        order.items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || 0,
    }));

    res.json({
      totalProduct,
      totalOrders,
      totalUsers,
      totalRevenue,
      todayProducts,
      todayOrders,
      todayUsers,
      todayRevenue,
      weeklyRevenue,
      topComics,
      recentTransactions,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server" });
  }
};
