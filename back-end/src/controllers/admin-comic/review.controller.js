import mongoose from "mongoose";
import Review from "../../models/client-comic/review.model.js";
import Comic from "../../models/admin-comic/comic.model.js";

const computeComicRatingStats = async (comicId) => {
  const normalizedComicId =
    comicId && typeof comicId === "object" ? comicId._id || comicId : comicId;

  if (!mongoose.isValidObjectId(normalizedComicId)) {
    return { avgRating: 0, count: 0 };
  }

  const stats = await Review.aggregate([
    {
      $match: {
        comic: new mongoose.Types.ObjectId(normalizedComicId),
        status: "approved",
      },
    },
    {
      $group: {
        _id: "$comic",
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  return stats[0] || { avgRating: 0, count: 0 };
};

export const getAdminReviews = async (req, res) => {
  try {
    const { status = "all" } = req.query;
    const filter = {};

    if (status !== "all") {
      filter.status = status;
    }

    const reviews = await Review.find(filter)
      .populate("user", "name email avatar")
      .populate("comic", "name slug")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (err) {
    console.error("GET ADMIN REVIEWS ERROR:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

export const getAdminReviewById = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id)
      .populate("user", "name email avatar")
      .populate("comic", "name slug");

    if (!review) {
      return res.status(404).json({ message: "Bình luận không tồn tại" });
    }

    res.json(review);
  } catch (err) {
    console.error("GET ADMIN REVIEW BY ID ERROR:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

export const updateReviewStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ["pending", "approved", "hidden"];

    if (!allowed.includes(status)) {
      return res.status(400).json({ message: "Trạng thái không hợp lệ" });
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: "Bình luận không tồn tại" });
    }

    review.status = status;
    await review.save();

    const comicId = review.comic?._id || review.comic;
    const stats = await computeComicRatingStats(comicId);

    if (mongoose.isValidObjectId(comicId)) {
      await Comic.findByIdAndUpdate(comicId, {
        rating: stats.avgRating,
        reviewCount: stats.count,
      }).catch((err) => console.error("Comic update error:", err));
    }

    const updated = await Review.findById(req.params.id)
      .populate("user", "name email avatar")
      .populate("comic", "name slug");

    res.json(updated);
  } catch (err) {
    console.error("UPDATE REVIEW STATUS ERROR:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: "Bình luận không tồn tại" });
    }

    const comicId = review.comic?._id || review.comic;
    await Review.findByIdAndDelete(req.params.id);

    const stats = await computeComicRatingStats(comicId);
    if (mongoose.isValidObjectId(comicId)) {
      await Comic.findByIdAndUpdate(comicId, {
        rating: stats.avgRating,
        reviewCount: stats.count,
      }).catch((err) => console.error("Comic update error:", err));
    }

    res.json({ message: "Đã xóa bình luận" });
  } catch (err) {
    console.error("DELETE REVIEW ERROR:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};
