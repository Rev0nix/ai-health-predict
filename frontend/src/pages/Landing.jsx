import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Bot,
  BrainCircuit,
  Calculator,
  CheckCircle2,
  HeartPulse,
  Lock,
  Mail,
  Server,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import Logo from "../components/common/Logo";
import DisclaimerBanner from "../components/common/DisclaimerBanner";
import { getApiBaseUrl, setApiBaseUrl, setPreviewMode, systemApi } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";

export default function Landing() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [apiStatus, setApiStatus] = useState("checking");
  const [apiInput, setApiInput] = useState(getApiBaseUrl());
  const [showConfig, setShowConfig] = useState(false);

  const checkBackend = async () => {
    setApiStatus("checking");
    try {
      await systemApi.health();
      setPreviewMode(false);
      setApiStatus("online");
    } catch {
      setApiStatus("preview");
    }
  };

  useEffect(() => {
    checkBackend();
  }, []);

  const handleSaveApi = (e) => {
    e.preventDefault();
    setApiBaseUrl(apiInput);
    addToast("Backend API endpoint updated.", "success");
    setShowConfig(false);
    checkBackend();
  };

  const features = [
    {
      icon: BrainCircuit,
      title: "Trained Scikit-learn Pipelines",
      desc: "Models trained on public NIDDK Pima Diabetes, UCI Cleveland Heart, and Framingham Heart Study datasets with honest held-out metrics.",
    },
    {
      icon: HeartPulse,
      title: "Multi-Domain Risk Screening",
      desc: "Evaluate diabetes, cardiovascular, and general cardiometabolic statistical risk estimates alongside vital-sign reference checks.",
    },
    {
      icon: TrendingUp,
      title: "Longitudinal Health Trends",
      desc: "Track BMI, blood pressure, glucose, cholesterol, and risk scores over time using interactive Recharts visualizations.",
    },
    {
      icon: Bot,
      title: "Safety-First AI Assistant",
      desc: "Ask nutrition, exercise, and lifestyle questions with built-in emergency symptom detection and optional assessment context.",
    },
    {
      icon: Calculator,
      title: "Interactive BMI Screening",
      desc: "Instant BMI calculation with visual scale positioning and educational context clarifying screening limitations.",
    },
    {
      icon: ShieldCheck,
      title: "Privacy & JWT Security",
      desc: "Bcrypt password hashing, user-isolated SQLite records, explicit storage consent, and full account deletion control.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-ice-100/70 via-white to-ice-50 text-navy-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-teal-700 transition">
              How It Works
            </a>
            <a href="#features" className="hover:text-teal-700 transition">
              Features
            </a>
            <a href="#privacy" className="hover:text-teal-700 transition">
              Privacy & Security
            </a>
            <a href="#contact" className="hover:text-teal-700 transition">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowConfig((v) => !v)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-ice-50"
              title="Configure FastAPI Backend URL"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  apiStatus === "online"
                    ? "bg-emerald-500"
                    : apiStatus === "checking"
                    ? "bg-amber-400 animate-pulse"
                    : "bg-slate-400"
                }`}
              />
              API {apiStatus === "online" ? "Connected" : apiStatus === "checking" ? "Checking..." : "Preview Mode"}
            </button>

            {user ? (
              <Link to="/dashboard" className="btn-primary !py-2">
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-secondary !py-2">
                  Login
                </Link>
                <Link to="/register" className="btn-primary !py-2">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>

        {showConfig && (
          <div className="border-t border-slate-200 bg-ice-50 px-4 py-3">
            <form
              onSubmit={handleSaveApi}
              className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 text-xs"
            >
              <Server className="h-4 w-4 text-teal-600 shrink-0" />
              <span className="font-semibold text-navy-800">
                FastAPI Backend URL:
              </span>
              <input
                type="url"
                value={apiInput}
                onChange={(e) => setApiInput(e.target.value)}
                placeholder="http://localhost:8000"
                className="input-field !py-1.5 !w-64"
              />
              <button type="submit" className="btn-primary !py-1.5 !px-3 !text-xs">
                Save & Test
              </button>
              <span className="text-slate-500">
                Status: <strong>{apiStatus}</strong>
              </span>
            </form>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-4 pt-14 pb-16 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/90 px-3.5 py-1.5 text-xs font-semibold text-teal-800">
              <Activity className="h-3.5 w-3.5" />
              Preventive Health Intelligence Platform
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1]">
              Your Health. Smarter Predictions.{" "}
              <span className="bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
                Better Decisions.
              </span>
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              AI Health Predict combines FastAPI, SQLite, and real Scikit-learn
              machine learning models to analyze vital signs, generate transparent
              statistical health risk estimates, track longitudinal wellness
              trends, and provide safety-aware lifestyle guidance.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Link
                to={user ? "/assessment" : "/register"}
                className="btn-primary !px-6 !py-3 !text-sm"
              >
                Start Health Assessment
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/bmi-preview" className="btn-secondary !px-5 !py-3 !text-sm">
                <Calculator className="h-4 w-4 text-teal-600" />
                Try BMI Calculator
              </Link>
            </div>

            <DisclaimerBanner />
          </motion.div>

          {/* Right Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="glass-panel rounded-3xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                    System Architecture
                  </p>
                  <h2 className="text-lg font-bold text-navy-900">
                    End-to-End ML Screening Pipeline
                  </h2>
                </div>
                <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 border border-teal-200">
                  3 Live Models
                </span>
              </div>

              <div className="space-y-3">
                {[
                  {
                    name: "Diabetes Screening Model",
                    dataset: "Pima Indians Diabetes (768 records)",
                    algo: "Scikit-learn Pipeline + Median Imputation",
                  },
                  {
                    name: "Cardiovascular Risk Model",
                    dataset: "UCI Cleveland Heart Disease (303 records)",
                    algo: "Random Forest Classifier (ROC-AUC 0.96 full)",
                  },
                  {
                    name: "General Cardiometabolic Model",
                    dataset: "Framingham Heart Study (4,240 records)",
                    algo: "Balanced Logistic Regression Pipeline",
                  },
                ].map((m, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-slate-200/80 bg-white p-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold text-navy-900">{m.name}</p>
                      <CheckCircle2 className="h-4 w-4 text-teal-600" />
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{m.dataset}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-cyan-700">
                      {m.algo}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="bg-white py-16 px-4 sm:px-6 lg:px-8 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-600">
              How It Works
            </p>
            <h2 className="mt-1.5 text-2xl font-bold text-navy-900 sm:text-3xl">
              From vital measurements to actionable wellness insights
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-4">
            {[
              {
                step: "01",
                title: "Create Secure Profile",
                desc: "Register with bcrypt-hashed credentials and review explicit data-storage consent.",
              },
              {
                step: "02",
                title: "Enter Health Indicators",
                desc: "Submit height, weight, blood pressure, glucose, cholesterol, heart rate, and lifestyle habits.",
              },
              {
                step: "03",
                title: "ML Risk Analysis",
                desc: "FastAPI validates inputs, calculates BMI, and runs trained Joblib Scikit-learn models.",
              },
              {
                step: "04",
                title: "Track & Learn",
                desc: "View longitudinal charts, review wellness indicators, and consult the safety-checked AI assistant.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/80 bg-ice-50/50 p-6"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-600 text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-navy-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features & Benefits */}
      <section id="features" className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Key Features & Benefits
            </p>
            <h2 className="mt-1.5 text-2xl font-bold text-navy-900 sm:text-3xl">
              Built like a real healthcare technology platform
            </h2>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="medical-card p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-teal-50 to-cyan-100 text-teal-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-navy-900">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Privacy & Security */}
      <section id="privacy" className="bg-navy-900 py-16 px-4 text-white sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-teal-500/20 px-3.5 py-1 text-xs font-semibold text-teal-300">
              <Lock className="h-3.5 w-3.5" />
              Privacy & Responsible AI Design
            </div>
            <h2 className="text-2xl font-bold sm:text-3xl">
              Transparent, Consent-Driven Health Data Handling
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              AI Health Predict is an educational preventive health-support
              platform, not a clinically validated medical device. Every user
              controls their own records, consent preferences, and account
              deletion.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {[
              "Bcrypt password hashing (no plain-text storage)",
              "JWT Bearer authentication & per-user record isolation",
              "Explicit user consent required before saving assessments",
              "One-click assessment & account deletion anytime",
            ].map((point) => (
              <div
                key={point}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-slate-200"
              >
                <CheckCircle2 className="mb-2 h-4 w-4 text-teal-400" />
                {point}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact & Footer */}
      <footer id="contact" className="bg-white border-t border-slate-200 py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <Logo />
            <p className="mt-2 max-w-md text-xs text-slate-500">
              BE ISE Academic Project — Full-Stack React, FastAPI, SQLite, and
              Scikit-learn Smart Healthcare Assistant System.
            </p>
          </div>
          <div className="space-y-1.5 text-xs text-slate-600">
            <p className="flex items-center gap-2 font-semibold text-navy-900">
              <Mail className="h-4 w-4 text-teal-600" />
              Contact & Support
            </p>
            <p>Project Maintainer: Revanth H M</p>
            <p>Email: revanthhmgowda@gmail.com</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
