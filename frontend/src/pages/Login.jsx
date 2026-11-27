import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Lock, Mail, Server } from "lucide-react";
import Logo from "../components/common/Logo";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import { extractApiError } from "../utils/formatters";
import { getApiBaseUrl, setApiBaseUrl } from "../services/api";

export default function Login() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showApiBox, setShowApiBox] = useState(false);
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login({ email, password });
      addToast(`Welcome back, ${user.full_name}!`, "success");
      navigate(user.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      const msg = extractApiError(err, "Invalid credentials.");
      setError(msg);
      addToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-ice-100 via-white to-teal-50/40 flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link to="/">
            <Logo />
          </Link>
        </div>

        <div className="medical-card p-7 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-navy-900">Sign In</h1>
            <p className="mt-1 text-sm text-slate-500">
              Access your personal health dashboard and ML screening tools.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="input-field pl-10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full !py-3"
            >
              {submitting ? "Signing in..." : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-teal-700 hover:underline"
            >
              Create Account
            </Link>
          </div>

          <div className="mt-3 text-center">
            <button
              type="button"
              onClick={() => setShowApiBox((v) => !v)}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400 hover:text-teal-700"
            >
              <Server className="h-3 w-3" />
              Backend URL: {getApiBaseUrl()}
            </button>
            {showApiBox && (
              <div className="mt-2 flex gap-2">
                <input
                  type="url"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  className="input-field !py-1.5 !text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    setApiBaseUrl(apiUrl);
                    addToast("Backend URL saved.", "info");
                    setShowApiBox(false);
                  }}
                  className="btn-secondary !py-1.5 !px-3 !text-xs"
                >
                  Save
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
