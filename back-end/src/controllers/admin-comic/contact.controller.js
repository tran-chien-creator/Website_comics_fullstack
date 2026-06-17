import Contact from "../../models/client-comic/contact.model.js";
import { sendMail } from "../../utils/sendMail.js";
export const createContact = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    // validate đơn giản
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ message: "Thiếu thông tin" });
    }

    const contact = await Contact.create({
      userId: req.user?._id || null,
      name,
      email,
      subject,
      message,
    });

    res.status(201).json(contact);
  } catch (error) {
    res.status(500).json({ message: "Lỗi server" });
  }
};

// Admin lấy danh sách
export const getContacts = async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json(contacts);
  } catch (error) {
    res.status(500).json({ message: "Lỗi server" });
  }
};

// Admin xem chi tiết
export const getContactById = async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);

    if (!contact) {
      return res.status(404).json({ message: "Không tìm thấy" });
    }

    res.json(contact);
  } catch (error) {
    res.status(500).json({ message: "Lỗi server" });
  }
};

// Admin cập nhật trạng thái
export const updateStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reply } = req.body;

    const contact = await Contact.findById(id);

    if (!contact) {
      return res.status(404).json({
        message: "Không tìm thấy liên hệ",
      });
    }

    // cập nhật status
    contact.status = status || contact.status;
    contact.reply = reply || "";

    await contact.save();

    // 🚀 GỬI MAIL
    if (reply) {
      await sendMail({
        to: contact.email,
        subject: `Phản hồi: ${contact.subject}`,
        html: `
          <h3>Xin chào ${contact.name},</h3>
          <p>${reply}</p>
          <br/>
          <p>Trân trọng,<br/>Comic Store</p>
        `,
      });
    }
    res.json({
      message: "Đã cập nhật và gửi mail",
      contact,
    });
  } catch (err) {
    console.error("CREATE CONTACT ERROR:", err);
    res.status(500).json({ message: err.message });
  }
};

export const deleteContact = async (req, res) => {
  try {
    const { id } = req.params;

    const contact = await Contact.findByIdAndDelete(id);

    if (!contact) {
      return res.status(404).json({
        message: "Không tìm thấy liên hệ",
      });
    }

    res.json({
      message: "Xóa liên hệ thành công",
    });
  } catch (error) {
    console.error("DELETE CONTACT ERROR:", error);
    res.status(500).json({
      message: "Lỗi server",
    });
  }
};
