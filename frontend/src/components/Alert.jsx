import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";

const STYLES = {
  error: {
    container: "border-red-200 bg-red-50 text-red-800",
    icon: AlertCircle,
  },
  success: {
    container: "border-agri-200 bg-agri-50 text-agri-800",
    icon: CheckCircle2,
  },
  warning: {
    container: "border-amber-200 bg-amber-50 text-amber-900",
    icon: AlertTriangle,
  },
  info: {
    container: "border-sky-200 bg-sky-50 text-sky-900",
    icon: Info,
  },
};

const Alert = ({ type = "info", title, message, children, className = "" }) => {
  if (!message && !children) return null;

  const style = STYLES[type] || STYLES.info;
  const Icon = style.icon;

  return (
    <div
      role={type === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${style.container} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-semibold">{title}</p>}
        {message && <p className="leading-relaxed">{message}</p>}
        {children}
      </div>
    </div>
  );
};

export default Alert;
