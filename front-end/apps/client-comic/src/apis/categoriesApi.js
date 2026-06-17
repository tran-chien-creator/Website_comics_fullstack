import AxiosClient from "./AxiosClient";
export const getAllCategories = () => {
  return AxiosClient.get(`/content-comics/categories/all`);
};
