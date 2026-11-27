import metricsReport from "../data/metrics_report.json";

const STORAGE_KEY = "ahp_preview_store_v1";

const DEFAULT_STORE = {
  users: [
    {
      id: 1,
      full_name: "Demo Member",
      email: "demo@aihealthpredict.local",
      password: "DemoUser123!",
      age: 32,
      gender: "female",
      role: "user",
      is_active: true,
      consent_given: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: 2,
      full_name: "Demo Admin",
      email: "admin@aihealthpredict.local",
      password: "DemoAdmin123!",
      age: 36,
      gender: "unspecified",
      role: "admin",
      is_active: true,
      consent_given: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
  ],
  assessments: [],
  chatMessages: [],
  currentUserId: null,
  nextId: 10,
};

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_STORE));
      return structuredClone(DEFAULT_STORE);
    }
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function saveStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function getCurrentUser(store) {
  if (!store.currentUserId) return null;
  return store.users.find((u) => u.id === store.currentUserId) || null;
}

function sanitizeUser(u) {
  const { password, ...rest } = u;
  return rest;
}

function categorizeRisk(score) {
  if (score < 33) return "Low";
  if (score < 65) return "Moderate";
  return "Elevated";
}

function computeBmi(heightCm, weightKg) {
  const h = heightCm / 100;
  const bmi = Number((weightKg / (h * h)).toFixed(2));
  let category = "Normal weight";
  if (bmi < 18.5) category = "Underweight";
  else if (bmi >= 25 && bmi < 30) category = "Overweight";
  else if (bmi >= 30) category = "Obesity";
  return { bmi, category };
}

function buildIndicators({
  bmi,
  systolic_bp,
  diastolic_bp,
  blood_glucose,
  cholesterol,
  heart_rate,
  smoking_status,
}) {
  const indicators = [];
  const suggestions = [];

  if (bmi != null) {
    indicators.push({
      name: "BMI",
      value: `${bmi.toFixed(1)} kg/m²`,
      status: bmi >= 18.5 && bmi < 25 ? "Within reference" : bmi < 18.5 ? "Low" : "Above reference",
    });
    if (bmi >= 25) {
      suggestions.push("Gradual lifestyle adjustments in nutrition and daily activity support healthier metabolic load.");
    }
  }
  if (systolic_bp != null && diastolic_bp != null) {
    indicators.push({
      name: "Blood Pressure",
      value: `${Math.round(systolic_bp)}/${Math.round(diastolic_bp)} mmHg`,
      status: systolic_bp < 120 && diastolic_bp < 80 ? "Normal range" : systolic_bp < 140 ? "Elevated" : "High range",
    });
    if (systolic_bp >= 130 || diastolic_bp >= 85) {
      suggestions.push("Monitor blood pressure consistently and moderate dietary sodium.");
    }
  }
  if (blood_glucose != null) {
    indicators.push({
      name: "Blood Glucose",
      value: `${Math.round(blood_glucose)} mg/dL`,
      status: blood_glucose < 100 ? "Normal fasting range" : blood_glucose < 126 ? "Borderline" : "Elevated",
    });
    if (blood_glucose >= 100) {
      suggestions.push("Favor high-fiber whole foods and light post-meal walks to support steady blood glucose.");
    }
  }
  if (cholesterol != null) {
    indicators.push({
      name: "Total Cholesterol",
      value: `${Math.round(cholesterol)} mg/dL`,
      status: cholesterol < 200 ? "Desirable" : cholesterol < 240 ? "Borderline high" : "Elevated",
    });
  }
  if (heart_rate != null) {
    indicators.push({
      name: "Heart Rate",
      value: `${Math.round(heart_rate)} bpm`,
      status: heart_rate >= 60 && heart_rate <= 100 ? "Typical resting range" : "Outside typical resting range",
    });
  }
  if (smoking_status === "current") {
    suggestions.push("Reducing or stopping tobacco use strongly lowers long-term cardiovascular risk.");
  }
  if (!suggestions.length) {
    suggestions.push("Maintain balanced nutrition, regular physical activity, quality sleep, and routine check-ups.");
  }
  return { indicators, suggestions };
}

function makePreviewPrediction(type, score, inputs) {
  const clamped = Number(Math.min(95, Math.max(5, score)).toFixed(1));
  const category = categorizeRisk(clamped);
  const { indicators, suggestions } = buildIndicators(inputs);
  const titles = {
    diabetes: "Statistical Diabetes Screening (Browser Preview)",
    heart_disease: "Statistical Heart Screening (Browser Preview)",
    general: "General Cardiometabolic Screening (Browser Preview)",
  };
  return {
    id: Date.now() + Math.floor(Math.random() * 10000),
    prediction_type: type,
    model_name: "Static Browser Preview Heuristic (Connect FastAPI for Scikit-learn)",
    is_demo_mode: true,
    risk_score: clamped,
    risk_category: category,
    prediction_label: `${category} ${titles[type] || "Risk"}`,
    key_indicators: indicators,
    indicators,
    wellness_suggestions: suggestions,
    recommendations: suggestions,
    disclaimer:
      "Static Preview Mode: FastAPI backend is not connected, so this uses an educational browser screening heuristic rather than the Python Scikit-learn Joblib models. Not a medical diagnosis.",
    created_at: new Date().toISOString(),
  };
}

const EMERGENCY_WORDS = [
  "chest pain",
  "difficulty breathing",
  "shortness of breath",
  "stroke",
  "slurred speech",
  "face drooping",
  "severe bleeding",
  "unconscious",
  "suicidal",
  "heart attack",
];

export const previewBackend = {
  register(payload) {
    const store = loadStore();
    const email = payload.email.toLowerCase().trim();
    if (store.users.some((u) => u.email === email)) {
      const err = new Error("Conflict");
      err.response = { status: 409, data: { detail: "An account with this email already exists." } };
      throw err;
    }
    const now = new Date().toISOString();
    const user = {
      id: store.nextId++,
      full_name: payload.full_name.trim(),
      email,
      password: payload.password,
      age: payload.age,
      gender: payload.gender || null,
      role: "user",
      is_active: true,
      consent_given: payload.consent_given ?? true,
      created_at: now,
      updated_at: now,
    };
    store.users.push(user);
    store.currentUserId = user.id;
    saveStore(store);
    return { access_token: `preview-token-${user.id}`, token_type: "bearer", user: sanitizeUser(user) };
  },

  login({ email, password }) {
    const store = loadStore();
    const normalized = email.toLowerCase().trim();
    const user = store.users.find((u) => u.email === normalized && u.password === password);
    if (!user) {
      const err = new Error("Unauthorized");
      err.response = { status: 401, data: { detail: "Invalid email or password." } };
      throw err;
    }
    if (!user.is_active) {
      const err = new Error("Forbidden");
      err.response = { status: 403, data: { detail: "Account deactivated." } };
      throw err;
    }
    store.currentUserId = user.id;
    saveStore(store);
    return { access_token: `preview-token-${user.id}`, token_type: "bearer", user: sanitizeUser(user) };
  },

  me() {
    const store = loadStore();
    const user = getCurrentUser(store);
    if (!user) {
      const err = new Error("Unauthorized");
      err.response = { status: 401, data: { detail: "Not authenticated." } };
      throw err;
    }
    return sanitizeUser(user);
  },

  updateProfile(payload) {
    const store = loadStore();
    const user = getCurrentUser(store);
    if (!user) throw new Error("Not authenticated");
    Object.assign(user, payload, { updated_at: new Date().toISOString() });
    saveStore(store);
    return sanitizeUser(user);
  },

  changePassword({ current_password, new_password }) {
    const store = loadStore();
    const user = getCurrentUser(store);
    if (!user || user.password !== current_password) {
      const err = new Error("Bad Request");
      err.response = { status: 400, data: { detail: "Current password is incorrect." } };
      throw err;
    }
    user.password = new_password;
    saveStore(store);
    return { message: "Password updated." };
  },

  deleteAccount() {
    const store = loadStore();
    const user = getCurrentUser(store);
    if (!user) return { message: "Deleted" };
    store.users = store.users.filter((u) => u.id !== user.id);
    store.assessments = store.assessments.filter((a) => a.user_id !== user.id);
    store.chatMessages = store.chatMessages.filter((c) => c.user_id !== user.id);
    store.currentUserId = null;
    saveStore(store);
    return { message: "Account deleted." };
  },

  createAssessment(payload) {
    if (!payload.consent_given) {
      const err = new Error("Consent required");
      err.response = { status: 400, data: { detail: "User consent is required before storing personal health assessments." } };
      throw err;
    }
    const store = loadStore();
    const user = getCurrentUser(store);
    const { bmi, category } = computeBmi(payload.height_cm, payload.weight_kg);
    const now = new Date().toISOString();

    const generalScore =
      (payload.age - 25) * 0.55 +
      Math.max(0, payload.systolic_bp - 115) * 0.42 +
      Math.max(0, payload.blood_glucose - 90) * 0.25 +
      Math.max(0, bmi - 23) * 1.1 +
      (payload.smoking_status === "current" ? 14 : 0);
    const diabetesScore =
      (payload.blood_glucose - 75) * 0.48 +
      Math.max(0, bmi - 22) * 1.4 +
      (payload.family_history ? 10 : 0);
    const heartScore =
      (payload.age - 30) * 0.65 +
      Math.max(0, payload.systolic_bp - 115) * 0.45 +
      Math.max(0, payload.cholesterol - 180) * 0.14;

    const predictions = [
      makePreviewPrediction("general", generalScore, { ...payload, bmi }),
      makePreviewPrediction("diabetes", diabetesScore, { ...payload, bmi }),
      makePreviewPrediction("heart_disease", heartScore, { ...payload, bmi }),
    ];

    const record = {
      id: store.nextId++,
      user_id: user.id,
      ...payload,
      bmi,
      bmi_category: category,
      created_at: now,
      updated_at: now,
      predictions,
    };
    store.assessments.unshift(record);
    saveStore(store);
    return record;
  },

  listAssessments() {
    const store = loadStore();
    const user = getCurrentUser(store);
    return store.assessments.filter((a) => a.user_id === user.id);
  },

  deleteAssessment(id) {
    const store = loadStore();
    const user = getCurrentUser(store);
    store.assessments = store.assessments.filter(
      (a) => !(a.id === Number(id) && a.user_id === user.id)
    );
    saveStore(store);
    return { message: "Deleted" };
  },

  getTrends() {
    const list = this.listAssessments().slice().reverse();
    const points = list.map((a) => {
      const gp = a.predictions.find((p) => p.prediction_type === "general");
      return {
        id: a.id,
        assessment_id: a.id,
        recorded_at: a.created_at,
        bmi: a.bmi,
        systolic_bp: a.systolic_bp,
        diastolic_bp: a.diastolic_bp,
        heart_rate: a.heart_rate,
        blood_glucose: a.blood_glucose,
        cholesterol: a.cholesterol,
        general_risk_score: gp ? gp.risk_score : 0,
        general_risk_category: gp ? gp.risk_category : "Low",
      };
    });
    const latest = points[points.length - 1];
    return {
      total_assessments: points.length,
      latest_bmi: latest?.bmi ?? null,
      latest_risk_score: latest?.general_risk_score ?? null,
      latest_risk_category: latest?.general_risk_category ?? null,
      points,
    };
  },

  predict(type, payload) {
    if (type === "diabetes") {
      const score =
        (payload.blood_glucose - 75) * 0.48 +
        Math.max(0, payload.bmi - 22) * 1.4 +
        (payload.family_history ? 10 : 0);
      return makePreviewPrediction("diabetes", score, payload);
    }
    if (type === "heart_disease") {
      const score =
        (payload.age - 30) * 0.65 +
        Math.max(0, payload.systolic_bp - 115) * 0.45 +
        Math.max(0, payload.cholesterol - 180) * 0.14 +
        (payload.exercise_angina ? 12 : 0);
      return makePreviewPrediction("heart_disease", score, payload);
    }
    const score =
      (payload.age - 25) * 0.55 +
      Math.max(0, payload.systolic_bp - 115) * 0.42 +
      Math.max(0, payload.blood_glucose - 90) * 0.25 +
      Math.max(0, payload.bmi - 23) * 1.1 +
      (payload.smoking_status === "current" ? 14 : 0);
    return makePreviewPrediction("general", score, payload);
  },

  chatHistory() {
    const store = loadStore();
    const user = getCurrentUser(store);
    return store.chatMessages.filter((m) => m.user_id === user.id);
  },

  clearChat() {
    const store = loadStore();
    const user = getCurrentUser(store);
    store.chatMessages = store.chatMessages.filter((m) => m.user_id !== user.id);
    saveStore(store);
    return { message: "Cleared" };
  },

  sendChat({ message, include_health_context }) {
    const store = loadStore();
    const user = getCurrentUser(store);
    const cleaned = message.trim();
    const lowered = cleaned.toLowerCase();
    const isEmergency = EMERGENCY_WORDS.some((w) => lowered.includes(w));
    const latest = store.assessments.find((a) => a.user_id === user.id);
    const usedContext = Boolean(include_health_context && latest);

    const userMsg = {
      id: store.nextId++,
      user_id: user.id,
      role: "user",
      content: cleaned,
      used_health_context: usedContext,
      is_emergency: isEmergency,
      created_at: new Date().toISOString(),
    };

    let reply =
      "**General Preventive Wellness Guidance:**\n- Prioritize balanced whole-food meals, regular moderate physical activity (150+ min/week), 7–9 hours of sleep, and routine check-ups.";
    if (isEmergency) {
      reply =
        "URGENT SAFETY NOTICE: The symptoms you described may indicate a potentially life-threatening medical emergency. Please call your local emergency number (911 / 112) immediately or visit the nearest emergency department.";
    } else if (lowered.includes("sugar") || lowered.includes("glucose") || lowered.includes("diabetes")) {
      reply =
        "**Blood Sugar & Metabolic Wellness:**\n- Emphasize high-fiber vegetables, legumes, whole grains, and lean protein.\n- A 10–15 minute walk after meals helps support healthy post-meal glucose.";
    } else if (lowered.includes("heart") || lowered.includes("pressure") || lowered.includes("bp")) {
      reply =
        "**Cardiovascular Wellness:**\n- Moderate sodium intake, emphasize potassium-rich produce and unsaturated fats, and aim for consistent aerobic movement.";
    }

    if (!isEmergency && usedContext) {
      reply += `\n\n**With Your Permission (Saved Context):** Latest BMI ${latest.bmi} (${latest.bmi_category}), BP ${latest.systolic_bp}/${latest.diastolic_bp} mmHg, Glucose ${latest.blood_glucose} mg/dL.`;
    }
    if (!isEmergency) {
      reply += "\n\n---\n*Educational wellness guidance only (Static Preview Mode) — not a medical diagnosis or prescription.*";
    }

    const assistantMsg = {
      id: store.nextId++,
      user_id: user.id,
      role: "assistant",
      content: reply,
      used_health_context: usedContext,
      is_emergency: isEmergency,
      created_at: new Date().toISOString(),
    };

    store.chatMessages.push(userMsg, assistantMsg);
    saveStore(store);
    return {
      user_message: userMsg,
      assistant_message: assistantMsg,
      mode: isEmergency ? "emergency_safety" : "rule_based_preview",
    };
  },

  adminDashboard() {
    const store = loadStore();
    const user = getCurrentUser(store);
    if (!user || user.role !== "admin") {
      const err = new Error("Forbidden");
      err.response = { status: 403, data: { detail: "Administrator access required." } };
      throw err;
    }
    return {
      total_users: store.users.length,
      active_users: store.users.filter((u) => u.is_active).length,
      total_assessments: store.assessments.length,
      total_predictions: store.assessments.length * 3,
      total_chat_messages: store.chatMessages.length,
      system_status: "preview-mode",
      model_metrics: metricsReport,
      recent_activity: store.assessments.slice(0, 6).map((a) => ({
        event_type: "Preview Assessment",
        reference: `Assessment #${a.id}`,
        detail: `BMI ${a.bmi} (${a.bmi_category})`,
        timestamp: a.created_at,
      })),
      users: store.users.map((u) => ({
        id: u.id,
        full_name: u.full_name,
        email: u.email,
        role: u.role,
        is_active: u.is_active,
        assessment_count: store.assessments.filter((a) => a.user_id === u.id).length,
        created_at: u.created_at,
      })),
      disclaimer:
        "Static Preview Console: Displaying genuine Scikit-learn evaluation metrics from metrics_report.json alongside local browser session records.",
      generated_at: new Date().toISOString(),
    };
  },

  adminUpdateUser(userId, payload) {
    const store = loadStore();
    const target = store.users.find((u) => u.id === Number(userId));
    if (!target) throw new Error("User not found");
    if (payload.is_active !== undefined) target.is_active = payload.is_active;
    if (payload.role) target.role = payload.role;
    saveStore(store);
    return sanitizeUser(target);
  },
};
