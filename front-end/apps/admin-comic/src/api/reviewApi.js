import AxiosAdmin from "./AxiosAdmin";

export const getAdminReviewsApi = (params) =>
  AxiosAdmin.get("/api/admin/reviews", { params });

export const getAdminReviewByIdApi = (id) =>
  AxiosAdmin.get(`/api/admin/reviews/${id}`);

export const updateAdminReviewStatusApi = (id, status) =>
  AxiosAdmin.patch(`/api/admin/reviews/${id}/status`, { status });

export const deleteAdminReviewApi = (id) =>
  AxiosAdmin.delete(`/api/admin/reviews/${id}`);
