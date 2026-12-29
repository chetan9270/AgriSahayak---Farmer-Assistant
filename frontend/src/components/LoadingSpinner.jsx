import { Loader2 } from "lucide-react";

const LoadingSpinner = ({ label = "Loading...", fullPage = false }) => {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3 py-8 text-agri-700">
      <Loader2 className="h-7 w-7 animate-spin" />
      {label && <p className="text-sm font-medium text-stone-600">{label}</p>}
    </div>
  );

  if (fullPage) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f9f4]">
        {content}
      </div>
    );
  }

  return content;
};

export default LoadingSpinner;
