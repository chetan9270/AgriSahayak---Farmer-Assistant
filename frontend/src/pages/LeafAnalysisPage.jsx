import { useEffect, useState } from "react";
import { UploadCloud, X, AlertTriangle, CheckCircle2, PhoneCall, Eye, HelpCircle } from "lucide-react";
import { uploadLeafForAnalysis } from "../api/aiApi";
import { getApiErrorMessage } from "../api/client";
import { useFarms } from "../context/FarmContext";
import { COMMON_CROPS, LANGUAGES } from "../constants/options";
import Alert from "../components/Alert";
import FarmSummaryBanner from "../components/FarmSummaryBanner";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const LeafAnalysisPage = () => {
  const { selectedFarm } = useFarms();

  const [crop, setCrop] = useState(selectedFarm?.currentCrop || "");
  const [language, setLanguage] = useState("en");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [error, setError] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!crop && selectedFarm?.currentCrop) {
      setCrop(selectedFarm.currentCrop);
    }
  }, [selectedFarm, crop]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (e) => {
    setError("");
    setResult(null);
    const chosen = e.target.files?.[0];
    if (!chosen) return;

    if (!ALLOWED_TYPES.includes(chosen.type)) {
      setError("Please select a JPEG, PNG, or WebP image file.");
      e.target.value = "";
      return;
    }

    if (chosen.size > MAX_SIZE_BYTES) {
      setError("Image size must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(chosen);
    setPreviewUrl(URL.createObjectURL(chosen));
  };

  const clearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl("");
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (crop.trim().length < 2) {
      setError("Please select or enter the crop name.");
      return;
    }

    if (!file) {
      setError("Please upload a clear leaf photo (JPEG, PNG, or WebP, max 5 MB).");
      return;
    }

    setAnalyzing(true);
    try {
      const res = await uploadLeafForAnalysis({
        file,
        crop: crop.trim(),
        language,
        farmId: selectedFarm?.id || null,
      });
      setResult(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to analyze this leaf photo right now."));
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">Crop Leaf Photo Analysis</h1>
        <p className="mt-1 text-sm text-stone-600">
          Upload a clear daylight leaf photo for a visual assessment. Photos are analyzed in memory and never stored permanently.
        </p>
      </div>

      <FarmSummaryBanner />

      <Alert
        type="warning"
        title="Safety Notice"
        message="Results are a possible assessment only, not a confirmed diagnosis. AgriSahayak never recommends pesticide doses based solely on a photo."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Upload Form */}
        <form onSubmit={handleSubmit} className="card space-y-4">
          <h2 className="text-lg font-bold text-stone-900">1. Upload Leaf Photo</h2>

          <Alert type="error" message={error} />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="crop" className="label-text">Crop Name *</label>
              <input
                id="crop"
                type="text"
                list="leaf-crops-list"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                placeholder="e.g., Tomato, Cotton"
                className="input-field"
              />
              <datalist id="leaf-crops-list">
                {COMMON_CROPS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="leaf-language" className="label-text">Output Language</label>
              <select
                id="leaf-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="input-field"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!previewUrl ? (
            <label
              htmlFor="leaf-upload-input"
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-agri-300 bg-agri-50/50 px-4 py-10 text-center transition hover:border-agri-500 hover:bg-agri-50"
            >
              <UploadCloud className="h-10 w-10 text-agri-600" />
              <p className="mt-2 text-sm font-semibold text-stone-800">
                Click to choose a leaf photo
              </p>
              <p className="mt-1 text-xs text-stone-500">
                JPEG, PNG, or WebP — up to 5 MB
              </p>
              <input
                id="leaf-upload-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          ) : (
            <div className="relative overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
              <img
                src={previewUrl}
                alt="Selected leaf preview"
                className="max-h-72 w-full object-contain"
              />
              <button
                type="button"
                onClick={clearFile}
                className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-stone-700 shadow hover:bg-white"
                aria-label="Remove selected image"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-center justify-between border-t border-stone-200 bg-white px-3 py-2 text-xs text-stone-600">
                <span className="truncate font-medium">{file?.name}</span>
                <span>{((file?.size || 0) / (1024 * 1024)).toFixed(2)} MB</span>
              </div>
            </div>
          )}

          <button type="submit" disabled={analyzing || !file} className="btn-primary w-full">
            {analyzing ? "Analyzing Leaf Photo..." : "Analyze Leaf Image"}
          </button>
        </form>

        {/* Results Panel */}
        <div className="card space-y-4">
          <h2 className="text-lg font-bold text-stone-900">2. Assessment Result</h2>

          {!result && !analyzing && (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-stone-200 bg-stone-50 p-6 text-center text-sm text-stone-500">
              Upload a leaf image and click “Analyze Leaf Image” to see visible symptoms, possible causes, and safe next steps.
            </div>
          )}

          {analyzing && (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 rounded-xl bg-agri-50/50 p-6 text-center text-sm text-agri-800">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-agri-200 border-t-agri-600" />
              Inspecting visible leaf patterns...
            </div>
          )}

          {result && (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                <p className="flex items-center gap-1.5 font-bold uppercase tracking-wide">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  {result.assessmentLabel || "Possible assessment (not a confirmed diagnosis)"}
                </p>
                <p className="mt-1 leading-relaxed">{result.disclaimer}</p>
              </div>

              <section className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                  <Eye className="h-4 w-4 text-agri-600" />
                  Visible Symptoms
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-700">
                  {(result.visibleSymptoms || []).map((item, idx) => (
                    <li key={`sym-${idx}`}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-stone-900">
                  <HelpCircle className="h-4 w-4 text-amber-600" />
                  Possible Causes
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-700">
                  {(result.possibleCauses || []).map((item, idx) => (
                    <li key={`cause-${idx}`}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="rounded-xl border border-agri-200 bg-agri-50/70 p-3.5">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-agri-900">
                  <CheckCircle2 className="h-4 w-4 text-agri-600" />
                  Safe Next Steps (No Pesticide Dosages)
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-agri-900">
                  {(result.safeNextSteps || []).map((item, idx) => (
                    <li key={`step-${idx}`}>{item}</li>
                  ))}
                </ul>
              </section>

              <section className="rounded-xl border border-sky-200 bg-sky-50 p-3.5">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-sky-900">
                  <PhoneCall className="h-4 w-4 text-sky-700" />
                  When to Contact a Local Agricultural Expert
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-sky-950">
                  {(result.whenToContactExpert || []).map((item, idx) => (
                    <li key={`exp-${idx}`}>{item}</li>
                  ))}
                </ul>
              </section>

              {result.confidenceNote && (
                <p className="text-xs italic text-stone-500">{result.confidenceNote}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeafAnalysisPage;
