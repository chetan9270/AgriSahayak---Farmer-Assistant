import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowLeft, RefreshCw } from "lucide-react";
import {
  loginSendOtp,
  loginVerifyOtp,
  registerSendOtp,
  registerVerifyOtp,
} from "../api/authApi";
import { getApiErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import Alert from "../components/Alert";

const VerifyOtpPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, saveSession } = useAuth();

  const state = location.state || {};
  const purpose = state.purpose; // "register" | "login"
  const mobile = state.mobile;
  const maskedMobile = state.maskedMobile || mobile;
  const registrationPayload = state.registrationPayload;

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(state.cooldownSeconds || 0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!purpose || !mobile) {
    return <Navigate to="/login" replace />;
  }

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");

    const cleanOtp = otp.trim();
    if (!/^\d{4,8}$/.test(cleanOtp)) {
      setError("Enter a valid numeric OTP code (4 to 8 digits).");
      return;
    }

    setVerifying(true);
    try {
      const res =
        purpose === "register"
          ? await registerVerifyOtp({ mobile, otp: cleanOtp })
          : await loginVerifyOtp({ mobile, otp: cleanOtp });

      saveSession(res.data.token, res.data.user);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "OTP verification failed."));
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError("");
    setInfo("");
    setResending(true);

    try {
      const res =
        purpose === "register" && registrationPayload
          ? await registerSendOtp(registrationPayload)
          : await loginSendOtp({ mobile });

      setCooldown(res.data.cooldownSeconds || 60);
      setInfo(`A new OTP has been sent to ${maskedMobile}.`);
    } catch (err) {
      setError(getApiErrorMessage(err, "Could not resend OTP."));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-agri-50 via-[#f6f9f4] to-harvest-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-agri-600 text-white shadow-md">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-agri-900">Verify Mobile OTP</h1>
          <p className="mt-1 text-sm text-stone-600">
            Enter the code sent via SMS to <span className="font-semibold">{maskedMobile}</span>
          </p>
        </div>

        <div className="card space-y-4">
          <Alert type="error" message={error} />
          <Alert type="success" message={info} />

          <form onSubmit={handleVerify} className="space-y-4" noValidate>
            <div>
              <label htmlFor="otp" className="label-text">One-Time Password (OTP)</label>
              <input
                id="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter OTP"
                maxLength={8}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="input-field text-center text-lg font-semibold tracking-[0.35em]"
              />
            </div>

            <button type="submit" disabled={verifying} className="btn-primary w-full">
              {verifying
                ? "Verifying..."
                : purpose === "register"
                  ? "Verify & Create Account"
                  : "Verify & Log In"}
            </button>
          </form>

          <div className="flex items-center justify-between border-t border-stone-200 pt-4 text-sm">
            <Link
              to={purpose === "register" ? "/register" : "/login"}
              className="inline-flex items-center gap-1 text-stone-600 hover:text-stone-900"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Link>

            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0 || resending}
              className="inline-flex items-center gap-1.5 font-semibold text-agri-700 disabled:text-stone-400"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
              {cooldown > 0 ? `Resend in ${cooldown}s` : resending ? "Sending..." : "Resend OTP"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyOtpPage;
