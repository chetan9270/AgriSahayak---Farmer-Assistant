import apiClient from "./client";

export const fetchFarms = async () => {
  const { data } = await apiClient.get("/farms");
  return data;
};

export const fetchFarmById = async (farmId) => {
  const { data } = await apiClient.get(`/farms/${farmId}`);
  return data;
};

export const createFarm = async (payload) => {
  const { data } = await apiClient.post("/farms", payload);
  return data;
};

export const updateFarm = async (farmId, payload) => {
  const { data } = await apiClient.put(`/farms/${farmId}`, payload);
  return data;
};

export const deleteFarm = async (farmId) => {
  const { data } = await apiClient.delete(`/farms/${farmId}`);
  return data;
};

export const selectFarm = async (farmId) => {
  const { data } = await apiClient.patch(`/farms/${farmId}/select`);
  return data;
};
