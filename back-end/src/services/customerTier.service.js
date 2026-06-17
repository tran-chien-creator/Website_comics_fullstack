import mongoose from "mongoose";
import Order from "../models/admin-comic/order.model.js";
import User from "../models/client-comic/user.model.js";

/**
 * Tổng tiền đơn hàng (Orders.total) của user trong 6 tháng gần nhất, chỉ tính đơn hàng đã hoàn thành.
 */
export const calculateSpent6Months = async (userId) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const result = await Order.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(String(userId)),
        status: "completed",
        createdAt: { $gte: sixMonthsAgo },
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: "$total" },
      },
    },
  ]);

  return result[0]?.total || 0;
};

export const getTier = (spent) => {
  if (spent < 3_000_000) return "bronze";
  if (spent < 10_000_000) return "silver";
  if (spent < 30_000_000) return "gold";
  return "diamond";
};

/**
 * Đồng bộ totalSpent6Months + tier cho một user (sau khi có đơn hoặc theo lịch).
 */
export const syncUserTierById = async (userId) => {
  const spent = await calculateSpent6Months(userId);
  const tier = getTier(spent);

  await User.findByIdAndUpdate(userId, {
    totalSpent6Months: spent,
    tier,
  });

  return { spent, tier };
};

export const syncAllUsersTiers = async () => {
  const users = await User.find().select("_id").lean();

  for (const user of users) {
    await syncUserTierById(user._id);
  }
};
