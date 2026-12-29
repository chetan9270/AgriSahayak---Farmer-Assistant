import apiClient from "./client";

export const fetchSchemes = async (params = {}) => {
  const { data } = await apiClient.get("/schemes", { params });
  return data;
};

export const checkSchemesEligibility = async ({ farmId, state, answers = {} }) => {
  const { data } = await apiClient.post("/schemes/check-eligibility", {
    farmId: farmId || null,
    state: state || null,
    answers,
  });
  return data;
};

export const checkSingleSchemeEligibility = async (schemeId, { farmId, state, answers = {} }) => {
  const { data } = await apiClient.post(`/schemes/${schemeId}/check-eligibility`, {
    farmId: farmId || null,
    state: state || null,
    answers,
  });
  return data;
};
