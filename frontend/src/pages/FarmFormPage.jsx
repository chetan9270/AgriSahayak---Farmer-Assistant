import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { fetchFarmById } from "../api/farmApi";
import { getApiErrorMessage, getApiFieldErrors } from "../api/client";
import { useFarms } from "../context/FarmContext";
import {
  AREA_UNITS,
  COMMON_CROPS,
  INDIAN_STATES,
  IRRIGATION_TYPES,
  SOIL_TYPES,
} from "../constants/options";
import Alert from "../components/Alert";
import LoadingSpinner from "../components/LoadingSpinner";

const INITIAL_FORM = {
  name: "",
  state: "Maharashtra",
  district: "",
  village: "",
  area: "",
  areaUnit: "acre",
  soilType: "Black (Regur)",
  irrigationType: "Rainfed",
  currentCrop: "",
  sowingDate: "",
};

const FarmFormPage = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { addFarm, editFarm } = useFarms();

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEditing) return undefined;
    let active = true;

    const loadFarm = async () => {
      try {
        const res = await fetchFarmById(id);
        const farm = res.data.farm;
        if (active) {
          setForm({
            name: farm.name || "",
            state: farm.state || "",
            district: farm.district || "",
            village: farm.village || "",
            area: String(farm.area ?? ""),
            areaUnit: farm.areaUnit || "acre",
            soilType: farm.soilType || "Black (Regur)",
            irrigationType: farm.irrigationType || "Rainfed",
            currentCrop: farm.currentCrop || "",
            sowingDate: farm.sowingDate || "",
          });
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, "Unable to load farm details."));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadFarm();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = "Farm name is required.";
    if (!form.state.trim()) errs.state = "Select a state.";
    if (form.district.trim().length < 2) errs.district = "District is required.";
    if (form.village.trim().length < 2) errs.village = "Village is required.";
    const areaNum = Number(form.area);
    if (!Number.isFinite(areaNum) || areaNum <= 0) errs.area = "Enter a valid positive area.";
    if (form.currentCrop.trim().length < 2) errs.currentCrop = "Enter the current crop.";
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const clientErrors = validate();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    const payload = {
      name: form.name.trim(),
      state: form.state.trim(),
      district: form.district.trim(),
      village: form.village.trim(),
      area: Number(form.area),
      areaUnit: form.areaUnit,
      soilType: form.soilType,
      irrigationType: form.irrigationType,
      currentCrop: form.currentCrop.trim(),
      sowingDate: form.sowingDate ? form.sowingDate : null,
    };

    setSubmitting(true);
    try {
      if (isEditing) {
        await editFarm(id, payload);
      } else {
        await addFarm(payload);
      }
      navigate("/farms", { replace: true });
    } catch (err) {
      setFieldErrors(getApiFieldErrors(err));
      setError(getApiErrorMessage(err, "Unable to save farm."));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading farm details..." />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/farms" className="btn-secondary px-3 py-2 text-xs">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-stone-900">
            {isEditing ? "Edit Farm" : "Add New Farm"}
          </h1>
          <p className="text-sm text-stone-600">
            Enter accurate details so crop advice and scheme checks match your land.
          </p>
        </div>
      </div>

      <div className="card">
        <Alert type="error" message={error} className="mb-4" />

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="name" className="label-text">Farm Name *</label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="e.g., North Plot / Main Sugarcane Field"
              value={form.name}
              onChange={handleChange}
              className="input-field"
            />
            {fieldErrors.name && <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="state" className="label-text">State *</label>
              <select
                id="state"
                name="state"
                value={form.state}
                onChange={handleChange}
                className="input-field"
              >
                <option value="">Select state</option>
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {fieldErrors.state && <p className="mt-1 text-xs text-red-600">{fieldErrors.state}</p>}
            </div>

            <div>
              <label htmlFor="district" className="label-text">District *</label>
              <input
                id="district"
                name="district"
                type="text"
                placeholder="e.g., Nashik"
                value={form.district}
                onChange={handleChange}
                className="input-field"
              />
              {fieldErrors.district && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.district}</p>
              )}
            </div>

            <div>
              <label htmlFor="village" className="label-text">Village *</label>
              <input
                id="village"
                name="village"
                type="text"
                placeholder="e.g., Pimpalgaon"
                value={form.village}
                onChange={handleChange}
                className="input-field"
              />
              {fieldErrors.village && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.village}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="area" className="label-text">Land Area *</label>
              <input
                id="area"
                name="area"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="e.g., 2.5"
                value={form.area}
                onChange={handleChange}
                className="input-field"
              />
              {fieldErrors.area && <p className="mt-1 text-xs text-red-600">{fieldErrors.area}</p>}
            </div>

            <div>
              <label htmlFor="areaUnit" className="label-text">Area Unit *</label>
              <select
                id="areaUnit"
                name="areaUnit"
                value={form.areaUnit}
                onChange={handleChange}
                className="input-field"
              >
                {AREA_UNITS.map((unit) => (
                  <option key={unit.value} value={unit.value}>
                    {unit.label}
                  </option>
                ))}
              </select>
              {fieldErrors.areaUnit && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.areaUnit}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="soilType" className="label-text">Soil Type *</label>
              <select
                id="soilType"
                name="soilType"
                value={form.soilType}
                onChange={handleChange}
                className="input-field"
              >
                {SOIL_TYPES.map((soil) => (
                  <option key={soil} value={soil}>
                    {soil}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="irrigationType" className="label-text">Irrigation Type *</label>
              <select
                id="irrigationType"
                name="irrigationType"
                value={form.irrigationType}
                onChange={handleChange}
                className="input-field"
              >
                {IRRIGATION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="currentCrop" className="label-text">Current Crop *</label>
              <input
                id="currentCrop"
                name="currentCrop"
                type="text"
                list="common-crops-list"
                placeholder="e.g., Soybean, Wheat, Tomato"
                value={form.currentCrop}
                onChange={handleChange}
                className="input-field"
              />
              <datalist id="common-crops-list">
                {COMMON_CROPS.map((crop) => (
                  <option key={crop} value={crop} />
                ))}
              </datalist>
              {fieldErrors.currentCrop && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.currentCrop}</p>
              )}
            </div>

            <div>
              <label htmlFor="sowingDate" className="label-text">Sowing Date (Optional)</label>
              <input
                id="sowingDate"
                name="sowingDate"
                type="date"
                max={new Date().toISOString().split("T")[0]}
                value={form.sowingDate}
                onChange={handleChange}
                className="input-field"
              />
              {fieldErrors.sowingDate && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.sowingDate}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-stone-200 pt-4">
            <Link to="/farms" className="btn-secondary">
              Cancel
            </Link>
            <button type="submit" disabled={submitting} className="btn-primary">
              <Save className="h-4 w-4" />
              {submitting ? "Saving..." : isEditing ? "Save Changes" : "Add Farm"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default FarmFormPage;
