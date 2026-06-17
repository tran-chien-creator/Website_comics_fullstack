import AxiosAdmin from "./AxiosAdmin";

export const getOrdersList = () => {
  return AxiosAdmin.get("/api/orders/admin");
};
export const getOrderDetail = (id) => {
  return AxiosAdmin.get(`/api/orders/${id}`);
};
export const updateOrderStatus = (id, status) => {
  return AxiosAdmin.patch(`/api/orders/${id}/status`, { status });
};
