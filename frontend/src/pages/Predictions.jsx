import { useState } from "react";
import { Activity, Droplets, HeartPulse, Stethoscope } from "lucide-react";
import { assessmentApi, predictionApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import VitalInputField from "../components/forms/VitalInputField";
import RiskGaugeCard from "../components/charts/RiskGaugeCard";
import DisclaimerBanner from "../components/common/DisclaimerBanner";
import { extractApiError } from "../utils/formatters";

export default function Predictions() {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState("diabetes");
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState(null);

  const [diabetesForm, setDiabetesForm] = useState({
    age: 38,
    blood_glucose: 112,
    diastolic_bp: 76,
    bmi: 26.4,
    pregnancies: "",
    skin_thickness: "",
    insulin: "",
    diabetes_pedigree: "",
    family_history: false,
  });

  const [heartForm, setHeartForm] = useState({
    age: 46,
    biological_sex: "male",
    systolic_bp: 128,
    cholesterol: 215,
    blood_glucose: 102,
    heart_rate: 145,
    chest_pain_type: "",
    exercise_angina: false,
    oldpeak: "",
  });

  const [generalForm, setGeneralForm] = useState({
    age: 42,
    biological_sex: "male",
    systolic_bp: 122,
    diastolic_bp: 78,
    bmi: 25.2,
    cholesterol: 198,
    blood_glucose: 96,
    heart_rate: 74,
    smoking_status: "never",
    physical_activity_level: "moderate",
  });

  const prefillFromLatest = async () => {
    try {
      const { data } = await assessmentApi.list();
      if (!data.length) {
        addToast("No saved assessment found to prefill.", "info");
        return;
      }
      const latest = data[0];
      setDiabetesForm((p) => ({
        ...p,
        age: latest.age,
        blood_glucose: latest.blood_glucose,
        diastolic_bp: latest.diastolic_bp,
        bmi: latest.bmi,
        family_history: latest.family_history,
      }));
      setHeartForm((p) => ({
        ...p,
        age: latest.age,
        biological_sex: latest.biological_sex || "unspecified",
        systolic_bp: latest.systolic_bp,
        cholesterol: latest.cholesterol,
        blood_glucose: latest.blood_glucose,
        heart_rate: latest.heart_rate,
      }));
      setGeneralForm((p) => ({
        ...p,
        age: latest.age,
        biological_sex: latest.biological_sex || "unspecified",
        systolic_bp: latest.systolic_bp,
        diastolic_bp: latest.diastolic_bp,
        bmi: latest.bmi,
        cholesterol: latest.cholesterol,
        blood_glucose: latest.blood_glucose,
        heart_rate: latest.heart_rate,
        smoking_status: latest.smoking_status,
        physical_activity_level: latest.physical_activity_level,
      }));
      addToast("Prefilled from your latest saved assessment.", "success");
    } catch (err) {
      addToast(extractApiError(err), "error");
    }
  };

  const runPrediction = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let resp;
      if (activeTab === "diabetes") {
        resp = await predictionApi.diabetes({
          age: Number(diabetesForm.age),
          blood_glucose: Number(diabetesForm.blood_glucose),
          diastolic_bp: Number(diabetesForm.diastolic_bp),
          bmi: Number(diabetesForm.bmi),
          pregnancies:
            diabetesForm.pregnancies === ""
              ? null
              : Number(diabetesForm.pregnancies),
          skin_thickness:
            diabetesForm.skin_thickness === ""
              ? null
              : Number(diabetesForm.skin_thickness),
          insulin:
            diabetesForm.insulin === "" ? null : Number(diabetesForm.insulin),
          diabetes_pedigree:
            diabetesForm.diabetes_pedigree === ""
              ? null
              : Number(diabetesForm.diabetes_pedigree),
          family_history: diabetesForm.family_history,
          save_result: true,
        });
      } else if (activeTab === "heart") {
        resp = await predictionApi.heartDisease({
          age: Number(heartForm.age),
          biological_sex: heartForm.biological_sex,
          systolic_bp: Number(heartForm.systolic_bp),
          cholesterol: Number(heartForm.cholesterol),
          blood_glucose: Number(heartForm.blood_glucose),
          heart_rate: Number(heartForm.heart_rate),
          chest_pain_type:
            heartForm.chest_pain_type === ""
              ? null
              : Number(heartForm.chest_pain_type),
          exercise_angina:
            heartForm.chest_pain_type === "" ? null : heartForm.exercise_angina,
          oldpeak: heartForm.oldpeak === "" ? null : Number(heartForm.oldpeak),
          save_result: true,
        });
      } else {
        resp = await predictionApi.general({
          ...generalForm,
          age: Number(generalForm.age),
          systolic_bp: Number(generalForm.systolic_bp),
          diastolic_bp: Number(generalForm.diastolic_bp),
          bmi: Number(generalForm.bmi),
          cholesterol: Number(generalForm.cholesterol),
          blood_glucose: Number(generalForm.blood_glucose),
          heart_rate: Number(generalForm.heart_rate),
          save_result: true,
        });
      }
      setOutput(resp.data);
      addToast("Statistical prediction completed.", "success");
    } catch (err) {
      addToast(extractApiError(err, "Prediction request failed."), "error");
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "diabetes", label: "Diabetes Risk", icon: Droplets },
    { id: "heart", label: "Heart Disease Risk", icon: HeartPulse },
    { id: "general", label: "General Health Risk", icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">
            Disease Risk Prediction Modules
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Dedicated Scikit-learn models trained on NIDDK Pima, UCI Cleveland,
            and Framingham datasets.
          </p>
        </div>
        <button onClick={prefillFromLatest} className="btn-secondary !text-xs">
          Prefill from Latest Assessment
        </button>
      </div>

      <DisclaimerBanner />

      <div className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              setActiveTab(id);
              setOutput(null);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              activeTab === id
                ? "bg-teal-600 text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-ice-50"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={runPrediction}
          className="medical-card p-6 space-y-5 lg:col-span-7"
        >
          {activeTab === "diabetes" && (
            <>
              <h2 className="text-base font-bold text-navy-900">
                Pima Indians Diabetes Risk Parameters
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <VitalInputField
                  label="Age"
                  name="age"
                  value={diabetesForm.age}
                  onChange={(e) =>
                    setDiabetesForm({ ...diabetesForm, age: e.target.value })
                  }
                  min={13}
                  max={120}
                />
                <VitalInputField
                  label="Blood Glucose"
                  name="blood_glucose"
                  value={diabetesForm.blood_glucose}
                  onChange={(e) =>
                    setDiabetesForm({
                      ...diabetesForm,
                      blood_glucose: e.target.value,
                    })
                  }
                  unit="mg/dL"
                />
                <VitalInputField
                  label="Diastolic BP"
                  name="diastolic_bp"
                  value={diabetesForm.diastolic_bp}
                  onChange={(e) =>
                    setDiabetesForm({
                      ...diabetesForm,
                      diastolic_bp: e.target.value,
                    })
                  }
                  unit="mmHg"
                />
                <VitalInputField
                  label="BMI"
                  name="bmi"
                  value={diabetesForm.bmi}
                  onChange={(e) =>
                    setDiabetesForm({ ...diabetesForm, bmi: e.target.value })
                  }
                  unit="kg/m²"
                />
                <VitalInputField
                  label="Insulin (Optional)"
                  name="insulin"
                  value={diabetesForm.insulin}
                  onChange={(e) =>
                    setDiabetesForm({ ...diabetesForm, insulin: e.target.value })
                  }
                  required={false}
                  placeholder="Training median if blank"
                  unit="mu U/ml"
                />
                <VitalInputField
                  label="Pedigree Score (Optional)"
                  name="diabetes_pedigree"
                  value={diabetesForm.diabetes_pedigree}
                  onChange={(e) =>
                    setDiabetesForm({
                      ...diabetesForm,
                      diabetes_pedigree: e.target.value,
                    })
                  }
                  required={false}
                  placeholder="0.05 – 2.5"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-navy-800">
                <input
                  type="checkbox"
                  checked={diabetesForm.family_history}
                  onChange={(e) =>
                    setDiabetesForm({
                      ...diabetesForm,
                      family_history: e.target.checked,
                    })
                  }
                  className="rounded border-slate-300 text-teal-600"
                />
                Family history of diabetes
              </label>
            </>
          )}

          {activeTab === "heart" && (
            <>
              <h2 className="text-base font-bold text-navy-900">
                UCI Cleveland Heart Disease Parameters
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <VitalInputField
                  label="Age"
                  name="age"
                  value={heartForm.age}
                  onChange={(e) =>
                    setHeartForm({ ...heartForm, age: e.target.value })
                  }
                />
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                    Biological Sex
                  </label>
                  <select
                    value={heartForm.biological_sex}
                    onChange={(e) =>
                      setHeartForm({
                        ...heartForm,
                        biological_sex: e.target.value,
                      })
                    }
                    className="input-field"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="unspecified">Unspecified</option>
                  </select>
                </div>
                <VitalInputField
                  label="Systolic BP"
                  name="systolic_bp"
                  value={heartForm.systolic_bp}
                  onChange={(e) =>
                    setHeartForm({ ...heartForm, systolic_bp: e.target.value })
                  }
                  unit="mmHg"
                />
                <VitalInputField
                  label="Total Cholesterol"
                  name="cholesterol"
                  value={heartForm.cholesterol}
                  onChange={(e) =>
                    setHeartForm({ ...heartForm, cholesterol: e.target.value })
                  }
                  unit="mg/dL"
                />
                <VitalInputField
                  label="Fasting Blood Glucose"
                  name="blood_glucose"
                  value={heartForm.blood_glucose}
                  onChange={(e) =>
                    setHeartForm({
                      ...heartForm,
                      blood_glucose: e.target.value,
                    })
                  }
                  unit="mg/dL"
                />
                <VitalInputField
                  label="Heart Rate"
                  name="heart_rate"
                  value={heartForm.heart_rate}
                  onChange={(e) =>
                    setHeartForm({ ...heartForm, heart_rate: e.target.value })
                  }
                  unit="bpm"
                />
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                    Chest Pain Type (Optional Clinical)
                  </label>
                  <select
                    value={heartForm.chest_pain_type}
                    onChange={(e) =>
                      setHeartForm({
                        ...heartForm,
                        chest_pain_type: e.target.value,
                      })
                    }
                    className="input-field"
                  >
                    <option value="">Use 6-vital screening model</option>
                    <option value="1">1 - Typical angina</option>
                    <option value="2">2 - Atypical angina</option>
                    <option value="3">3 - Non-anginal pain</option>
                    <option value="4">4 - Asymptomatic</option>
                  </select>
                </div>
                <VitalInputField
                  label="ST Depression Oldpeak (Optional)"
                  name="oldpeak"
                  value={heartForm.oldpeak}
                  onChange={(e) =>
                    setHeartForm({ ...heartForm, oldpeak: e.target.value })
                  }
                  required={false}
                  placeholder="0.0 – 6.2"
                />
              </div>
            </>
          )}

          {activeTab === "general" && (
            <>
              <h2 className="text-base font-bold text-navy-900">
                Framingham General Cardiometabolic Risk
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <VitalInputField
                  label="Age"
                  name="age"
                  value={generalForm.age}
                  onChange={(e) =>
                    setGeneralForm({ ...generalForm, age: e.target.value })
                  }
                />
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                    Biological Sex
                  </label>
                  <select
                    value={generalForm.biological_sex}
                    onChange={(e) =>
                      setGeneralForm({
                        ...generalForm,
                        biological_sex: e.target.value,
                      })
                    }
                    className="input-field"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="unspecified">Unspecified</option>
                  </select>
                </div>
                <VitalInputField
                  label="Systolic BP"
                  name="systolic_bp"
                  value={generalForm.systolic_bp}
                  onChange={(e) =>
                    setGeneralForm({
                      ...generalForm,
                      systolic_bp: e.target.value,
                    })
                  }
                  unit="mmHg"
                />
                <VitalInputField
                  label="Diastolic BP"
                  name="diastolic_bp"
                  value={generalForm.diastolic_bp}
                  onChange={(e) =>
                    setGeneralForm({
                      ...generalForm,
                      diastolic_bp: e.target.value,
                    })
                  }
                  unit="mmHg"
                />
                <VitalInputField
                  label="BMI"
                  name="bmi"
                  value={generalForm.bmi}
                  onChange={(e) =>
                    setGeneralForm({ ...generalForm, bmi: e.target.value })
                  }
                  unit="kg/m²"
                />
                <VitalInputField
                  label="Total Cholesterol"
                  name="cholesterol"
                  value={generalForm.cholesterol}
                  onChange={(e) =>
                    setGeneralForm({
                      ...generalForm,
                      cholesterol: e.target.value,
                    })
                  }
                  unit="mg/dL"
                />
                <VitalInputField
                  label="Blood Glucose"
                  name="blood_glucose"
                  value={generalForm.blood_glucose}
                  onChange={(e) =>
                    setGeneralForm({
                      ...generalForm,
                      blood_glucose: e.target.value,
                    })
                  }
                  unit="mg/dL"
                />
                <VitalInputField
                  label="Heart Rate"
                  name="heart_rate"
                  value={generalForm.heart_rate}
                  onChange={(e) =>
                    setGeneralForm({
                      ...generalForm,
                      heart_rate: e.target.value,
                    })
                  }
                  unit="bpm"
                />
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                    Smoking Status
                  </label>
                  <select
                    value={generalForm.smoking_status}
                    onChange={(e) =>
                      setGeneralForm({
                        ...generalForm,
                        smoking_status: e.target.value,
                      })
                    }
                    className="input-field"
                  >
                    <option value="never">Never</option>
                    <option value="former">Former</option>
                    <option value="current">Current</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-navy-800">
                    Physical Activity
                  </label>
                  <select
                    value={generalForm.physical_activity_level}
                    onChange={(e) =>
                      setGeneralForm({
                        ...generalForm,
                        physical_activity_level: e.target.value,
                      })
                    }
                    className="input-field"
                  >
                    <option value="sedentary">Sedentary</option>
                    <option value="light">Light</option>
                    <option value="moderate">Moderate</option>
                    <option value="vigorous">Vigorous</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <button type="submit" disabled={loading} className="btn-primary !py-3">
            <Stethoscope className="h-4 w-4" />
            {loading ? "Computing Risk Estimate..." : "Run ML Risk Prediction"}
          </button>
        </form>

        <div className="lg:col-span-5">
          {output ? (
            <RiskGaugeCard prediction={output} />
          ) : (
            <div className="medical-card p-8 text-center text-sm text-slate-500">
              Submit parameters on the left to view the ML model&apos;s
              statistical risk score, vital reference indicators, and wellness
              guidance.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
