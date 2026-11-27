import { useMemo, useState } from "react";
import { Calculator, Info, Scale } from "lucide-react";
import DisclaimerBanner from "../components/common/DisclaimerBanner";

export default function BMI() {
  const [heightCm, setHeightCm] = useState(170);
  const [weightKg, setWeightKg] = useState(68);

  const result = useMemo(() => {
    const h = Number(heightCm) / 100;
    const w = Number(weightKg);
    if (!h || h <= 0 || !w || w <= 0) return null;
    const bmi = Number((w / (h * h)).toFixed(2));
    let category = "Normal weight";
    let color = "text-emerald-700 bg-emerald-50 border-emerald-200";
    let tip =
      "Your BMI falls in the standard 18.5–24.9 screening range. Maintain regular movement, balanced meals, and routine preventive check-ups.";

    if (bmi < 18.5) {
      category = "Underweight";
      color = "text-cyan-700 bg-cyan-50 border-cyan-200";
      tip =
        "BMI is below 18.5. Consider nutrient-dense meals with sufficient protein and healthy fats, and consult a healthcare professional if weight loss was unintentional.";
    } else if (bmi >= 25 && bmi < 30) {
      category = "Overweight";
      color = "text-amber-700 bg-amber-50 border-amber-200";
      tip =
        "BMI is between 25.0 and 29.9. Gradual habits such as daily walking, fiber-rich nutrition, and consistent sleep can support healthy metabolic balance.";
    } else if (bmi >= 30) {
      category = "Obesity";
      color = "text-rose-700 bg-rose-50 border-rose-200";
      tip =
        "BMI is 30.0 or higher. Sustainable lifestyle adjustments and personalized guidance from a qualified clinician can help reduce long-term cardiometabolic strain.";
    }

    // Map BMI [12..42] onto [0..100]% bar position
    const markerPct = Math.min(98, Math.max(2, ((bmi - 12) / 30) * 100));
    return { bmi, category, color, tip, markerPct };
  }, [heightCm, weightKg]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">
          Interactive BMI Calculator
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Compute Body Mass Index using BMI = Weight (kg) / Height (m)².
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="medical-card p-6 space-y-5 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
            <Calculator className="h-4 w-4 text-teal-600" />
            Enter Measurements
          </div>

          <div>
            <label className="mb-1.5 flex justify-between text-xs font-semibold text-navy-800">
              <span>Height</span>
              <span className="text-teal-700">{heightCm} cm</span>
            </label>
            <input
              type="range"
              min={100}
              max={230}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="w-full accent-teal-600 mb-2"
            />
            <input
              type="number"
              min={80}
              max={250}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 flex justify-between text-xs font-semibold text-navy-800">
              <span>Weight</span>
              <span className="text-teal-700">{weightKg} kg</span>
            </label>
            <input
              type="range"
              min={30}
              max={200}
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="w-full accent-teal-600 mb-2"
            />
            <input
              type="number"
              min={20}
              max={350}
              step="0.5"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div className="medical-card p-6 space-y-6 lg:col-span-7">
          {result ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Calculated BMI
                  </p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-navy-900">
                      {result.bmi}
                    </span>
                    <span className="text-sm text-slate-500">kg/m²</span>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-4 py-1.5 text-sm font-bold ${result.color}`}
                >
                  {result.category}
                </span>
              </div>

              {/* Visual BMI Scale */}
              <div className="space-y-2">
                <div className="relative h-4 w-full overflow-hidden rounded-full flex">
                  <div className="w-[21.6%] bg-cyan-400" title="Underweight <18.5" />
                  <div className="w-[21.6%] bg-emerald-500" title="Normal 18.5–24.9" />
                  <div className="w-[16.6%] bg-amber-400" title="Overweight 25–29.9" />
                  <div className="flex-1 bg-rose-500" title="Obesity ≥30" />
                  <div
                    className="absolute top-0 bottom-0 w-1 bg-navy-900 ring-2 ring-white transition-all duration-300"
                    style={{ left: `${result.markerPct}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-medium text-slate-500">
                  <span>&lt;18.5 Underweight</span>
                  <span>18.5–24.9 Normal</span>
                  <span>25–29.9 Overweight</span>
                  <span>≥30 Obesity</span>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-ice-50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-navy-900">
                  <Scale className="h-4 w-4 text-teal-600" />
                  General Wellness Context
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  {result.tip}
                </p>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-cyan-200/80 bg-cyan-50/70 p-3.5 text-xs text-navy-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <p>
                  <strong>Screening Limitation:</strong> BMI is a simple
                  population-level screening ratio and is{" "}
                  <em>not a complete assessment of health</em>. It does not
                  distinguish muscle mass from body fat or reflect fat
                  distribution, age, or metabolic biomarkers.
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">
              Enter valid height and weight values to calculate BMI.
            </p>
          )}
        </div>
      </div>

      <DisclaimerBanner />
    </div>
  );
}
