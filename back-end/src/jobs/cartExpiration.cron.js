import Cart from "../models/client-comic/cart.model.js";
import Comic from "../models/admin-comic/comic.model.js";

export const startCartExpirationCron = () => {
  setInterval(async () => {
    try {
      const now = new Date();

      // Lấy tất cả cart có item hết hạn
      const carts = await Cart.find({
        "items.reservedUntil": { $lt: now },
      });

      for (const cart of carts) {
        let updated = false;

        const newItems = [];

        for (const item of cart.items) {
          if (item.reservedUntil && item.reservedUntil < now) {
            await Comic.updateOne(
              { _id: item.comicId },
              { $inc: { holding: -item.quantity } },
            );

            updated = true;
          } else {
            newItems.push(item);
          }
        }

        if (updated) {
          cart.items = newItems;
          await cart.save();
        }
      }

      console.log("Cart expiration cron chạy...");
    } catch (error) {
      console.error("Cart expiration cron error:", error);
    }
  }, 60 * 1000);
};
