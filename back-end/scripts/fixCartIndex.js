import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import Cart from "../src/models/client-comic/cart.model.js";

async function main() {
  const uri =
    process.env.MONGO_URI || "mongodb://localhost:27017/website_comics";
  console.log("Connecting to", uri);
  await mongoose.connect(uri, { autoIndex: false });

  try {
    const indexes = await Cart.collection.indexes();
    console.log(
      "Current indexes:",
      indexes.map((i) => i.name),
    );

    // If a non-partial user_1 index exists, drop it.
    const hasUserIndex = indexes.some((i) => i.name === "user_1");
    if (hasUserIndex) {
      console.log("Dropping index user_1");
      try {
        await Cart.collection.dropIndex("user_1");
        console.log("Dropped user_1 index");
      } catch (err) {
        console.warn("Could not drop user_1 index:", err.message || err);
      }
    } else {
      console.log("No user_1 index to drop");
    }

    // Sync indexes defined in Mongoose schema (will recreate partial unique index)
    console.log("Syncing Mongoose indexes for Carts model...");
    await Cart.syncIndexes();
    console.log("Indexes after sync:");
    const after = await Cart.collection.indexes();
    console.log(
      after.map((i) => ({
        name: i.name,
        key: i.key,
        partialFilter: i.partialFilterExpression,
      })),
    );
  } catch (error) {
    console.error("Error while fixing cart indexes:", error);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
