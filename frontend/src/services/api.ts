import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/";

const normalizedBaseUrl = BASE_URL.endsWith("/") ? BASE_URL : `${BASE_URL}/`;

const api = axios.create({
  baseURL: normalizedBaseUrl,
});

// Interceptor para renovar token automaticamente
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem("@acam:refresh");
      if (refresh) {
        try {
          const { data } = await axios.post(
            "http://127.0.0.1:8000/api/auth/refresh/",
            { refresh },
          );
          localStorage.setItem("@acam:token", data.access);
          api.defaults.headers.common["Authorization"] =
            `Bearer ${data.access}`;
          original.headers["Authorization"] = `Bearer ${data.access}`;
          return api(original);
        } catch {
          localStorage.removeItem("@acam:token");
          localStorage.removeItem("@acam:refresh");
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
