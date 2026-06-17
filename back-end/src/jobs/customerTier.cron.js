import cron from "node-cron";
import { syncAllUsersTiers } from "../services/customerTier.service.js";

/**
 * Mỗi ngày 00:00 — cập nhật tier / tổng tiêu 6 tháng cho toàn bộ user.
 */
export const startCustomerTierCron = () => {
  cron.schedule("0 0 * * *", async () => {
    console.log("[customer-tier] Đang chạy cập nhật hạng khách...");
    try {
      await syncAllUsersTiers();
      console.log("[customer-tier] Hoàn tất.");
    } catch (err) {
      console.error("[customer-tier] Lỗi:", err);
    }
  });
};
