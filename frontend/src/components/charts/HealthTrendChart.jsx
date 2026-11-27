import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatShortDate } from "../../utils/formatters";

export default function HealthTrendChart({ points = [] }) {
  const data = points.map((p) => ({
    date: formatShortDate(p.recorded_at),
    bmi: p.bmi,
    risk: p.general_risk_score,
    systolic: p.systolic_bp,
    glucose: p.blood_glucose,
  }));

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748B" }} />
          <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
          <Tooltip
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid #E2E8F0",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Line
            type="monotone"
            dataKey="risk"
            name="Risk Score (%)"
            stroke="#0D9488"
            strokeWidth={2.5}
            dot={{ r: 3.5 }}
          />
          <Line
            type="monotone"
            dataKey="systolic"
            name="Systolic BP"
            stroke="#0284C7"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="glucose"
            name="Glucose (mg/dL)"
            stroke="#6366F1"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="bmi"
            name="BMI"
            stroke="#F59E0B"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
