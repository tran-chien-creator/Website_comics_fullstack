import axios from "axios";

const axiosClient = axios.create({
  baseURL: "http://localhost:5000",
  timeout: 10000,
  withCredentials: true,
});

let isRefreshing = false;
let pendingQueue = [];

const processQueue = (newToken) => {
  pendingQueue.forEach((cb) => cb(newToken));
  pendingQueue = [];
};

axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error?.config;
    const status = error?.response?.status;

    if (!originalRequest || status !== 401 || originalRequest._retry) {
      return Promise.reject(error);
    }

    if (originalRequest.url?.includes("/api/auth/refresh")) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("userAvatar");
      window.dispatchEvent(new Event("auth-change"));
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push((newToken) => {
          if (!newToken) {
            reject(error);
            return;
          }
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          resolve(axiosClient(originalRequest));
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshResponse = await axios.post(
        "http://localhost:5000/api/auth/refresh",
        {},
        { withCredentials: true },
      );
      const newToken = refreshResponse?.data?.accessToken;
      const avatar = refreshResponse?.data?.user?.avatar || "";

      if (!newToken) {
        throw new Error("Không nhận được access token mới");
      }

      localStorage.setItem("accessToken", newToken);
      localStorage.setItem("userAvatar", avatar);
      window.dispatchEvent(new Event("auth-change"));

      processQueue(newToken);
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return axiosClient(originalRequest);
    } catch (refreshError) {
      processQueue("");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("userAvatar");
      window.dispatchEvent(new Event("auth-change"));
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default axiosClient;
