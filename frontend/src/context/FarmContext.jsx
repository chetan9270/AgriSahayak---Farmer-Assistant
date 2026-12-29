import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  createFarm as createFarmApi,
  deleteFarm as deleteFarmApi,
  fetchFarms as fetchFarmsApi,
  selectFarm as selectFarmApi,
  updateFarm as updateFarmApi,
} from "../api/farmApi";
import { useAuth } from "./AuthContext";

const FarmContext = createContext(null);

export const FarmProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [farms, setFarms] = useState([]);
  const [selectedFarmId, setSelectedFarmId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const refreshFarms = useCallback(async () => {
    if (!isAuthenticated) {
      setFarms([]);
      setSelectedFarmId(null);
      return;
    }

    setIsLoading(true);
    setError("");
    try {
      const res = await fetchFarmsApi();
      setFarms(res.data.farms || []);
      setSelectedFarmId(res.data.selectedFarmId || null);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load farms.");
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshFarms();
  }, [refreshFarms]);

  const addFarm = useCallback(async (payload) => {
    const res = await createFarmApi(payload);
    const created = res.data.farm;
    setFarms((prev) => [created, ...prev]);
    setSelectedFarmId(res.data.selectedFarmId || created.id);
    return created;
  }, []);

  const editFarm = useCallback(async (farmId, payload) => {
    const res = await updateFarmApi(farmId, payload);
    const updated = res.data.farm;
    setFarms((prev) => prev.map((f) => (f.id === farmId ? updated : f)));
    return updated;
  }, []);

  const removeFarm = useCallback(async (farmId) => {
    const res = await deleteFarmApi(farmId);
    setFarms((prev) => prev.filter((f) => f.id !== farmId));
    setSelectedFarmId(res.data.selectedFarmId || null);
  }, []);

  const activateFarm = useCallback(async (farmId) => {
    const res = await selectFarmApi(farmId);
    setSelectedFarmId(res.data.selectedFarmId || farmId);
    return res.data.farm;
  }, []);

  const selectedFarm = useMemo(
    () => farms.find((farm) => farm.id === selectedFarmId) || null,
    [farms, selectedFarmId]
  );

  return (
    <FarmContext.Provider
      value={{
        farms,
        selectedFarm,
        selectedFarmId,
        isLoading,
        error,
        refreshFarms,
        addFarm,
        editFarm,
        removeFarm,
        activateFarm,
      }}
    >
      {children}
    </FarmContext.Provider>
  );
};

export const useFarms = () => {
  const ctx = useContext(FarmContext);
  if (!ctx) throw new Error("useFarms must be used inside FarmProvider");
  return ctx;
};
