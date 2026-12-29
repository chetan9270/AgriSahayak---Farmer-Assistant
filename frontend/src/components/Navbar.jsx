import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Sprout,
  LayoutDashboard,
  Tractor,
  MessageSquareText,
  Leaf,
  Landmark,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useFarms } from "../context/FarmContext";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/farms", label: "My Farms", icon: Tractor },
  { to: "/advisory", label: "Crop Advisory", icon: MessageSquareText },
  { to: "/leaf-analysis", label: "Leaf Check", icon: Leaf },
  { to: "/schemes", label: "Schemes", icon: Landmark },
];

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { selectedFarm } = useFarms();
  const navigate = useNavigate();

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate("/login", { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-agri-100 text-agri-800"
        : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-agri-600 text-white shadow-sm">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold leading-none text-agri-900">
              AgriSahayak
            </span>
            <span className="block text-[11px] font-medium text-agri-600">
              Farmer Assistant
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={navLinkClass}>
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {selectedFarm && (
            <Link
              to="/farms"
              className="rounded-full border border-agri-200 bg-agri-50 px-3 py-1 text-xs font-medium text-agri-800 hover:bg-agri-100"
              title="Active farm used for advice and schemes"
            >
              Active: {selectedFarm.name}
            </Link>
          )}
          <div className="text-right">
            <p className="text-xs font-semibold text-stone-800">{user?.name}</p>
            <p className="text-[11px] text-stone-500">{user?.mobile}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center justify-center rounded-lg border border-stone-200 p-2 text-stone-700 hover:bg-stone-100 lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-stone-200 bg-white px-4 py-3 shadow-md lg:hidden">
          {selectedFarm && (
            <div className="mb-3 rounded-lg border border-agri-200 bg-agri-50 px-3 py-2 text-xs text-agri-800">
              Active farm: <span className="font-semibold">{selectedFarm.name}</span> (
              {selectedFarm.currentCrop})
            </div>
          )}
          <nav className="space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-3 flex items-center justify-between border-t border-stone-200 pt-3">
            <div>
              <p className="text-sm font-semibold text-stone-800">{user?.name}</p>
              <p className="text-xs text-stone-500">{user?.mobile}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="btn-secondary px-3 py-2 text-xs"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
