import axiosClient from "./AxiosClient";
import { ensureGuestToken } from "../utils/cartLocal.js";

const getGuestHeader = () => {
  const token = ensureGuestToken();
  return {
    headers: { "x-guest-token": token },
  };
};

const paymentApi = {
  createVnpayLink: (data) =>
    axiosClient.post("/api/payment/create", data, getGuestHeader()),
};

export default paymentApi;
