import axiosClient from "./AxiosClient";
import { ensureGuestToken } from "../utils/cartLocal.js";

const getGuestHeader = () => {
  const token = ensureGuestToken();
  return {
    headers: { "x-guest-token": token },
  };
};

export const createOrderApi = (data) => {
  return axiosClient.post("/api/orders", data, getGuestHeader());
};
