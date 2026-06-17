import Coupon from "../../models/admin-comic/coupon.model.js";

// Lấy tất cả coupons cho admin
export const getAllCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json(coupons);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Lấy coupon theo ID
export const getCouponById = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found" });
    }
    res.json(coupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Tạo coupon mới
export const createCoupon = async (req, res) => {
  try {
    const {
      code,
      name,
      discountType,
      discountValue,
      minOrderValue,
      maxDiscount,
      usageLimit,
      startAt,
      endAt,
      targetAudience,
      description,
    } = req.body;

    // Validate required fields
    const discountValueNumber = Number(discountValue);
    if (
      !code ||
      !name ||
      !discountType ||
      Number.isNaN(discountValueNumber) ||
      discountValueNumber <= 0 ||
      !startAt ||
      !endAt
    ) {
      return res
        .status(400)
        .json({ message: "Missing or invalid required fields" });
    }

    // Check if code already exists
    const existing = await Coupon.findOne({ code: code.toUpperCase() });
    if (existing) {
      return res.status(400).json({ message: "Coupon code already exists" });
    }

    // Validate dates
    const start = new Date(startAt);
    const end = new Date(endAt);
    if (start >= end) {
      return res
        .status(400)
        .json({ message: "End date must be after start date" });
    }

    // Validate discount value
    if (
      discountType === "percentage" &&
      (discountValue <= 0 || discountValue > 100)
    ) {
      return res
        .status(400)
        .json({ message: "Percentage must be between 1 and 100" });
    }
    if (discountType === "fixed" && discountValue <= 0) {
      return res
        .status(400)
        .json({ message: "Fixed discount must be greater than 0" });
    }

    const newCoupon = new Coupon({
      code: code.toUpperCase(),
      name,
      discountType,
      discountValue: Number(discountValue),
      minOrderValue: Number(minOrderValue) || 0,
      maxDiscount:
        discountType === "percentage" ? Number(maxDiscount) || null : null,
      usageLimit: Number(usageLimit) || null,
      startAt: start,
      endAt: end,
      targetAudience: targetAudience || "all",
      description: description || "",
    });

    await newCoupon.save();
    res.status(201).json(newCoupon);
  } catch (error) {
    console.error("Create coupon error:", error);
    if (error.code === 11000) {
      return res.status(400).json({ message: "Coupon code already exists" });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: error.message });
  }
};

// Cập nhật coupon
export const updateCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found" });
    }

    const {
      code,
      name,
      discountType,
      discountValue,
      minOrderValue,
      maxDiscount,
      usageLimit,
      startAt,
      endAt,
      targetAudience,
      description,
    } = req.body;

    // Check code uniqueness if changed
    if (code && code.toUpperCase() !== coupon.code) {
      const existing = await Coupon.findOne({ code: code.toUpperCase() });
      if (existing) {
        return res.status(400).json({ message: "Coupon code already exists" });
      }
      coupon.code = code.toUpperCase();
    }

    // Update fields
    if (name) coupon.name = name;
    if (discountType) coupon.discountType = discountType;
    if (discountValue !== undefined)
      coupon.discountValue = Number(discountValue);
    if (minOrderValue !== undefined)
      coupon.minOrderValue = Number(minOrderValue);
    if (maxDiscount !== undefined)
      coupon.maxDiscount = Number(maxDiscount) || null;
    if (usageLimit !== undefined)
      coupon.usageLimit = Number(usageLimit) || null;
    if (startAt) coupon.startAt = new Date(startAt);
    if (endAt) coupon.endAt = new Date(endAt);
    if (targetAudience) coupon.targetAudience = targetAudience;
    if (description !== undefined) coupon.description = description;

    // Validate dates if updated
    if (coupon.startAt >= coupon.endAt) {
      return res
        .status(400)
        .json({ message: "End date must be after start date" });
    }

    await coupon.save();
    res.json(coupon);
  } catch (error) {
    console.error("Update coupon error:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Xóa coupon
export const deleteCoupon = async (req, res) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ message: "Coupon not found" });
    }

    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ message: "Coupon deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Lấy coupons active cho client
export const getActiveCoupons = async (req, res) => {
  try {
    const now = new Date();
    const coupons = await Coupon.find({
      status: "active",
      startAt: { $lte: now },
      endAt: { $gte: now },
    }).select(
      "code name discountType discountValue minOrderValue maxDiscount targetAudience description",
    );

    res.json(coupons);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Validate coupon cho client
export const validateCoupon = async (req, res) => {
  try {
    const { code, subtotal, userTier } = req.body;

    if (!code || !subtotal) {
      return res
        .status(400)
        .json({ message: "Code and subtotal are required" });
    }

    const coupon = await Coupon.findOne({
      code: code.toUpperCase(),
      status: "active",
    });

    if (!coupon) {
      return res
        .status(400)
        .json({ message: "Invalid or expired coupon code" });
    }

    const now = new Date();
    if (coupon.startAt > now || coupon.endAt < now) {
      return res.status(400).json({ message: "Coupon is not active" });
    }

    // Check usage limit
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ message: "Coupon usage limit exceeded" });
    }

    // Check min order value
    if (subtotal < coupon.minOrderValue) {
      return res.status(400).json({
        message: `Minimum order value is ${coupon.minOrderValue.toLocaleString()}đ`,
      });
    }

    // Check target audience
    if (coupon.targetAudience !== "all") {
      const tierHierarchy = { bronze: 1, silver: 2, gold: 3, diamond: 4 };
      const requiredTier = tierHierarchy[coupon.targetAudience];
      const userTierLevel = tierHierarchy[userTier] || 0;

      if (userTierLevel < requiredTier) {
        return res.status(400).json({
          message: `This coupon requires ${coupon.targetAudience} tier or higher`,
        });
      }
    }

    // Calculate discount
    let discount = 0;
    if (coupon.discountType === "percentage") {
      discount = Math.round(subtotal * (coupon.discountValue / 100));
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      discount = coupon.discountValue;
    }

    res.json({
      valid: true,
      coupon: {
        code: coupon.code,
        name: coupon.name,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discount: discount,
        maxDiscount: coupon.maxDiscount,
      },
    });
  } catch (error) {
    console.error("Validate coupon error:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Apply coupon (tăng usedCount)
export const applyCoupon = async (req, res) => {
  try {
    const { code } = req.body;

    const coupon = await Coupon.findOne({ code: code.toUpperCase() });
    if (!coupon) {
      return res.status(400).json({ message: "Coupon not found" });
    }

    coupon.usedCount += 1;
    await coupon.save();

    res.json({ message: "Coupon applied successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
