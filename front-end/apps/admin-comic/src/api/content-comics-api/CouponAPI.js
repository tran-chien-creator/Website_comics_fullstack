import axios from "../AxiosAdmin";

const CouponAPI = {
  // Lấy tất cả coupons
  getAll: () => axios.get("/content-comics/coupons"),

  // Lấy coupon theo ID
  getById: (id) => axios.get(`/content-comics/coupons/${id}`),

  // Tạo coupon mới
  create: (data) => axios.post("/content-comics/coupons/create", data),

  // Cập nhật coupon
  update: (id, data) => axios.put(`/content-comics/coupons/update/${id}`, data),

  // Xóa coupon
  delete: (id) => axios.delete(`/content-comics/coupons/${id}`),

  // Lấy coupons active cho client
  getActive: () => axios.get("/content-comics/coupons/active/list"),

  // Validate coupon
  validate: (data) => axios.post("/content-comics/coupons/validate", data),

  // Apply coupon
  apply: (data) => axios.post("/content-comics/coupons/apply", data),
};

export default CouponAPI;
