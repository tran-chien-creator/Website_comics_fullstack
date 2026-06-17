import Supplier from "../../models/admin-comic/supplier.model.js";

// Lấy tất cả nhà cung cấp
export const getAllSuppliers = async (req, res) => {
  const data = await Supplier.find();
  res.json(data);
};

// Lấy nhà cung cấp theo ID
export const getSupplierById = async (req, res) => {
  const data = await Supplier.findById(req.params.id);
  res.json(data);
};

// Tạo nhà cung cấp
export const createSupplier = async (req, res) => {
  try {
    console.log("Body nhận được:", req.body);

    const existing = await Supplier.findOne({
      name: { $regex: `^${req.body.name.trim()}$`, $options: "i" },
    });

    if (existing) {
      return res.status(400).json({ message: "Tên nhà cung cấp đã tồn tại!" });
    }

    const newSupplier = new Supplier(req.body);
    await newSupplier.save();

    res.json(newSupplier);
  } catch (error) {
    console.error("Message:", error.message);
    res.status(500).json({ message: error.message });
  }
};

// Cập nhật nhà cung cấp
export const updateSupplier = async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);

  if (!supplier) {
    return res.status(404).json({ message: "Supplier not found" });
  }

  Object.assign(supplier, req.body);
  await supplier.save();

  res.json(supplier);
};

// Xóa nhà cung cấp
export const deleteSupplier = async (req, res) => {
  await Supplier.findByIdAndDelete(req.params.id);

  res.json({ message: "Supplier deleted successfully" });
};
