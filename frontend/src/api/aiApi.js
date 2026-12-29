import apiClient from "./client";

export const sendCropAdvisoryMessage = async ({ question, language, farmId }) => {
  const { data } = await apiClient.post("/ai/chat", {
    question,
    language,
    farmId: farmId || null,
  });
  return data;
};

export const uploadLeafForAnalysis = async ({ file, crop, language, farmId }) => {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("crop", crop);
  formData.append("language", language);
  if (farmId) {
    formData.append("farmId", farmId);
  }

  const { data } = await apiClient.post("/ai/leaf-analysis", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};
