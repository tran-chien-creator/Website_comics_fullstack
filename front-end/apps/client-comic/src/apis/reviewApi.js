import axiosClient from "./AxiosClient";

/* ───────── Public Reviews (cho trang comic detail) ───────── */

export const getReviewsApi = (comicId) =>
  axiosClient.get(`/api/reviews/${comicId}`);

export const createReviewApi = (comicId, data) =>
  axiosClient.post(`/api/reviews/${comicId}`, data);

/* ───────── User Reviews (cho trang my-comments) ───────── */

export const getMyReviewsApi = () => axiosClient.get("/api/reviews");

export const getMyReviewByIdApi = (id) =>
  axiosClient.get(`/api/reviews/detail/${id}`);

export const updateMyReviewApi = (id, data) =>
  axiosClient.put(`/api/reviews/${id}`, data);

export const deleteMyReviewApi = (id) =>
  axiosClient.delete(`/api/reviews/${id}`);
