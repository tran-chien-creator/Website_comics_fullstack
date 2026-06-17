import AxiosClient from "./AxiosClient";
export const createContact = (data) => {
  return AxiosClient.post("/api/contact", data);
};
