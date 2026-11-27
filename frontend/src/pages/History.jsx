import { useCallback, useEffect, useState } from "react";
import { Calendar, Eye, History as HistoryIcon, Search, Trash2, X } from "lucide-react";
import { assessmentApi, historyApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import LoadingSkeleton from "../components/common/LoadingSkeleton";
import EmptyState from "../components/common/EmptyState";
import HealthTrendChart from "../components/charts/HealthTrendChart";
import RiskGaugeCard from "../components/charts/RiskGaugeCard";
import {
  extractApiError,
  formatDateTime,
  getRiskBadgeClasses,
} from "../utils/formatters";

export default function History() {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [assessments, setAssessments] = useState([]);
  const [trends, setTrends] = useState({ points: [] });
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selected, setSelected] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [aResp, tResp] = await Promise.all([
        assessmentApi.list(),
        historyApi.trends(),
      ]);
      setAssessments(aResp.data);
      setTrends(tResp.data);
    } catch (err) {
      addToast(extractApiError(err, "Failed to load history."), "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this health assessment permanently?")) return;
    try {
      await assessmentApi.remove(id);
      addToast("Assessment deleted.", "success");
      if (selected?.id === id) setSelected(null);
      loadData();
    } catch (err) {
      addToast(extractApiError(err, "Failed to delete record."), "error");
    }
  };

  const filtered = assessments.filter((a) => {
    const dt = new Date(a.created_at);
    if (startDate && dt < new Date(`${startDate}T00:00:00`)) return false;
    if (endDate && dt > new Date(`${endDate}T23:59:59`)) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const riskText = (a.predictions || [])
        .map((p) => `${p.risk_category} ${p.prediction_type}`)
        .join(" ")
        .toLowerCase();
      const hay = `${a.bmi_category} ${a.notes || ""} ${riskText}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            Health Assessment History
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review past screenings, filter by date or keyword, inspect vital
            trends, or remove records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="input-wrapper w-56">
            <Search className="input-icon" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search BMI, risk, notes..."
              className="input-field input-field-icon !h-10 !text-xs"
              aria-label="Search assessments"
            />
          </div>

          <div className="input-wrapper w-40">
            <Calendar className="input-icon" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="input-field input-field-icon !h-10 !text-xs"
              aria-label="Start date"
            />
          </div>
          <span className="text-slate-400">to</span>
          <div className="input-wrapper w-40">
            <Calendar className="input-icon" />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="input-field input-field-icon !h-10 !text-xs"
              aria-label="End date"
            />
          </div>
          {(searchQuery || startDate || endDate) && (
            <button
              onClick={() => {
                setSearchQuery("");
                setStartDate("");
                setEndDate("");
              }}
              className="btn-secondary !py-2 !px-3 !text-xs"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton lines={5} />
      ) : assessments.length === 0 ? (
        <EmptyState
          icon={HistoryIcon}
          title="No Health History Yet"
          description="Completed health assessments will appear here with BMI history, vitals, and risk trends."
        />
      ) : (
        <>
          {trends.points?.length > 0 && (
            <div className="medical-card p-6">
              <h2 className="mb-4 text-base font-bold text-navy-900">
                BMI & Health Measurement Trends
              </h2>
              <HealthTrendChart points={trends.points} />
            </div>
          )}

          <div className="medical-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-ice-50 text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Date & Time</th>
                    <th className="px-5 py-3 font-semibold">BMI</th>
                    <th className="px-5 py-3 font-semibold">BP</th>
                    <th className="px-5 py-3 font-semibold">Glucose</th>
                    <th className="px-5 py-3 font-semibold">Cholesterol</th>
                    <th className="px-5 py-3 font-semibold">General Risk</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((item) => {
                    const gp = item.predictions?.find(
                      (p) => p.prediction_type === "general"
                    );
                    return (
                      <tr key={item.id} className="hover:bg-ice-50/40">
                        <td className="px-5 py-3.5 font-medium text-navy-900">
                          {formatDateTime(item.created_at)}
                        </td>
                        <td className="px-5 py-3.5">
                          {item.bmi} ({item.bmi_category})
                        </td>
                        <td className="px-5 py-3.5">
                          {Math.round(item.systolic_bp)}/
                          {Math.round(item.diastolic_bp)} mmHg
                        </td>
                        <td className="px-5 py-3.5">
                          {item.blood_glucose} mg/dL
                        </td>
                        <td className="px-5 py-3.5">
                          {item.cholesterol} mg/dL
                        </td>
                        <td className="px-5 py-3.5">
                          {gp ? (
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getRiskBadgeClasses(
                                gp.risk_category
                              )}`}
                            >
                              {gp.risk_score.toFixed(1)}% · {gp.risk_category}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right space-x-2">
                          <button
                            onClick={() => setSelected(item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-navy-800 hover:bg-ice-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-bold text-navy-900">
                  Assessment #{selected.id} Details
                </h3>
                <p className="text-xs text-slate-500">
                  {formatDateTime(selected.created_at)}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
              <div className="rounded-xl bg-ice-50 p-3">
                <p className="text-slate-500">BMI</p>
                <p className="font-bold text-navy-900">
                  {selected.bmi} ({selected.bmi_category})
                </p>
              </div>
              <div className="rounded-xl bg-ice-50 p-3">
                <p className="text-slate-500">Blood Pressure</p>
                <p className="font-bold text-navy-900">
                  {Math.round(selected.systolic_bp)}/
                  {Math.round(selected.diastolic_bp)} mmHg
                </p>
              </div>
              <div className="rounded-xl bg-ice-50 p-3">
                <p className="text-slate-500">Blood Glucose</p>
                <p className="font-bold text-navy-900">
                  {selected.blood_glucose} mg/dL
                </p>
              </div>
              <div className="rounded-xl bg-ice-50 p-3">
                <p className="text-slate-500">Heart Rate</p>
                <p className="font-bold text-navy-900">
                  {selected.heart_rate} bpm
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {selected.predictions?.map((p) => (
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
        </div>
      )}
    </div>
  );
}
