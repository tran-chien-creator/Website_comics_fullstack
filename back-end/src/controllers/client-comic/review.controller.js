import Review from "../../models/client-comic/review.model.js";
import Comic from "../../models/admin-comic/comic.model.js";
import mongoose from "mongoose";

const computeComicRatingStats = async (comicId) => {
  const stats = await Review.aggregate([
    {
      $match: {
        comic: new mongoose.Types.ObjectId(comicId),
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

// Lấy danh sách review
export const getReviews = async (req, res) => {
  try {
    const { status = "approved" } = req.query;
    const filter = { comic: req.params.comicId };

    if (status !== "all") {
      filter.status = status;
    }

    const reviews = await Review.find(filter)
      .populate("user", "name avatar")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (err) {
    console.error("GET REVIEWS ERROR:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

// Tạo review
export const createReview = async (req, res) => {
  try {
    const { rating, text } = req.body;
    const comicId = req.params.comicId;

    // Check đã review chưa
    const existing = await Review.findOne({
      comic: comicId,
      user: req.user._id,
    });

    if (existing) {
      return res
        .status(400)
        .json({ message: "Bạn đã đánh giá truyện này rồi" });
    }

    const review = await Review.create({
      comic: comicId,
      user: req.user._id,
      rating,
      text,
      status: "pending",
    });

    // Populate user
    const populated = await review.populate("user", "name avatar");

    res.status(201).json(populated);
  } catch (err) {
    console.error("CREATE REVIEW ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

export const refreshComicRating = async (comicId) => {
  const stats = await computeComicRatingStats(comicId);
  await Comic.findByIdAndUpdate(comicId, {
    rating: stats.avgRating,
    reviewCount: stats.count,
  });
};

/* ───────── User Reviews (CRUD của chính user) ───────── */

// Lấy danh sách reviews của user hiện tại
export const getMyReviews = async (req, res) => {
  try {
    const userId = req.user._id;
    const reviews = await Review.find({ user: userId })
      .populate("comic", "name slug")
      .populate("user", "name avatar")
      .sort({ createdAt: -1 });

    // Lọc ra reviews có comic hợp lệ (tránh comic bị xóa)
    const validReviews = reviews.filter((r) => r.comic !== null);

    res.json(validReviews);
  } catch (err) {
    console.error("GET MY REVIEWS ERROR:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

// Lấy chi tiết 1 review (check quyền user)
export const getMyReviewById = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id)
      .populate("comic", "name slug")
      .populate("user", "name avatar");

    if (!review) {
      return res.status(404).json({ message: "Bình luận không tồn tại" });
    }

    if (!review.comic) {
      return res.status(410).json({ message: "Truyện này đã bị xóa" });
    }

    // Check quyền: review phải là của user hiện tại
    if (review.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Không có quyền truy cập" });
    }

    res.json(review);
  } catch (err) {
    console.error("GET MY REVIEW BY ID ERROR:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};

// Update review của user
export const updateMyReview = async (req, res) => {
  try {
    const { rating, text } = req.body;

    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({
        message: "Bình luận không tồn tại",
      });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Không có quyền chỉnh sửa",
      });
    }

    if (review.status === "hidden") {
      return res.status(400).json({
        message: "Không thể sửa bình luận đã bị ẩn",
      });
    }

    review.rating = rating || review.rating;
    review.text = text || review.text;
    review.status = "pending";

    await review.save();

    await refreshComicRating(review.comic);

    await review.populate([
      {
        path: "comic",
        select: "title slug",
      },
      {
        path: "user",
        select: "name avatar",
      },
    ]);

    res.json(review);
  } catch (err) {
    console.error("UPDATE MY REVIEW ERROR:", err);

    res.status(500).json({
      message: "Lỗi server",
    });
  }
};

// Delete review của user
export const deleteMyReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ message: "Bình luận không tồn tại" });
    }

    // Check quyền
    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Không có quyền xóa" });
    }

    const comicId = review.comic;
    await Review.findByIdAndDelete(req.params.id);

    // Refresh comic rating
    await refreshComicRating(comicId);

    res.json({ message: "Đã xóa bình luận" });
  } catch (err) {
    console.error("DELETE MY REVIEW ERROR:", err);
    res.status(500).json({ message: "Lỗi server" });
  }
};
