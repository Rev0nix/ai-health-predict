import { Activity } from "lucide-react";

export default function Logo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-sm">
        <Activity className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="block text-base font-bold tracking-tight text-navy-900">
            AI Health Predict
          </span>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-teal-600">
            Smart Healthcare Assistant
          </span>
        </div>
      )}
    </div>
  );
}
