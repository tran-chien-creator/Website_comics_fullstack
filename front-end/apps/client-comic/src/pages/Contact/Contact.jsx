import React, { useState } from "react";
import {
  MapPin,
  Phone,
  Mail,
  Send,
  Loader2,
  Facebook,
  Instagram,
  Youtube,
} from "lucide-react";
import { createContact } from "../../apis/contactApi";
export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const validate = () => {
    let newErrors = {};
    if (!formData.name.trim()) newErrors.name = "Vui lòng nhập họ tên";

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email) {
      newErrors.email = "Vui lòng nhập email";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Email không hợp lệ";
    }

    if (!formData.subject.trim()) newErrors.subject = "Vui lòng nhập tiêu đề";
    if (!formData.message.trim()) {
      newErrors.message = "Vui lòng nhập nội dung";
    } else if (formData.message.length < 10) {
      newErrors.message = "Nội dung phải ít nhất 10 ký tự";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);

    try {
      await createContact(formData);

      setIsSuccess(true);
      setFormData({
        name: "",
        email: "",
        subject: "",
        message: "",
      });

      setTimeout(() => setIsSuccess(false), 5000);
    } catch (err) {
      console.error("Lỗi gửi liên hệ:", err);

      // nếu backend trả message
      const msg =
        err?.response?.data?.message || "Có lỗi xảy ra, vui lòng thử lại";

      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white min-h-screen py-12 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header Section */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">Liên Hệ</h1>
          <p className="text-gray-600">
            Chúng tôi luôn sẵn sàng giải đáp mọi thắc mắc của bạn
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Contact Form (Chiếm 7 cột trên desktop) */}
          <div className="lg:col-span-7">
            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-200">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">
                Gửi tin nhắn cho chúng tôi
              </h2>

              {isSuccess && (
                <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-xl border border-green-100 flex items-center gap-3 animate-in fade-in duration-500">
                  <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center shrink-0">
                    ✓
                  </div>
                  <p className="text-sm font-medium">
                    Tin nhắn của bạn đã được gửi thành công!
                  </p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Họ tên *
                    </label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Nguyễn Văn A"
                      className={`w-full px-4 py-3 rounded-xl border outline-none transition-all focus:ring-2 ${
                        errors.name
                          ? "border-red-500 focus:ring-red-100"
                          : "border-gray-200 focus:border-blue-500 focus:ring-blue-100"
                      }`}
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs text-red-500">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="example@gmail.com"
                      className={`w-full px-4 py-3 rounded-xl border outline-none transition-all focus:ring-2 ${
                        errors.email
                          ? "border-red-500 focus:ring-red-100"
                          : "border-gray-200 focus:border-blue-500 focus:ring-blue-100"
                      }`}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Tiêu đề *
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="Chủ đề bạn muốn liên hệ"
                    className={`w-full px-4 py-3 rounded-xl border outline-none transition-all focus:ring-2 ${
                      errors.subject
                        ? "border-red-500 focus:ring-red-100"
                        : "border-gray-200 focus:border-blue-500 focus:ring-blue-100"
                    }`}
                  />
                  {errors.subject && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.subject}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Nội dung *
                  </label>
                  <textarea
                    name="message"
                    rows="6"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Viết lời nhắn của bạn..."
                    className={`w-full px-4 py-3 rounded-xl border outline-none transition-all focus:ring-2 resize-none ${
                      errors.message
                        ? "border-red-500 focus:ring-red-100"
                        : "border-gray-200 focus:border-blue-500 focus:ring-blue-100"
                    }`}
                  ></textarea>
                  {errors.message && (
                    <p className="mt-1 text-xs text-red-500">
                      {errors.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full md:w-max px-10 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-100 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed active:scale-95"
                >
                  {isSubmitting ? (
                    <Loader2 size={20} className="animate-spin" />
                  ) : (
                    <Send size={20} />
                  )}
                  {isSubmitting ? "Đang gửi..." : "Gửi tin nhắn ngay"}
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT: Contact Info & Map (Chiếm 5 cột trên desktop) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Info Cards */}
            <div className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-200">
              <h2 className="text-xl font-bold text-gray-800 mb-6">
                Thông tin liên hệ
              </h2>

              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 shrink-0">
                    <MapPin size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">Địa chỉ</h4>
                    <p className="text-gray-600 text-sm">
                      123 Đường Sách, Q.1, TP.HCM
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 shrink-0">
                    <Phone size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">
                      Điện thoại
                    </h4>
                    <p className="text-gray-600 text-sm">
                      1800 1234 (Miễn phí)
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600 shrink-0">
                    <Mail size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-gray-900 text-sm">Email</h4>
                    <p className="text-gray-600 text-sm">hello@comicstore.vn</p>
                  </div>
                </div>
              </div>

              {/* Socials */}
              <div className="mt-8 pt-6 border-t border-gray-100">
                <h4 className="text-sm font-bold text-gray-900 mb-4">
                  Theo dõi chúng tôi
                </h4>
                <div className="flex gap-3">
                  <a
                    href="#"
                    className="w-9 h-9 rounded-lg border border-blue-600 text-blue-600 flex items-center justify-center hover:bg-blue-600 hover:text-white transition-all"
                  >
                    <Facebook size={18} />
                  </a>
                  <a
                    href="#"
                    className="w-9 h-9 rounded-lg border border-pink-500 text-pink-500 flex items-center justify-center hover:bg-pink-500 hover:text-white transition-all"
                  >
                    <Instagram size={18} />
                  </a>
                  <a
                    href="#"
                    className="w-9 h-9 rounded-lg border border-red-500 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all"
                  >
                    <Youtube size={18} />
                  </a>
                </div>
              </div>
            </div>

            {/* Google Map Card */}
            <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-200 overflow-hidden h-[300px]">
              <iframe
                title="Comic Store Location"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3919.46022883584!2d106.69752937583857!3d10.776019359200424!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x31752f38930722df%3A0xc811c79375e810a9!2zxJDGsOG7nW5nIFPDoWNoIFRQLiBI4buTIENow60gTWluaA!5e0!3m2!1svi!2s!4v1710000000000!5m2!1svi!2s"
                width="100%"
                height="100%"
                style={{ border: 0, borderRadius: "12px" }}
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              ></iframe>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
