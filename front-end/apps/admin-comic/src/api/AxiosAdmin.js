import axios from "axios";

const axiosAdmin = axios.create({
  baseURL: "http://localhost:5000",
  timeout: 10000,
});

/* Request interceptor */
axiosAdmin.interceptors.request.use((config) => {
  const token = localStorage.getItem("adminToken") || localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

/* Response interceptor */
axiosAdmin.interceptors.response.use(
  (response) => response,
  (error) => {
    console.log("API Error:", error);
    return Promise.reject(error);
  },
);

export default axiosAdmin;
