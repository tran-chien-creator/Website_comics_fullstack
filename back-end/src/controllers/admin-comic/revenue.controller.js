import Order from "../../models/admin-comic/order.model.js";
import ExcelJS from "exceljs";

// Tính toàn bộ doanh thu từ orders
const calculateStats = (orders) => {
  const revenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const numOrders = orders.length;
  const booksSold = orders.reduce((sum, o) => sum + (o.items?.length || 0), 0);
  const avgOrder = numOrders ? Math.round(revenue / numOrders) : 0;

  return { revenue, numOrders, booksSold, avgOrder };
};

// API get revenue stats + chart data
export const getRevenueStats = async (req, res) => {
  try {
    const { from, to, range } = req.query;

    let matchStage = { status: "completed" };
    let groupId;
    let dateFormat;

    /* ───────────── FIX TIMEZONE (QUAN TRỌNG) ───────────── */
    if (from || to) {
      const dateMatch = {};

      if (from) {
        // Convert local date to UTC start (subtract 7 hours)
        const startLocal = new Date(from + "T00:00:00.000Z");
        startLocal.setHours(startLocal.getHours() - 7);
        dateMatch.$gte = startLocal;
      }

      if (to) {
        // Convert local date to UTC end (subtract 7 hours)
        const endLocal = new Date(to + "T23:59:59.999Z");
        endLocal.setHours(endLocal.getHours() - 7);
        dateMatch.$lte = endLocal;
      }

      matchStage.createdAt = dateMatch;

      groupId = {
        $dateToString: {
          format: "%Y-%m-%d",
          date: "$createdAt",
          timezone: "+07:00",
        },
      };

      dateFormat = "date";
    } else {
      if (range === "h1") {
        const year = new Date().getFullYear();
        // Convert local dates to UTC
        const startLocal = new Date(`${year}-01-01T00:00:00.000Z`);
        startLocal.setHours(startLocal.getHours() - 7);
        const endLocal = new Date(`${year}-06-30T23:59:59.999Z`);
        endLocal.setHours(endLocal.getHours() - 7);
        matchStage.createdAt = { $gte: startLocal, $lte: endLocal };
      } else if (range === "h2") {
        const year = new Date().getFullYear();
        const startLocal = new Date(`${year}-07-01T00:00:00.000Z`);
        startLocal.setHours(startLocal.getHours() - 7);
        const endLocal = new Date(`${year}-12-31T23:59:59.999Z`);
        endLocal.setHours(endLocal.getHours() - 7);
        matchStage.createdAt = { $gte: startLocal, $lte: endLocal };
      }

      groupId = {
        $dateToString: {
          format: "%Y-%m",
          date: "$createdAt",
          timezone: "+07:00",
        },
      };

      dateFormat = "month";
    }
    const pipeline = [
      { $match: matchStage },
      {
        $group: {
          _id: groupId,
          totalRevenue: { $sum: "$total" },
          totalOrders: { $sum: 1 },
          totalItems: { $sum: { $size: "$items" } },
        },
      },
      { $sort: { _id: 1 } },
    ];

    const chartResults = await Order.aggregate(pipeline);

    /* ───────────── BUILD CHART DATA ───────────── */
    let chartData = [];

    if (from || to) {
      const dataMap = new Map(chartResults.map((i) => [i._id, i]));

      const startDate = new Date(from + "T00:00:00+07:00");
      const endDate = new Date(to + "T23:59:59+07:00");

      const currentDate = new Date(startDate);

      while (currentDate <= endDate) {
        const year = currentDate.getFullYear();
        const month = String(currentDate.getMonth() + 1).padStart(2, "0");
        const day = String(currentDate.getDate()).padStart(2, "0");
        const dateStr = `${year}-${month}-${day}`;

        const d = dataMap.get(dateStr);

        chartData.push({
          date: dateStr,
          revenue: d?.totalRevenue || 0,
          orders: d?.totalOrders || 0,
          booksSold: d?.totalItems || 0,
          avgOrder: d?.totalOrders
            ? Math.round(d.totalRevenue / d.totalOrders)
            : 0,
        });

        currentDate.setDate(currentDate.getDate() + 1);
      }
    } else {
      chartData = chartResults.map((i) => ({
        [dateFormat]: i._id,
        date: i._id,
        revenue: i.totalRevenue,
        orders: i.totalOrders,
        booksSold: i.totalItems,
        avgOrder: i.totalOrders
          ? Math.round(i.totalRevenue / i.totalOrders)
          : 0,
      }));
    }

    /* ───────────── TOTAL STATS ───────────── */
    const total = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$total" },
          totalOrders: { $sum: 1 },
          totalItems: { $sum: { $size: "$items" } },
        },
      },
    ]);

    const stats = total[0] || {};

    const avgOrder = stats.totalOrders
      ? Math.round(stats.totalRevenue / stats.totalOrders)
      : 0;

    /* ───────────── CANCELLED ───────────── */
    const cancelledMatch = {
      status: "cancelled",
      ...(matchStage.createdAt && { createdAt: matchStage.createdAt }),
    };

    const cancelled = await Order.aggregate([
      { $match: cancelledMatch },
      { $group: { _id: null, count: { $sum: 1 } } },
    ]);

    res.json({
      revenue: stats.totalRevenue || 0,
      orders: stats.totalOrders || 0,
      booksSold: stats.totalItems || 0,
      avgOrder,
      returns: cancelled[0]?.count || 0,
      chartData,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi stats" });
  }
};

// API export Excel
export const exportRevenueExcel = async (req, res) => {
  try {
    const { from, to, range } = req.query;

    let matchStage = { status: "completed" };
    let groupId;

    /* ───────────── FIX TIMEZONE ───────────── */
    if (from || to) {
      const dateMatch = {};

      if (from) {
        // Convert local date to UTC start (subtract 7 hours)
        const startLocal = new Date(from + "T00:00:00.000Z");
        startLocal.setHours(startLocal.getHours() - 7);
        dateMatch.$gte = startLocal;
      }

      if (to) {
        // Convert local date to UTC end (subtract 7 hours)
        const endLocal = new Date(to + "T23:59:59.999Z");
        endLocal.setHours(endLocal.getHours() - 7);
        dateMatch.$lte = endLocal;
      }

      matchStage.createdAt = dateMatch;

      groupId = {
        $dateToString: {
          format: "%Y-%m-%d",
          date: "$createdAt",
          timezone: "+07:00",
        },
      };
    } else {
      const year = new Date().getFullYear();

      if (range === "h1") {
        // Convert local dates to UTC
        const startLocal = new Date(`${year}-01-01T00:00:00.000Z`);
        startLocal.setHours(startLocal.getHours() - 7);
        const endLocal = new Date(`${year}-06-30T23:59:59.999Z`);
        endLocal.setHours(endLocal.getHours() - 7);
        matchStage.createdAt = { $gte: startLocal, $lte: endLocal };
      } else if (range === "h2") {
        const startLocal = new Date(`${year}-07-01T00:00:00.000Z`);
        startLocal.setHours(startLocal.getHours() - 7);
        const endLocal = new Date(`${year}-12-31T23:59:59.999Z`);
        endLocal.setHours(endLocal.getHours() - 7);
        matchStage.createdAt = { $gte: startLocal, $lte: endLocal };
      }

      groupId = {
        $dateToString: {
          format: "%Y-%m",
          date: "$createdAt",
          timezone: "+07:00",
        },
      };
    }

    const results = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: groupId,
          totalRevenue: { $sum: "$total" },
          totalOrders: { $sum: 1 },
          totalItems: { $sum: { $size: "$items" } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Revenue");

    sheet.columns = [
      { header: "STT", key: "stt", width: 8 },
      { header: "Thời gian", key: "time", width: 15 },
      { header: "Đơn", key: "orders", width: 12 },
      { header: "Sách", key: "books", width: 12 },
      { header: "Doanh thu", key: "revenue", width: 18 },
      { header: "Avg", key: "avg", width: 18 },
    ];

    results.forEach((r, i) => {
      sheet.addRow({
        stt: i + 1,
        time: r._id,
        orders: r.totalOrders,
        books: r.totalItems,
        revenue: r.totalRevenue,
        avg: r.totalOrders ? Math.round(r.totalRevenue / r.totalOrders) : 0,
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", "attachment; filename=report.xlsx");
    res.send(buffer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Export lỗi" });
  }
};
