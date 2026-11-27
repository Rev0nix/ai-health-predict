import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  ClipboardCheck,
  HeartPulse,
  Scale,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { assessmentApi, historyApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import StatCard from "../components/common/StatCard";
import LoadingSkeleton from "../components/common/LoadingSkeleton";
import EmptyState from "../components/common/EmptyState";
import DisclaimerBanner from "../components/common/DisclaimerBanner";
import HealthTrendChart from "../components/charts/HealthTrendChart";
import {
  extractApiError,
  formatDateTime,
  getRiskBadgeClasses,
} from "../utils/formatters";

export default function Dashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [assessments, setAssessments] = useState([]);
  const [trends, setTrends] = useState({ total_assessments: 0, points: [] });

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      try {
        const [aResp, tResp] = await Promise.all([
          assessmentApi.list(),
          historyApi.trends(),
        ]);
        if (!active) return;
        setAssessments(aResp.data);
        setTrends(tResp.data);
      } catch (err) {
        if (active) addToast(extractApiError(err, "Failed to load dashboard data."), "error");
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, [addToast]);

  const latest = assessments[0] || null;
  const generalPred = latest?.predictions?.find(
    (p) => p.prediction_type === "general"
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="medical-card bg-gradient-to-r from-navy-900 via-navy-800 to-teal-900 p-6 text-white border-0">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Personal Health Overview
            </p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              Welcome back, {user?.full_name}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              Monitor your vital indicators, statistical risk profiles, and
              preventive wellness progress.
            </p>
          </div>
          <Link
            to="/assessment"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-400 transition shrink-0"
          >
            Quick Health Assessment
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton lines={5} />
      ) : (
        <>
          {/* Stat Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Assessments"
              value={assessments.length}
              subtitle="Saved health screenings"
              icon={ClipboardCheck}
              accent="teal"
            />
            <StatCard
              title="Latest BMI"
              value={latest ? `${latest.bmi}` : "—"}
              subtitle={latest ? latest.bmi_category : "No assessment yet"}
              icon={Scale}
              accent="cyan"
            />
            <StatCard
              title="General Risk Score"
              value={
                generalPred ? `${generalPred.risk_score.toFixed(1)}%` : "—"
              }
              subtitle={
                generalPred
                  ? `${generalPred.risk_category} Risk Tier`
                  : "Complete an assessment"
              }
              icon={HeartPulse}
              accent="amber"
            />
            <StatCard
              title="Latest Blood Pressure"
              value={
                latest
                  ? `${Math.round(latest.systolic_bp)}/${Math.round(
                      latest.diastolic_bp
                    )}`
                  : "—"
              }
              subtitle={
                latest ? `Glucose: ${latest.blood_glucose} mg/dL` : "mmHg"
              }
              icon={Activity}
              accent="navy"
            />
          </div>

          {!latest ? (
            <EmptyState
              icon={Sparkles}
              title="No Health Assessments Yet"
              description="Submit your first vital-sign screening to unlock personalized statistical risk insights, BMI tracking, and longitudinal charts."
              action={
                <Link to="/assessment" className="btn-primary">
                  Run Your First Assessment
                  <ArrowRight className="h-4 w-4" />
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Trend Chart */}
              <div className="medical-card p-6 lg:col-span-7">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-navy-900">
                      Health Trend Analytics
                    </h2>
                    <p className="text-xs text-slate-500">
                      Historical progression across assessments
                    </p>
                  </div>
                  <Link
                    to="/history"
                    className="text-xs font-semibold text-teal-700 hover:underline"
                  >
                    View Full History
                  </Link>
                </div>
                <HealthTrendChart points={trends.points} />
              </div>

              {/* Latest Predictions & Recommendations */}
              <div className="medical-card p-6 lg:col-span-5 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold text-navy-900">
                      Latest Risk Summary
                    </h2>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(latest.created_at)}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {latest.predictions.map((pred) => (
                    <div
                      key={pred.id}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-ice-50/70 px-4 py-3"
                    >
                      <div>
                        <p className="text-xs font-bold text-navy-900 capitalize">
                          {pred.prediction_type.replace("_", " ")} Risk
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {pred.model_name}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getRiskBadgeClasses(
                            pred.risk_category
                          )}`}
                        >
                          {pred.risk_score.toFixed(1)}% · {pred.risk_category}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {generalPred?.recommendations?.length > 0 && (
                  <div className="border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-teal-700 mb-2">
                      Personalized Wellness Recommendations
                    </h3>
                    <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                      {generalPred.recommendations.map((rec, i) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Recent History Table */}
          {assessments.length > 0 && (
            <div className="medical-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <h2 className="text-base font-bold text-navy-900">
                  Recent Health Assessments
                </h2>
                <Link
                  to="/history"
                  className="text-xs font-semibold text-teal-700 hover:underline"
                >
                  Manage All
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-ice-50 text-slate-500 uppercase">
                    <tr>
                      <th className="px-6 py-3 font-semibold">Date</th>
                      <th className="px-6 py-3 font-semibold">BMI</th>
                      <th className="px-6 py-3 font-semibold">BP (mmHg)</th>
                      <th className="px-6 py-3 font-semibold">Glucose</th>
                      <th className="px-6 py-3 font-semibold">Cholesterol</th>
                      <th className="px-6 py-3 font-semibold">General Risk</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {assessments.slice(0, 5).map((item) => {
                      const gp = item.predictions?.find(
                        (p) => p.prediction_type === "general"
                      );
                      return (
                        <tr key={item.id} className="hover:bg-ice-50/40">
                          <td className="px-6 py-3.5 font-medium text-navy-900">
                            {formatDateTime(item.created_at)}
                          </td>
                          <td className="px-6 py-3.5">
                            {item.bmi} ({item.bmi_category})
                          </td>
                          <td className="px-6 py-3.5">
                            {Math.round(item.systolic_bp)}/
                            {Math.round(item.diastolic_bp)}
                          </td>
                          <td className="px-6 py-3.5">
                            {item.blood_glucose} mg/dL
                          </td>
                          <td className="px-6 py-3.5">
                            {item.cholesterol} mg/dL
                          </td>
                          <td className="px-6 py-3.5">
                            {gp ? (
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getRiskBadgeClasses(
                                  gp.risk_category
                                )}`}
                              >
                                {gp.risk_category} ({gp.risk_score.toFixed(1)}%)
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <DisclaimerBanner />
        </>
      )}
    </div>
  );
}
