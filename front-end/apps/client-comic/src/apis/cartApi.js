import axiosClient from "./AxiosClient";
import { ensureGuestToken } from "../utils/cartLocal";

const getGuestHeader = () => {
  const token = ensureGuestToken();
  return {
    headers: { "x-guest-token": token },
  };
};

export const getCartApi = () => {
  return axiosClient.get("/api/cart", getGuestHeader());
};

export const addToCartApi = (data) => {
  return axiosClient.post("/api/cart/add", data, getGuestHeader());
};

export const updateCartQtyApi = (data) => {
  return axiosClient.put("/api/cart/update", data, getGuestHeader());
};

export const removeFromCartApi = (comicId) => {
  return axiosClient.delete(`/api/cart/remove/${comicId}`, getGuestHeader());
};

export const mergeCartApi = (data) => {
  return axiosClient.post("/api/cart/merge", data, getGuestHeader());
};

export const clearCartApi = () => {
  return axiosClient.delete("/api/cart/clear", getGuestHeader());
};

export const mergeGuestCartApi = (guestToken) => {
  return axiosClient.post(
    "/api/cart/merge-guest",
    { guestToken },
    getGuestHeader(),
  );
};
