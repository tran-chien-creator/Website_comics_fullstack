import axiosClient from "./AxiosClient";

export const getMyOrdersApi = () => {
  return axiosClient.get("/api/user/orders");
};
export const getOrderDetailApi = (orderCode) => {
  return axiosClient.get(`/api/orders/my/${orderCode}`);
};
