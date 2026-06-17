import AxiosAdmin from "./AxiosAdmin";

export const getStockStatsApi = () => {
  return AxiosAdmin.get("/api/stats/stocks");
};

export const getDashboardStatsApi = () => {
  return AxiosAdmin.get("/api/stats/dashboard");
};
