# AI Health Predict – Smart Healthcare Assistant System

**AI Health Predict** is a full-stack, educational preventive healthcare web application built with **React (Vite + Tailwind CSS)**, **FastAPI**, **SQLite (SQLAlchemy ORM)**, and **Scikit-learn**. It analyzes user-provided vital signs and lifestyle indicators, computes Body Mass Index (BMI), executes trained machine learning pipelines for statistical disease risk estimation, tracks longitudinal wellness trends, and provides a safety-first wellness assistant.

> **Important Medical Disclaimer:** AI Health Predict is an educational academic system (BE ISE project) and is **not** a clinically validated medical device. All ML outputs represent statistical risk estimates derived from public research datasets and must never replace diagnosis or treatment by a licensed healthcare professional.

---

## System Architecture

```
┌───────────────────────────┐       HTTPS / REST + JWT        ┌──────────────────────────────┐
│  React Frontend (Vite)    │ ──────────────────────────────► │   FastAPI Backend (Uvicorn)  │
│  Tailwind · Recharts      │ ◄────────────────────────────── │   Pydantic · Auth · Services │
└───────────────────────────┘                                 └──────────────┬───────────────┘
                                                                             │
                                                ┌────────────────────────────┴────────────────────────────┐
                                                ▼                                                         ▼
                                    ┌───────────────────────┐                                 ┌──────────────────────────┐
                                    │ SQLite + SQLAlchemy   │                                 │ Scikit-learn ML Engine   │
                                    │ 6 Relational Tables   │                                 │ Joblib Trained Pipelines │
                                    └───────────────────────┘                                 └──────────────────────────┘
```

### How the Stack Works Together
1. **React Frontend**: Collects user vitals, renders interactive Recharts trend graphs, visual BMI scales, and communicates with FastAPI via Axios with JWT `Authorization: Bearer` headers.
2. **FastAPI Backend**: Validates request schemas with Pydantic, enforces JWT + role-based authorization (`user` / `admin`), hashes passwords with `bcrypt`, orchestrates ML inference, and persists records.
3. **SQLite + SQLAlchemy**: Stores normalized user accounts, health assessments, prediction outputs, chronological history snapshots, chat logs, and admin metadata with foreign-key cascading.
4. **Scikit-learn + Joblib**: Loads pre-trained preprocessing + classifier pipelines (`SimpleImputer`, `StandardScaler`, `RandomForest`, `DecisionTree`, `LogisticRegression`) to return calibrated statistical probabilities (`risk_score` 0–100%).

---

## Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Framer Motion, React Router DOM, Axios, Recharts, Lucide React
- **Backend**: Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2, Uvicorn, python-jose (JWT), passlib/bcrypt, python-dotenv
- **Database**: SQLite with SQLAlchemy ORM (`PRAGMA foreign_keys=ON`)
- **AI / ML**: Scikit-learn, Pandas, NumPy, Joblib, Matplotlib, Seaborn
- **Testing & Docs**: Pytest, FastAPI Swagger UI (`/docs`), Postman Collection

---

## Database Schema (SQLite)

1. `users` — Account credentials (`hashed_password`), profile (`full_name`, `age`, `gender`), `role` (`user`/`admin`), `consent_given`, timestamps.
2. `health_assessments` — Personal vitals (`age`, `height_cm`, `weight_kg`, computed `bmi`, `bmi_category`, `systolic_bp`, `diastolic_bp`, `heart_rate`, `blood_glucose`, `cholesterol`, `body_temperature`, `physical_activity_level`, `smoking_status`, `family_history`), FK to `users.id`.
3. `prediction_results` — Model output (`prediction_type`, `model_name`, `risk_score`, `risk_category`, `prediction_label`, indicators/recommendations JSON), FKs to `users.id` and `health_assessments.id`.
4. `health_history` — Time-series snapshots for Recharts dashboard/history trend lines, FKs to `users.id` and `health_assessments.id`.
5. `chat_messages` — Wellness assistant conversations (`role`, `content`, `used_health_context`, `is_emergency`), FK to `users.id`.
6. `admin_users` — Administrator role metadata (`admin_level`, `department`, `last_admin_action`), FK to `users.id`.

---

## Dataset Sources & ML Model Evaluation

All models are trained on **legitimate public research datasets** using stratified 80/20 train/test splits and median imputation inside Scikit-learn `Pipeline` objects (fit only on training folds):

| Module | Public Dataset | Samples | Selected Algorithm | Accuracy | F1-Score | ROC-AUC |
| :--- | :--- | :---: | :--- | :---: | :---: | :---: |
| **Diabetes Risk** | Pima Indians Diabetes (NIDDK / UCI) | 768 | DecisionTree | 77.3% | 0.701 | 0.783 |
| **Heart Disease (Full 13)** | UCI Cleveland Heart Disease | 303 | RandomForest | 90.2% | 0.897 | 0.958 |
| **Heart Disease (6 Vitals)** | UCI Cleveland Heart Disease | 303 | RandomForest | 75.4% | 0.746 | 0.847 |
| **General Cardiometabolic** | Framingham Heart Study | 4,240 | LogisticRegression | 65.5% | 0.339 | 0.696 |

*(Metrics are measured directly on held-out 20% test splits and stored in `backend/app/ml/models/metrics_report.json`; confusion matrix & ROC plots are saved in `backend/app/ml/models/plots/`.)*

---

## Installation & Running Locally

### 1. Backend Setup (FastAPI + ML + AI Assistant)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Add your GEMINI_API_KEY (or OPENAI_API_KEY) in backend/.env for the AI Health Assistant
# Optional: train/re-evaluate all ML models from backend/datasets/
python -m app.ml.train_all
# Start FastAPI server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Interactive Swagger API documentation is available at `http://localhost:8000/docs`.

### 2. Frontend Setup (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Running Backend Tests

```bash
cd backend
.venv/bin/pytest -v
```

---

## API Endpoints Overview

- **Auth**: `GET /api/auth/config`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `GET /api/auth/me`
- **Users**: `GET /api/users/profile`, `PUT /api/users/profile`, `PUT /api/users/password`, `DELETE /api/users/profile`
- **Assessments**: `POST /api/assessments`, `GET /api/assessments`, `GET /api/assessments/{id}`, `DELETE /api/assessments/{id}`
- **Predictions**: `GET /api/predictions/models-info`, `POST /api/predictions/diabetes`, `POST /api/predictions/heart-disease`, `POST /api/predictions/general`
- **History**: `GET /api/history`, `GET /api/history/trends`
- **Assistant**: `POST /api/chat`, `GET /api/chat/history`, `DELETE /api/chat/history`
- **Admin**: `GET /api/admin/dashboard`, `PATCH /api/admin/users/{user_id}`

---

## Postman Testing

1. Import `docs/postman/AI_Health_Predict.postman_collection.json` into Postman.
2. Start the FastAPI backend on `http://localhost:8000`.
3. Run **Register User** or **Login User** (the test script automatically captures the JWT into `{{token}}`).
4. Execute positive and negative test requests across Assessments, Predictions, History, Chatbot, and Admin folders.

---

## GitHub Actions & GitHub Pages Deployment

The frontend is tested, built, and deployed to **GitHub Pages** exclusively via **GitHub Actions** (`.github/workflows/deploy-pages.yml`) on every push to `main`:
1. `backend-tests` runs `pytest -v` against the FastAPI + SQLite + Scikit-learn backend.
2. `build-frontend` compiles the React Vite bundle (`VITE_BASE_PATH=/ai-health-predict/`).
3. `deploy` publishes `frontend/dist` to GitHub Pages (`https://rev0nix.github.io/ai-health-predict/`).

> **Note:** GitHub Pages hosts static frontend files only and cannot run Python/FastAPI servers. To use the full-stack features (authentication, SQLite persistence, Scikit-learn predictions, and LLM chat) with the GitHub Pages frontend, start the FastAPI backend locally on port `8000` (or set `VITE_API_BASE_URL` in GitHub Repository Variables and re-run the GitHub Actions workflow if your FastAPI backend runs at another URL).

---

## Future Enhancements
- PostgreSQL + Alembic production migration pipeline
- Wearable / Apple Health / Fitbit CSV vital import
- Multi-language wellness localization and PDF assessment export
- External cloud hosting for FastAPI backend alongside GitHub Pages frontend
