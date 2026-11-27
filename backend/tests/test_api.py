"""End-to-end FastAPI backend test suite using TestClient and isolated SQLite DB."""

import os
import tempfile
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Configure isolated test environment before importing app modules
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32-chars"

from app.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import AdminUser, User  # noqa: E402
from app.utils.security import create_access_token, hash_password  # noqa: E402

test_engine = create_engine(
    f"sqlite:///{_tmp_db.name}", connect_args={"check_same_thread": False}, future=True
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine, future=True)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(scope="module", autouse=True)
def setup_database():
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)
    if os.path.exists(_tmp_db.name):
        os.unlink(_tmp_db.name)


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_models_info_endpoint(client):
    resp = client.get("/api/predictions/models-info")
    assert resp.status_code == 200
    data = resp.json()
    assert "diabetes" in data["models"]
    assert "heart_disease_full" in data["models"]
    assert "general_health" in data["models"]


def test_register_login_and_protected_routes(client):
    # Unauthenticated request rejected
    assert client.get("/api/auth/me").status_code == 401

    reg_resp = client.post(
        "/api/auth/register",
        json={
            "full_name": "Aarav Sharma",
            "email": "aarav@example.com",
            "password": "StrongPassword123!",
            "age": 29,
            "gender": "male",
            "consent_given": True,
        },
    )
    assert reg_resp.status_code == 201
    token = reg_resp.json()["access_token"]
    assert reg_resp.json()["user"]["email"] == "aarav@example.com"

    # Duplicate email rejected
    dup_resp = client.post(
        "/api/auth/register",
        json={
            "full_name": "Aarav Duplicate",
            "email": "aarav@example.com",
            "password": "StrongPassword123!",
            "age": 29,
        },
    )
    assert dup_resp.status_code == 409

    # Login succeeds
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "aarav@example.com", "password": "StrongPassword123!"},
    )
    assert login_resp.status_code == 200
    headers = {"Authorization": f"Bearer {login_resp.json()['access_token']}"}

    # Me & Profile
    me_resp = client.get("/api/auth/me", headers=headers)
    assert me_resp.status_code == 200
    assert me_resp.json()["full_name"] == "Aarav Sharma"

    upd_resp = client.put(
        "/api/users/profile",
        headers=headers,
        json={"full_name": "Aarav K. Sharma", "age": 30},
    )
    assert upd_resp.status_code == 200
    assert upd_resp.json()["age"] == 30

    # Ordinary user cannot access admin dashboard
    assert client.get("/api/admin/dashboard", headers=headers).status_code == 403


def test_assessment_predictions_history_and_chat(client):
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "aarav@example.com", "password": "StrongPassword123!"},
    )
    headers = {"Authorization": f"Bearer {login_resp.json()['access_token']}"}

    # Consent required
    no_consent = client.post(
        "/api/assessments",
        headers=headers,
        json={
            "age": 42,
            "biological_sex": "male",
            "height_cm": 175,
            "weight_kg": 78,
            "systolic_bp": 124,
            "diastolic_bp": 80,
            "heart_rate": 72,
            "blood_glucose": 102,
            "cholesterol": 195,
            "body_temperature": 36.7,
            "physical_activity_level": "moderate",
            "smoking_status": "never",
            "family_history": False,
            "consent_given": False,
        },
    )
    assert no_consent.status_code == 400

    # Valid assessment
    assess_resp = client.post(
        "/api/assessments",
        headers=headers,
        json={
            "age": 42,
            "biological_sex": "male",
            "height_cm": 175,
            "weight_kg": 78,
            "systolic_bp": 124,
            "diastolic_bp": 80,
            "heart_rate": 72,
            "blood_glucose": 102,
            "cholesterol": 195,
            "body_temperature": 36.7,
            "physical_activity_level": "moderate",
            "smoking_status": "never",
            "family_history": True,
            "consent_given": True,
        },
    )
    assert assess_resp.status_code == 201
    assess_data = assess_resp.json()
    assert assess_data["bmi"] == 25.47
    assert assess_data["bmi_category"] == "Overweight"
    assert len(assess_data["predictions"]) == 3
    assessment_id = assess_data["id"]

    # Standalone disease predictions
    d_resp = client.post(
        "/api/predictions/diabetes",
        headers=headers,
        json={"age": 45, "blood_glucose": 145, "diastolic_bp": 84, "bmi": 30.2},
    )
    assert d_resp.status_code == 200
    assert 0 <= d_resp.json()["risk_score"] <= 100

    h_resp = client.post(
        "/api/predictions/heart-disease",
        headers=headers,
        json={
            "age": 54,
            "biological_sex": "male",
            "systolic_bp": 142,
            "cholesterol": 245,
            "blood_glucose": 115,
            "heart_rate": 148,
            "chest_pain_type": 4,
            "exercise_angina": True,
            "oldpeak": 1.8,
        },
    )
    assert h_resp.status_code == 200
    assert "UCI Heart Full" in h_resp.json()["model_name"]

    g_resp = client.post(
        "/api/predictions/general",
        headers=headers,
        json={
            "age": 42,
            "biological_sex": "male",
            "systolic_bp": 124,
            "diastolic_bp": 80,
            "bmi": 25.5,
            "cholesterol": 195,
            "blood_glucose": 102,
            "heart_rate": 72,
            "smoking_status": "never",
            "physical_activity_level": "moderate",
        },
    )
    assert g_resp.status_code == 200

    # History and trends
    hist = client.get("/api/history", headers=headers)
    assert hist.status_code == 200
    assert len(hist.json()) == 1

    trends = client.get("/api/history/trends", headers=headers)
    assert trends.status_code == 200
    assert trends.json()["total_assessments"] == 1

    # Chatbot normal wellness + emergency safety check
    chat_normal = client.post(
        "/api/chat",
        headers=headers,
        json={"message": "How can I support healthy blood pressure?", "include_health_context": True},
    )
    assert chat_normal.status_code == 200
    assert chat_normal.json()["assistant_message"]["used_health_context"] is True
    assert chat_normal.json()["assistant_message"]["is_emergency"] is False

    chat_emergency = client.post(
        "/api/chat",
        headers=headers,
        json={"message": "I am having severe chest pain and shortness of breath", "include_health_context": False},
    )
    assert chat_emergency.status_code == 200
    assert chat_emergency.json()["assistant_message"]["is_emergency"] is True
    assert "emergency" in chat_emergency.json()["assistant_message"]["content"].lower()

    # Delete assessment
    del_resp = client.delete(f"/api/assessments/{assessment_id}", headers=headers)
    assert del_resp.status_code == 200
    assert client.get(f"/api/assessments/{assessment_id}", headers=headers).status_code == 404


def test_admin_dashboard_and_user_isolation(client):
    # Seed admin directly in test DB
    db = TestingSessionLocal()
    admin = User(
        full_name="Admin User",
        email="admin@test.local",
        hashed_password=hash_password("AdminPass123!"),
        age=35,
        gender="unspecified",
        role="admin",
        is_active=True,
        consent_given=True,
    )
    db.add(admin)
    db.flush()
    db.add(AdminUser(user_id=admin.id, admin_level="superadmin"))
    db.commit()
    admin_token = create_access_token(subject=str(admin.id), role="admin")
    db.close()

    headers = {"Authorization": f"Bearer {admin_token}"}
    dash = client.get("/api/admin/dashboard", headers=headers)
    assert dash.status_code == 200
    data = dash.json()
    assert data["total_users"] >= 2
    assert "diabetes" in data["model_metrics"]["models"]
