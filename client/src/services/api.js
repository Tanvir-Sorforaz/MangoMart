import axios from "axios";
// https://server-beta-kohl.vercel.app/
// http://localhost:5100
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://server-beta-kohl.vercel.app/",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access-token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export const getErrorMessage = (error, fallbackMessage) => {
  return error?.response?.data?.message || error?.message || fallbackMessage;
};

export default api;