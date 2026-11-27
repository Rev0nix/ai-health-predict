export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = "teal",
}) {
  const accentMap = {
    teal: "bg-teal-50 text-teal-600",
    cyan: "bg-cyan-50 text-cyan-600",
    navy: "bg-ice-100 text-navy-700",
    amber: "bg-amber-50 text-amber-600",
  };

  return (
    <div className="medical-card p-5 transition hover:border-teal-200">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-navy-900">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              accentMap[accent] || accentMap.teal
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
