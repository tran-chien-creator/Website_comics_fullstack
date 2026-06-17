import Favorite from "../../models/client-comic/favorite.model.js";
import Comic from "../../models/admin-comic/comic.model.js";
import { invalidateUserRecommendCache } from "../../modules/recommend/recommend.service.js";

// Toggle favorite
export const toggleFavorite = async (req, res) => {
  try {
    const userId = req.user._id;
    const { comicId } = req.body;

    const existing = await Favorite.findOne({ userId, comicId });

    if (existing) {
      await existing.deleteOne();
      invalidateUserRecommendCache(userId);
      return res.json({ message: "Đã bỏ thích" });
    }

    await Favorite.create({ userId, comicId });
    invalidateUserRecommendCache(userId);
    return res.json({ message: "Đã thêm vào yêu thích" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

// Lấy danh sách favorite
export const getFavorites = async (req, res) => {
  try {
    const userId = req.user._id;

    const favorites = await Favorite.find({ userId }).select("comicId");

    return res.json(favorites);
  } catch (err) {
    res.status(500).json({ message: "Lỗi server" });
  }
};

//Merge local → DB
export const mergeFavorites = async (req, res) => {
  try {
    const userId = req.user._id;
    const { comicIds } = req.body;

    if (!comicIds || comicIds.length === 0) {
      return res.json({ message: "Không có dữ liệu" });
    }

    const bulkOps = comicIds.map((comicId) => ({
      updateOne: {
        filter: { userId, comicId },
        update: { $setOnInsert: { userId, comicId } },
        upsert: true,
      },
    }));

    await Favorite.bulkWrite(bulkOps);
    invalidateUserRecommendCache(userId);

    return res.json({ message: "Merge thành công" });
  } catch (err) {
    res.status(500).json({ message: "Lỗi server" });
  }
};

// Lấy danh sách truyện yêu thích
export const getComicsByIds = async (req, res) => {
  try {
    const { ids } = req.body;

    if (!ids || ids.length === 0) {
      return res.json([]);
    }

    const comics = await Comic.find({
      _id: { $in: ids },
    });

    return res.json(comics);
  } catch (err) {
    console.error("Lỗi getComicsByIds:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};
