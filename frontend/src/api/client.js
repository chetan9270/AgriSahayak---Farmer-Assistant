import axios from "axios";

const TOKEN_STORAGE_KEY = "agrisahayak_token";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  timeout: 50000,
});

// Attach JWT to every authenticated request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize API errors and handle expired/revoked tokens globally
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const errorCode = error.response?.data?.errorCode;

    if (
      status === 401 &&
      ["TOKEN_EXPIRED", "INVALID_TOKEN", "TOKEN_REVOKED", "USER_NOT_FOUND"].includes(errorCode)
    ) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent("agrisahayak:unauthorized"));
    }

    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.code === "ECONNABORTED") {
    return "Request timed out. Please try again.";
  }
  if (error?.message === "Network Error") {
    return "Unable to reach the AgriSahayak server. Make sure the backend is running.";
  }
  return fallback;
};

export const getApiFieldErrors = (error) => {
  const list = error?.response?.data?.errors;
  if (!Array.isArray(list)) return {};
  return list.reduce((acc, item) => {
    if (item.field) acc[item.field] = item.message;
    return acc;
  }, {});
};

export { TOKEN_STORAGE_KEY };
export default apiClient;
