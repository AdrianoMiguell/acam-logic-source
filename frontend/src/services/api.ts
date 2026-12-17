import axios from "axios";

const BASE_URL = "https://adrianomiguell26.pythonanywhere.com/api/";
// const BASE_URL = "http://127.0.0.1:8000/api/";
// const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/";
// 
const normalizedBaseUrl = BASE_URL.endsWith("/") ? BASE_URL : `${BASE_URL}/`;

const api = axios.create({
  baseURL: normalizedBaseUrl,
});

// Garante que o token JWT salvo seja sempre enviado (mesmo após HMR ou antes do useEffect do AuthContext)
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("@acam:token");
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para renovar token automaticamente (suporta ROTATE_REFRESH_TOKENS)
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem("@acam:refresh");
      if (refresh) {
        try {
          const { data } = await axios.post(
            `${normalizedBaseUrl}auth/refresh/`,
            { refresh },
          );
          localStorage.setItem("@acam:token", data.access);
          if (data.refresh) {
            localStorage.setItem("@acam:refresh", data.refresh);
          }
          api.defaults.headers.common["Authorization"] = `Bearer ${data.access}`;
          original.headers["Authorization"] = `Bearer ${data.access}`;
          return api(original);
        } catch {
          localStorage.removeItem("@acam:token");
          localStorage.removeItem("@acam:refresh");
          delete api.defaults.headers.common["Authorization"];
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(error);
  },
);

export default api;
