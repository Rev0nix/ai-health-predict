import { getRiskBadgeClasses } from "../../utils/formatters";

export default function RiskGaugeCard({ prediction }) {
  if (!prediction) return null;
  const score = Math.min(100, Math.max(0, Number(prediction.risk_score || 0)));

  return (
    <div className="medical-card p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700">
            {prediction.model_name}
          </span>
          <h3 className="mt-0.5 text-base font-bold text-navy-900">
            {prediction.prediction_label}
          </h3>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${getRiskBadgeClasses(
            prediction.risk_category
          )}`}
        >
          {prediction.risk_category} Risk
        </span>
      </div>

      <div>
        <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5">
          <span>Statistical Risk Estimate</span>
          <span className="font-bold text-navy-900">{score.toFixed(1)}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              score < 33
                ? "bg-emerald-500"
                : score < 65
                ? "bg-amber-500"
                : "bg-rose-500"
            }`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      {prediction.key_indicators?.length > 0 && (
        <div className="grid grid-cols-2 gap-2 pt-1">
          {prediction.key_indicators.slice(0, 4).map((ind, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-100 bg-ice-50/80 px-3 py-2"
            >
              <p className="text-[11px] text-slate-500">{ind.name}</p>
              <p className="text-xs font-semibold text-navy-900">{ind.value}</p>
              <p className="text-[10px] font-medium text-teal-700">
                {ind.status}
              </p>
            </div>
          ))}
        </div>
      )}

      {prediction.wellness_suggestions?.length > 0 && (
        <div className="border-t border-slate-100 pt-3">
          <p className="text-xs font-semibold text-navy-800 mb-1.5">
            Wellness Suggestions
          </p>
          <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
            {prediction.wellness_suggestions.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {prediction.is_demo_mode && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800">
          Demo Mode Active: Trained Joblib artifact unavailable; showing heuristic fallback.
        </p>
      )}
    </div>
  );
}
