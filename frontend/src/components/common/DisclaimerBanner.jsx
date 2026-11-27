import { Info } from "lucide-react";

export default function DisclaimerBanner({ text }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-cyan-200/80 bg-cyan-50/70 px-4 py-3 text-xs text-navy-800">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
      <p className="leading-relaxed">
        {text ||
          "Educational Screening Notice: Predictions represent statistical risk estimates derived from public research datasets. They do not constitute a medical diagnosis or replace professional healthcare advice."}
      </p>
    </div>
  );
}
