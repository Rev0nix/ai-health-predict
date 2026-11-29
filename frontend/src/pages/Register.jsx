import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Calendar, Lock, Mail, User } from "lucide-react";
import Logo from "../components/common/Logo";
import GoogleSignInButton from "../components/common/GoogleSignInButton";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import { extractApiError } from "../utils/formatters";

export default function Register() {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirm_password: "",
    age: "",
    gender: "",
    consent_given: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }
    if (!form.consent_given) {
      setError("Please review and accept the educational data storage consent.");
      return;
    }
    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        age: Number(form.age),
        gender: form.gender || null,
        consent_given: form.consent_given,
      });
      addToast("Account created successfully!", "success");
      navigate("/dashboard");
    } catch (err) {
      const msg = extractApiError(err, "Registration failed.");
      setError(msg);
      addToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-ice-100 via-white to-teal-50/40 flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-lg space-y-6">
        <div className="flex justify-center">
          <Link to="/">
            <Logo />
          </Link>
        </div>

        <div className="medical-card p-7 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-navy-900">Create Account</h1>
            <p className="mt-1 text-sm text-slate-500">
              Start tracking your health assessments and AI risk screening insights.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              <span>{error}</span>
              {error.toLowerCase().includes("already exists") && (
                <Link
                  to="/login"
                  className="ml-2 font-bold underline text-rose-800"
                >
                  Sign in instead
                </Link>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="reg-name"
                className="mb-1.5 block text-xs font-semibold text-navy-800"
              >
                Full Name
              </label>
              <div className="input-wrapper">
                <User className="input-icon" />
                <input
                  id="reg-name"
                  name="full_name"
                  type="text"
                  required
                  minLength={2}
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="Alex Rivera"
                  className="input-field input-field-icon"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="mb-1.5 block text-xs font-semibold text-navy-800"
              >
                Email Address
              </label>
              <div className="input-wrapper">
                <Mail className="input-icon" />
                <input
                  id="reg-email"
                  name="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange}
                  placeholder="alex@example.com"
                  className="input-field input-field-icon"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-password"
                  className="mb-1.5 block text-xs font-semibold text-navy-800"
                >
                  Password (min. 8 chars)
                </label>
                <div className="input-wrapper">
                  <Lock className="input-icon" />
                  <input
                    id="reg-password"
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Create password"
                    className="input-field input-field-icon"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="mb-1.5 block text-xs font-semibold text-navy-800"
                >
                  Confirm Password
                </label>
                <div className="input-wrapper">
                  <Lock className="input-icon" />
                  <input
                    id="reg-confirm-password"
                    name="confirm_password"
                    type="password"
                    required
                    minLength={8}
                    value={form.confirm_password}
                    onChange={handleChange}
                    placeholder="Confirm password"
                    className="input-field input-field-icon"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="reg-age"
                  className="mb-1.5 block text-xs font-semibold text-navy-800"
                >
                  Age
                </label>
                <div className="input-wrapper">
                  <Calendar className="input-icon" />
                  <input
                    id="reg-age"
                    name="age"
                    type="number"
                    required
                    min={13}
                    max={120}
                    value={form.age}
                    onChange={handleChange}
                    placeholder="28"
                    className="input-field input-field-icon"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="reg-gender"
                  className="mb-1.5 block text-xs font-semibold text-navy-800"
                >
                  Gender (Optional)
                </label>
                <select
                  id="reg-gender"
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  className="input-field"
                >
                  <option value="">Prefer not to say</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="non-binary">Non-binary</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-ice-50/60 p-3 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                name="consent_given"
                checked={form.consent_given}
                onChange={handleChange}
                className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              <span>
                I understand that AI Health Predict is an educational screening
                tool (not a medical device) and I consent to storing my health
                assessment data securely in my account.
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full !h-12"
            >
              {submitting ? "Creating Account..." : "Create Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <GoogleSignInButton text="signup_with" />

          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-teal-700 hover:underline"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
