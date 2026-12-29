import { Link } from "react-router-dom";
import {
  Tractor,
  MessageSquareText,
  Leaf,
  Landmark,
  Plus,
  MapPin,
  Droplets,
  Layers,
  Sprout,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useFarms } from "../context/FarmContext";
import LoadingSpinner from "../components/LoadingSpinner";

const SHORTCUTS = [
  {
    to: "/advisory",
    title: "AI Crop Advisory",
    description: "Ask questions in English, Hindi, or Marathi using indexed agricultural PDFs with page citations.",
    icon: MessageSquareText,
    accent: "bg-agri-100 text-agri-700",
  },
  {
    to: "/leaf-analysis",
    title: "Leaf Photo Analysis",
    description: "Upload a crop leaf image for visible symptoms, possible causes, and safe next steps.",
    icon: Leaf,
    accent: "bg-emerald-100 text-emerald-700",
  },
  {
    to: "/schemes",
    title: "Government Schemes",
    description: "Filter schemes by state and check rule-based eligibility using your active farm details.",
    icon: Landmark,
    accent: "bg-harvest-100 text-harvest-600",
  },
  {
    to: "/farms",
    title: "Manage My Farms",
    description: "Add, edit, delete, or switch your active farm profile anytime.",
    icon: Tractor,
    accent: "bg-sky-100 text-sky-700",
  },
];

const DashboardPage = () => {
  const { user } = useAuth();
  const { farms, selectedFarm, isLoading } = useFarms();

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-agri-700 to-agri-600 p-6 text-white shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-agri-100">
          Dashboard
        </p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
          Namaste, {user?.name || "Farmer"}!
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-agri-100">
          Manage your farms, get source-backed crop advice, check leaf symptoms safely, and explore government schemes tailored to your farm.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/farms/new"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-agri-800 shadow-sm transition hover:bg-agri-50"
          >
            <Plus className="h-4 w-4" />
            Add a Farm
          </Link>
          <Link
            to="/advisory"
            className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-agri-800/40 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-agri-800/60"
          >
            Ask Crop Advisor
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Farm Stats */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="card flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-agri-100 text-agri-700">
            <Tractor className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">
              Total Farms
            </p>
            <p className="text-2xl font-bold text-stone-900">
              {isLoading ? "—" : farms.length}
            </p>
          </div>
        </div>

        <div className="card md:col-span-2">
          {isLoading ? (
            <LoadingSpinner label="Loading active farm..." />
          ) : selectedFarm ? (
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-agri-100 px-2.5 py-0.5 text-[11px] font-semibold text-agri-800">
                    Active Farm
                  </span>
                  <h2 className="text-lg font-bold text-stone-900">{selectedFarm.name}</h2>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600 sm:text-sm">
                  <span className="inline-flex items-center gap-1">
                    <Sprout className="h-3.5 w-3.5 text-agri-600" />
                    {selectedFarm.currentCrop}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-agri-600" />
                    {selectedFarm.village}, {selectedFarm.district}, {selectedFarm.state}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Layers className="h-3.5 w-3.5 text-agri-600" />
                    {selectedFarm.soilType} ({selectedFarm.area} {selectedFarm.areaUnit})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Droplets className="h-3.5 w-3.5 text-agri-600" />
                    {selectedFarm.irrigationType}
                  </span>
                </div>
              </div>
              <Link to="/farms" className="btn-secondary shrink-0 text-xs">
                Switch / Manage
              </Link>
            </div>
          ) : (
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-bold text-stone-900">No active farm yet</h2>
                <p className="mt-0.5 text-sm text-stone-600">
                  Add your first farm so crop advice and scheme checks can use your location, soil, and crop.
                </p>
              </div>
              <Link to="/farms/new" className="btn-primary shrink-0">
                <Plus className="h-4 w-4" />
                Add Farm
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Feature Shortcuts */}
      <section>
        <h2 className="mb-3 text-lg font-bold text-stone-900">Quick Actions</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SHORTCUTS.map(({ to, title, description, icon: Icon, accent }) => (
            <Link
              key={to}
              to={to}
              className="card group flex flex-col justify-between transition hover:-translate-y-0.5 hover:border-agri-300 hover:shadow-md"
            >
              <div>
                <div className={`mb-3 flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-stone-900 group-hover:text-agri-700">
                  {title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600">{description}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-agri-700">
                Open
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};

export default DashboardPage;
