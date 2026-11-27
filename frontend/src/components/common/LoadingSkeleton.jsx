export default function LoadingSkeleton({ lines = 4 }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="h-12 w-full rounded-xl bg-slate-200/70"
          style={{ opacity: Math.max(0.45, 1 - idx * 0.1) }}
        />
      ))}
    </div>
  );
}
