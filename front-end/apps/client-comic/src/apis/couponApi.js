import axios from "./AxiosClient";

const couponApi = {
  // Lấy danh sách coupons active
  getActiveCoupons: () => axios.get("/content-comics/coupons/active/list"),

  // Validate coupon
  validateCoupon: (data) =>
    axios.post("/content-comics/coupons/validate", data),

  // Apply coupon (sử dụng khi đặt hàng thành công)
  applyCoupon: (data) => axios.post("/content-comics/coupons/apply", data),
};

export default couponApi;
