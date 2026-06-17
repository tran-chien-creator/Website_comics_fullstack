import Category from "../../models/admin-comic/category.model.js";

// Lấy hết danh sách danh mục cho phía admin
export const getAllCategories = async (req, res) => {
  const data = await Category.find();
  res.json(data);
};

// Lấy danh sách nhưng danh mục trạng thái đang hiện thị
export const getAllCategoriesWithStatus = async (req, res) => {
  try {
    const data = await Category.find({ status: "show" });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
export const getCategoryById = async (req, res) => {
  const data = await Category.findById(req.params.id);
  res.json(data);
};

export const createCategory = async (req, res) => {
  try {
    console.log("Body nhận được:", req.body);
    const existing = await Category.findOne({
      name: { $regex: `^${req.body.name.trim()}$`, $options: "i" },
    });

    if (existing) {
      return res.status(400).json({ message: "Tên danh mục đã tồn tại!" });
    }

    const newCategory = new Category(req.body);
    await newCategory.save();
    res.json(newCategory);
  } catch (error) {
    console.error(" Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updateCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) return res.status(404).json({ message: "Not found" });

  Object.assign(category, req.body);
  await category.save();

  res.json(category);
};

export const deleteCategory = async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted successfully" });
};
