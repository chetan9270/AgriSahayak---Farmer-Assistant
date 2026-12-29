import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Sprout, ArrowRight } from "lucide-react";
import { loginSendOtp } from "../api/authApi";
import { getApiErrorMessage, getApiFieldErrors } from "../api/client";
import { useAuth } from "../context/AuthContext";
import Alert from "../components/Alert";

const LoginPage = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [mobile, setMobile] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldError("");

    const digits = mobile.replace(/[\s\-()]/g, "").replace(/^\+?91/, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setFieldError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginSendOtp({ mobile: digits });
      navigate("/verify-otp", {
        state: {
          purpose: "login",
          mobile: res.data.mobile,
          maskedMobile: res.data.maskedMobile,
          cooldownSeconds: res.data.cooldownSeconds || 60,
        },
      });
    } catch (err) {
      const fields = getApiFieldErrors(err);
      if (fields.mobile) setFieldError(fields.mobile);
      setError(getApiErrorMessage(err, "Unable to send login OTP."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-agri-50 via-[#f6f9f4] to-harvest-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-agri-600 text-white shadow-md">
            <Sprout className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-agri-900">Welcome back to AgriSahayak</h1>
          <p className="mt-1 text-sm text-stone-600">
            Enter your registered mobile number to receive a login OTP.
          </p>
        </div>

        <div className="card">
          <Alert type="error" message={error} className="mb-4" />

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="mobile" className="label-text">Mobile Number (India)</label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-lg border border-r-0 border-stone-300 bg-stone-100 px-3 text-sm font-medium text-stone-600">
                  +91
                </span>
                <input
                  id="mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="9876543210"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value);
                    setFieldError("");
                  }}
                  className="input-field rounded-l-none"
                />
              </div>
              {fieldError && <p className="mt-1 text-xs text-red-600">{fieldError}</p>}
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? "Sending OTP..." : "Send Login OTP"}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-stone-600">
            New to AgriSahayak?{" "}
            <Link to="/register" className="font-semibold text-agri-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
