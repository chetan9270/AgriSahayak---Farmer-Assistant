import apiClient from "./client";

export const registerSendOtp = async (payload) => {
  const { data } = await apiClient.post("/auth/register/send-otp", payload);
  return data;
};

export const registerVerifyOtp = async (payload) => {
  const { data } = await apiClient.post("/auth/register/verify-otp", payload);
  return data;
};

export const loginSendOtp = async (payload) => {
  const { data } = await apiClient.post("/auth/login/send-otp", payload);
  return data;
};

export const loginVerifyOtp = async (payload) => {
  const { data } = await apiClient.post("/auth/login/verify-otp", payload);
  return data;
};

export const fetchMe = async () => {
  const { data } = await apiClient.get("/auth/me");
  return data;
};

export const logoutRequest = async () => {
  const { data } = await apiClient.post("/auth/logout");
  return data;
};
