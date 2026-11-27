import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  BrainCircuit,
  ClipboardList,
  ShieldCheck,
  Users,
} from "lucide-react";
import { adminApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import StatCard from "../components/common/StatCard";
import LoadingSkeleton from "../components/common/LoadingSkeleton";
import DisclaimerBanner from "../components/common/DisclaimerBanner";
import { extractApiError, formatDateTime } from "../utils/formatters";

export default function Admin() {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await adminApi.dashboard();
      setData(resp.data);
    } catch (err) {
      addToast(extractApiError(err, "Failed to load admin console."), "error");
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const toggleUserActive = async (u) => {
    try {
      await adminApi.updateUser(u.id, { is_active: !u.is_active });
      addToast(
        `User ${u.full_name} ${u.is_active ? "deactivated" : "activated"}.`,
        "success"
      );
      loadAdmin();
    } catch (err) {
      addToast(extractApiError(err), "error");
    }
  };

  if (loading) return <LoadingSkeleton lines={6} />;
  if (!data) return null;

  const models = data.model_metrics?.models || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">
          Admin & ML Evaluation Console
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Operational telemetry, Scikit-learn evaluation metrics, and account
          management.
        </p>
      </div>

      <DisclaimerBanner text={data.disclaimer} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Registered Users"
          value={data.total_users}
          subtitle={`${data.active_users} active accounts`}
          icon={Users}
          accent="teal"
        />
        <StatCard
          title="Total Assessments"
          value={data.total_assessments}
          subtitle="Completed health screenings"
          icon={ClipboardList}
          accent="cyan"
        />
        <StatCard
          title="ML Predictions"
          value={data.total_predictions}
          subtitle={`${Object.keys(models).length} trained pipelines`}
          icon={BrainCircuit}
          accent="navy"
        />
        <StatCard
          title="System Health"
          value={data.system_status.toUpperCase()}
          subtitle={`Chat logs: ${data.total_chat_messages}`}
          icon={Activity}
          accent="teal"
        />
      </div>

      {/* ML Evaluation Metrics Table */}
      <div className="medical-card overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-navy-900">
            ML Model Evaluation Metrics (Held-Out 20% Test Splits)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {data.model_metrics?.note}
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-ice-50 text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3 font-semibold">Module / Dataset</th>
                <th className="px-5 py-3 font-semibold">Selected Model</th>
                <th className="px-5 py-3 font-semibold">Samples</th>
                <th className="px-5 py-3 font-semibold">Accuracy</th>
                <th className="px-5 py-3 font-semibold">Precision</th>
                <th className="px-5 py-3 font-semibold">Recall</th>
                <th className="px-5 py-3 font-semibold">F1-Score</th>
                <th className="px-5 py-3 font-semibold">ROC-AUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {Object.entries(models).map(([key, m]) => (
                <tr key={key} className="hover:bg-ice-50/40">
                  <td className="px-5 py-3.5 font-semibold text-navy-900">
                    {m.dataset}
                  </td>
                  <td className="px-5 py-3.5 text-teal-700 font-medium">
                    {m.selected_algorithm}
                  </td>
                  <td className="px-5 py-3.5">
                    {m.total_samples} ({m.train_samples}/{m.test_samples})
                  </td>
                  <td className="px-5 py-3.5">
                    {(m.selected_metrics.accuracy * 100).toFixed(1)}%
                  </td>
                  <td className="px-5 py-3.5">
                    {(m.selected_metrics.precision * 100).toFixed(1)}%
                  </td>
                  <td className="px-5 py-3.5">
                    {(m.selected_metrics.recall * 100).toFixed(1)}%
                  </td>
                  <td className="px-5 py-3.5">
                    {(m.selected_metrics.f1_score * 100).toFixed(1)}%
                  </td>
                  <td className="px-5 py-3.5 font-bold text-navy-900">
                    {m.selected_metrics.roc_auc.toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Management & De-identified Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="medical-card overflow-hidden lg:col-span-7">
          <div className="border-b border-slate-100 px-6 py-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-600" />
            <h2 className="text-base font-bold text-navy-900">
              User Account Management
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-ice-50 text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3 font-semibold">User</th>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Assessments</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-navy-900">{u.full_name}</p>
                      <p className="text-[11px] text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-5 py-3 uppercase text-[11px] font-semibold">
                      {u.role}
                    </td>
                    <td className="px-5 py-3">{u.assessment_count}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          u.is_active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {u.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        onClick={() => toggleUserActive(u)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-navy-800 hover:bg-ice-50"
                      >
                        {u.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="medical-card p-6 space-y-4 lg:col-span-5">
          <h2 className="text-base font-bold text-navy-900">
            Recent De-Identified Activity
          </h2>
          {data.recent_activity.length === 0 ? (
            <p className="text-xs text-slate-500">No recent activity logged.</p>
          ) : (
            <div className="space-y-3">
              {data.recent_activity.map((act, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-100 bg-ice-50/60 p-3 text-xs"
                >
                  <div className="flex justify-between font-semibold text-navy-900">
                    <span>{act.event_type}</span>
                    <span className="text-teal-700">{act.reference}</span>
                  </div>
                  <p className="mt-0.5 text-slate-600">{act.detail}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {formatDateTime(act.timestamp)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
