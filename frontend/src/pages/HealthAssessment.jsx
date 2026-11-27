import { useState } from "react";
import { ClipboardPlus, Sparkles } from "lucide-react";
import { assessmentApi } from "../services/api";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import VitalInputField from "../components/forms/VitalInputField";
import RiskGaugeCard from "../components/charts/RiskGaugeCard";
import DisclaimerBanner from "../components/common/DisclaimerBanner";
import { extractApiError, formatDateTime } from "../utils/formatters";

export default function HealthAssessment() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [form, setForm] = useState({
    age: user?.age || 32,
    biological_sex:
      user?.gender === "male" || user?.gender === "female"
        ? user.gender
        : "unspecified",
    height_cm: 172,
    weight_kg: 72,
    systolic_bp: 118,
    diastolic_bp: 78,
    heart_rate: 72,
    blood_glucose: 94,
    cholesterol: 185,
    body_temperature: 36.8,
    physical_activity_level: "moderate",
    smoking_status: "never",
    family_history: false,
    consent_given: true,
    notes: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.consent_given) {
      addToast("Consent is required to store your assessment.", "error");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        age: Number(form.age),
        height_cm: Number(form.height_cm),
        weight_kg: Number(form.weight_kg),
        systolic_bp: Number(form.systolic_bp),
        diastolic_bp: Number(form.diastolic_bp),
        heart_rate: Number(form.heart_rate),
        blood_glucose: Number(form.blood_glucose),
        cholesterol: Number(form.cholesterol),
        body_temperature: Number(form.body_temperature),
      };
      const { data } = await assessmentApi.create(payload);
      setResult(data);
      addToast("Health assessment completed and saved.", "success");
    } catch (err) {
      addToast(extractApiError(err, "Assessment submission failed."), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">
          AI Health Assessment
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Submit vital measurements and lifestyle indicators to compute BMI and
          run multi-model statistical risk screening.
        </p>
      </div>

      <DisclaimerBanner />

      <form onSubmit={handleSubmit} className="medical-card p-6 space-y-6">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-teal-700 mb-4">
            Personal Information
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <VitalInputField
              label="Age"
              name="age"
              value={form.age}
              onChange={handleChange}
              min={13}
              max={120}
              unit="years"
            />
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                Biological Sex (Optional)
              </label>
              <select
                name="biological_sex"
                value={form.biological_sex}
                onChange={handleChange}
                className="input-field"
              >
                <option value="unspecified">Unspecified</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>
            <VitalInputField
              label="Height"
              name="height_cm"
              value={form.height_cm}
              onChange={handleChange}
              min={80}
              max={250}
              unit="cm"
            />
            <VitalInputField
              label="Weight"
              name="weight_kg"
              value={form.weight_kg}
              onChange={handleChange}
              min={20}
              max={350}
              unit="kg"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-teal-700 mb-4">
            Vital & Clinical Indicators
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <VitalInputField
              label="Systolic Blood Pressure"
              name="systolic_bp"
              value={form.systolic_bp}
              onChange={handleChange}
              min={60}
              max={260}
              unit="mmHg"
            />
            <VitalInputField
              label="Diastolic Blood Pressure"
              name="diastolic_bp"
              value={form.diastolic_bp}
              onChange={handleChange}
              min={40}
              max={160}
              unit="mmHg"
            />
            <VitalInputField
              label="Resting Heart Rate"
              name="heart_rate"
              value={form.heart_rate}
              onChange={handleChange}
              min={30}
              max={220}
              unit="bpm"
            />
            <VitalInputField
              label="Blood Glucose"
              name="blood_glucose"
              value={form.blood_glucose}
              onChange={handleChange}
              min={40}
              max={600}
              unit="mg/dL"
            />
            <VitalInputField
              label="Total Cholesterol"
              name="cholesterol"
              value={form.cholesterol}
              onChange={handleChange}
              min={80}
              max={600}
              unit="mg/dL"
            />
            <VitalInputField
              label="Body Temperature"
              name="body_temperature"
              value={form.body_temperature}
              onChange={handleChange}
              min={33}
              max={43}
              step="0.1"
              unit="°C"
            />
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                Physical Activity Level
              </label>
              <select
                name="physical_activity_level"
                value={form.physical_activity_level}
                onChange={handleChange}
                className="input-field"
              >
                <option value="sedentary">Sedentary</option>
                <option value="light">Light (1–2 days/week)</option>
                <option value="moderate">Moderate (3–4 days/week)</option>
                <option value="vigorous">Vigorous (5+ days/week)</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                Smoking Status
              </label>
              <select
                name="smoking_status"
                value={form.smoking_status}
                onChange={handleChange}
                className="input-field"
              >
                <option value="never">Never smoked</option>
                <option value="former">Former smoker</option>
                <option value="current">Current smoker</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2.5 text-xs font-semibold text-navy-800 cursor-pointer">
                <input
                  type="checkbox"
                  name="family_history"
                  checked={form.family_history}
                  onChange={handleChange}
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                Family history of diabetes / heart conditions
              </label>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy-800">
              Notes (Optional)
            </label>
            <textarea
              name="notes"
              rows={2}
              value={form.notes}
              onChange={handleChange}
              placeholder="Fasting status, morning measurement, recent exercise..."
              className="input-field"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-ice-50/70 p-3.5 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              name="consent_given"
              checked={form.consent_given}
              onChange={handleChange}
              className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>
              I consent to storing this health assessment in my account and
              understand that results are statistical screening estimates, not a
              medical diagnosis.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary !px-6 !py-3"
          >
            <ClipboardPlus className="h-4 w-4" />
            {submitting
              ? "Running AI Models..."
              : "Analyze Health & Save Assessment"}
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-5">
          <div className="medical-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Assessment Summary #{result.id}
                </span>
                <h2 className="mt-1 text-xl font-bold text-navy-900">
                  Calculated BMI: {result.bmi} kg/m² ({result.bmi_category})
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Recorded: {formatDateTime(result.created_at)}
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {result.predictions.map((p) => (
              <RiskGaugeCard
                key={p.id}
                prediction={{
                  ...p,
                  key_indicators: p.indicators,
                  wellness_suggestions: p.recommendations,
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
