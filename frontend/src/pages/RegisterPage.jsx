import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Sprout, ArrowRight } from "lucide-react";
import { registerSendOtp } from "../api/authApi";
import { getApiErrorMessage, getApiFieldErrors } from "../api/client";
import { useAuth } from "../context/AuthContext";
import Alert from "../components/Alert";

const RegisterPage = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", mobile: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = "Enter your full name (at least 2 characters).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      errs.email = "Enter a valid email address.";
    }
    const digits = form.mobile.replace(/[\s\-()]/g, "").replace(/^\+?91/, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      errs.mobile = "Enter a valid 10-digit Indian mobile number.";
    }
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

    setSubmitting(true);
    try {
      const res = await registerSendOtp({
        name: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
      });

      navigate("/verify-otp", {
        state: {
          purpose: "register",
          mobile: res.data.mobile,
          maskedMobile: res.data.maskedMobile,
          cooldownSeconds: res.data.cooldownSeconds || 60,
          registrationPayload: {
            name: form.name.trim(),
            email: form.email.trim(),
            mobile: form.mobile.trim(),
          },
        },
      });
    } catch (err) {
      setFieldErrors(getApiFieldErrors(err));
      setError(getApiErrorMessage(err, "Unable to send OTP. Please try again."));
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
          <h1 className="text-2xl font-bold text-agri-900">Create your AgriSahayak account</h1>
          <p className="mt-1 text-sm text-stone-600">
            Verify your mobile number via SMS OTP before your account is created.
          </p>
        </div>

        <div className="card">
          <Alert type="error" message={error} className="mb-4" />

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="name" className="label-text">Full Name</label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="e.g., Ramesh Patil"
                value={form.name}
                onChange={handleChange}
                className="input-field"
              />
              {fieldErrors.name && <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="email" className="label-text">Email Address</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="e.g., ramesh@example.com"
                value={form.email}
                onChange={handleChange}
                className="input-field"
              />
              {fieldErrors.email && <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>}
            </div>

            <div>
              <label htmlFor="mobile" className="label-text">Mobile Number (India)</label>
              <div className="flex">
                <span className="inline-flex items-center rounded-l-lg border border-r-0 border-stone-300 bg-stone-100 px-3 text-sm font-medium text-stone-600">
                  +91
                </span>
                <input
                  id="mobile"
                  name="mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="9876543210"
                  maxLength={10}
                  value={form.mobile}
                  onChange={handleChange}
                  className="input-field rounded-l-none"
                />
              </div>
              {fieldErrors.mobile && <p className="mt-1 text-xs text-red-600">{fieldErrors.mobile}</p>}
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? "Sending OTP..." : "Send OTP & Continue"}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-stone-600">
            Already registered?{" "}
            <Link to="/login" className="font-semibold text-agri-700 hover:underline">
              Log in with OTP
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
