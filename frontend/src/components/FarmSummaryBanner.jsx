import { Link } from "react-router-dom";
import { MapPin, Sprout, Droplets, Layers } from "lucide-react";
import { useFarms } from "../context/FarmContext";

const FarmSummaryBanner = ({ actionLabel = "Change farm" }) => {
  const { selectedFarm, farms, activateFarm } = useFarms();

  if (!selectedFarm) {
    return (
      <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center">
        <div className="text-sm text-amber-900">
          <p className="font-semibold">No active farm selected</p>
          <p className="text-xs text-amber-800">
            Add or select a farm to personalize crop advice, leaf checks, and scheme eligibility.
          </p>
        </div>
        <Link to="/farms/new" className="btn-primary shrink-0 px-3 py-2 text-xs">
          Add Farm
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col justify-between gap-3 rounded-xl border border-agri-200 bg-agri-50/70 px-4 py-3 sm:flex-row sm:items-center">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-agri-900 sm:text-sm">
        <span className="font-semibold text-agri-900">{selectedFarm.name}</span>
        <span className="inline-flex items-center gap-1 text-stone-700">
          <Sprout className="h-3.5 w-3.5 text-agri-600" />
          {selectedFarm.currentCrop}
        </span>
        <span className="inline-flex items-center gap-1 text-stone-700">
          <MapPin className="h-3.5 w-3.5 text-agri-600" />
          {selectedFarm.district}, {selectedFarm.state}
        </span>
        <span className="inline-flex items-center gap-1 text-stone-700">
          <Layers className="h-3.5 w-3.5 text-agri-600" />
          {selectedFarm.soilType}
        </span>
        <span className="inline-flex items-center gap-1 text-stone-700">
          <Droplets className="h-3.5 w-3.5 text-agri-600" />
          {selectedFarm.irrigationType}
        </span>
      </div>

      {farms.length > 1 ? (
        <select
          aria-label="Select active farm"
          value={selectedFarm.id}
          onChange={(e) => activateFarm(e.target.value)}
          className="rounded-lg border border-agri-300 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-800 focus:border-agri-500 focus:outline-none"
        >
          {farms.map((farm) => (
            <option key={farm.id} value={farm.id}>
              {farm.name} ({farm.currentCrop})
            </option>
          ))}
        </select>
      ) : (
        <Link to="/farms" className="text-xs font-semibold text-agri-700 hover:underline">
          {actionLabel}
        </Link>
      )}
    </div>
  );
};

export default FarmSummaryBanner;
