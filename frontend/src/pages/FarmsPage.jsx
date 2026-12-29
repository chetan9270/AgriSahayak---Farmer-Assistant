import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  MapPin,
  Sprout,
  Droplets,
  Layers,
  Calendar,
} from "lucide-react";
import { getApiErrorMessage } from "../api/client";
import { useFarms } from "../context/FarmContext";
import Alert from "../components/Alert";
import LoadingSpinner from "../components/LoadingSpinner";

const FarmsPage = () => {
  const { farms, selectedFarmId, isLoading, error, removeFarm, activateFarm } = useFarms();
  const [actionError, setActionError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [busyId, setBusyId] = useState(null);

  const handleSelect = async (farm) => {
    setActionError("");
    setSuccessMsg("");
    setBusyId(farm.id);
    try {
      await activateFarm(farm.id);
      setSuccessMsg(`${farm.name} is now your active farm.`);
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Unable to select farm."));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (farm) => {
    const confirmed = window.confirm(`Delete farm "${farm.name}"? This cannot be undone.`);
    if (!confirmed) return;

    setActionError("");
    setSuccessMsg("");
    setBusyId(farm.id);
    try {
      await removeFarm(farm.id);
      setSuccessMsg(`Deleted "${farm.name}".`);
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Unable to delete farm."));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">My Farms</h1>
          <p className="mt-1 text-sm text-stone-600">
            Your active farm is used automatically in crop advisory and government scheme checks.
          </p>
        </div>
        <Link to="/farms/new" className="btn-primary shrink-0">
          <Plus className="h-4 w-4" />
          Add New Farm
        </Link>
      </div>

      <Alert type="error" message={error || actionError} />
      <Alert type="success" message={successMsg} />

      {isLoading ? (
        <LoadingSpinner label="Loading your farms..." />
      ) : farms.length === 0 ? (
        <div className="card py-12 text-center">
          <Sprout className="mx-auto h-10 w-10 text-agri-500" />
          <h2 className="mt-3 text-lg font-bold text-stone-900">No farms added yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-stone-600">
            Add your farm details (state, district, soil, irrigation, and crop) to unlock personalized assistance.
          </p>
          <Link to="/farms/new" className="btn-primary mt-5">
            <Plus className="h-4 w-4" />
            Add Your First Farm
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {farms.map((farm) => {
            const isActive = farm.id === selectedFarmId;
            const isBusy = busyId === farm.id;

            return (
              <div
                key={farm.id}
                className={`card flex flex-col justify-between transition ${
                  isActive ? "border-agri-400 ring-2 ring-agri-100" : ""
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold text-stone-900">{farm.name}</h2>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-stone-500">
                        <MapPin className="h-3.5 w-3.5 text-agri-600" />
                        {farm.village}, {farm.district}, {farm.state}
                      </p>
                    </div>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-agri-100 px-2.5 py-1 text-xs font-semibold text-agri-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Active
                      </span>
                    )}
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-stone-50 p-3 text-xs">
                    <div>
                      <dt className="flex items-center gap-1 text-stone-500">
                        <Sprout className="h-3.5 w-3.5 text-agri-600" />
                        Current Crop
                      </dt>
                      <dd className="mt-0.5 font-semibold text-stone-800">{farm.currentCrop}</dd>
                    </div>
                    <div>
                      <dt className="text-stone-500">Area</dt>
                      <dd className="mt-0.5 font-semibold text-stone-800">
                        {farm.area} {farm.areaUnit}
                        <span className="ml-1 font-normal text-stone-500">
                          (~{farm.areaInAcres} ac)
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-1 text-stone-500">
                        <Layers className="h-3.5 w-3.5 text-agri-600" />
                        Soil Type
                      </dt>
                      <dd className="mt-0.5 font-semibold text-stone-800">{farm.soilType}</dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-1 text-stone-500">
                        <Droplets className="h-3.5 w-3.5 text-agri-600" />
                        Irrigation
                      </dt>
                      <dd className="mt-0.5 font-semibold text-stone-800">{farm.irrigationType}</dd>
                    </div>
                    {farm.sowingDate && (
                      <div className="col-span-2">
                        <dt className="flex items-center gap-1 text-stone-500">
                          <Calendar className="h-3.5 w-3.5 text-agri-600" />
                          Sowing Date
                        </dt>
                        <dd className="mt-0.5 font-semibold text-stone-800">{farm.sowingDate}</dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-stone-200 pt-4">
                  {!isActive && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSelect(farm)}
                      className="btn-primary px-3 py-2 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Set as Active
                    </button>
                  )}
                  <Link
                    to={`/farms/${farm.id}/edit`}
                    className="btn-secondary px-3 py-2 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(farm)}
                    className="btn-danger ml-auto text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default FarmsPage;
