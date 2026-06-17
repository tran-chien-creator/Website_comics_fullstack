import axiosClient from "./AxiosClient";

export const registerApi = (data) => {
  return axiosClient.post("/api/auth/register", data);
};

export const loginApi = (data) => {
  return axiosClient.post("/api/auth/login", data);
};

export const refreshTokenApi = () => {
  return axiosClient.post("/api/auth/refresh");
};

export const logoutApi = () => {
  return axiosClient.post("/api/auth/logout");
};

export const getMeApi = () => {
  return axiosClient.get("/api/auth/me");
};

/** JSON hoặc FormData (field file: `avatar`). */
export const updateProfileApi = (data) => {
  return axiosClient.patch("/api/auth/profile", data);
};
/** Thay đổi mật khẩu */
export const changePasswordApi = (data) => {
  return axiosClient.post("/api/auth/change-password", data);
};

export const forgotPasswordApi = (data) =>
  axiosClient.post(`/api/auth/forgot-password`, data);

export const verifyOtpApi = (data) =>
  axiosClient.post(`/api/auth/verify-otp`, data);

export const resetPasswordApi = (data) =>
  axiosClient.post(`/api/auth/reset-password`, data);
