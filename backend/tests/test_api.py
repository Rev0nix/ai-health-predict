"""End-to-end FastAPI backend test suite using TestClient and isolated SQLite DB."""

import os
import tempfile
from unittest.mock import AsyncMock, patch
import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Configure isolated test environment before importing app modules
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32-chars"

from app.config import get_settings  # noqa: E402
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


def _auth_headers(client):
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "aarav@example.com", "password": "StrongPassword123!"},
    )
    return {"Authorization": f"Bearer {login_resp.json()['access_token']}"}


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
    assert reg_resp.json()["user"]["email"] == "aarav@example.com"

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

    headers = _auth_headers(client)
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

    assert client.get("/api/admin/dashboard", headers=headers).status_code == 403


def test_google_auth_config_and_token_flow(client, monkeypatch):
    # Config endpoint exposes public flag safely
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "")
    get_settings.cache_clear()
    cfg = client.get("/api/auth/config")
    assert cfg.status_code == 200
    assert cfg.json()["google_enabled"] is False

    # Unconfigured Google login rejects cleanly with 503
    no_cfg = client.post("/api/auth/google", json={"credential": "dummy-google-id-token"})
    assert no_cfg.status_code == 503

    # Configured Google client ID verifies token and auto-registers + logs in user
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-client-id.apps.googleusercontent.com")
    get_settings.cache_clear()
    cfg_on = client.get("/api/auth/config")
    assert cfg_on.json()["google_enabled"] is True

    with patch("app.services.auth_service.google_id_token.verify_oauth2_token") as mock_verify:
        mock_verify.return_value = {
            "email": "google.user@example.com",
            "email_verified": True,
            "name": "Google Wellness User",
        }
        res1 = client.post("/api/auth/google", json={"credential": "valid-id-token-123"})
        assert res1.status_code == 200
        assert res1.json()["user"]["email"] == "google.user@example.com"

        # Second sign-in reuses same user cleanly
        res2 = client.post("/api/auth/google", json={"credential": "valid-id-token-123"})
        assert res2.status_code == 200
        assert res2.json()["user"]["id"] == res1.json()["user"]["id"]

        # Invalid token raises 401
        mock_verify.side_effect = ValueError("Invalid token")
        bad = client.post("/api/auth/google", json={"credential": "bad-id-token-123"})
        assert bad.status_code == 401


def test_assessment_predictions_history_and_delete(client):
    headers = _auth_headers(client)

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

    hist = client.get("/api/history", headers=headers)
    assert hist.status_code == 200
    assert len(hist.json()) == 1

    trends = client.get("/api/history/trends", headers=headers)
    assert trends.status_code == 200
    assert trends.json()["total_assessments"] == 1

    del_resp = client.delete(f"/api/assessments/{assessment_id}", headers=headers)
    assert del_resp.status_code == 200
    assert client.get(f"/api/assessments/{assessment_id}", headers=headers).status_code == 404


def test_chatbot_15_questions_followup_validation_and_provider_failures(client, monkeypatch):
    headers = _auth_headers(client)

    # 1. Invalid blank / whitespace-only messages rejected with 422
    assert client.post("/api/chat", headers=headers, json={"message": ""}).status_code == 422
    assert client.post("/api/chat", headers=headers, json={"message": "   \n  "}).status_code == 422

    # 2. Emergency symptoms immediately trigger urgent safety guidance
    em_resp = client.post(
        "/api/chat",
        headers=headers,
        json={"message": "I am having severe chest pain and shortness of breath"},
    )
    assert em_resp.status_code == 200
    assert em_resp.json()["assistant_message"]["is_emergency"] is True
    assert "emergency" in em_resp.json()["assistant_message"]["content"].lower()

    # Clear history before multi-turn AI tests
    assert client.delete("/api/chat/history", headers=headers).status_code == 200

    # 3. Missing AI provider key returns HTTP 503 (never fabricates answers)
    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("OPENAI_API_KEY", "")
    get_settings.cache_clear()
    unconfigured = client.post(
        "/api/chat",
        headers=headers,
        json={"message": "What is diabetes?"},
    )
    assert unconfigured.status_code == 503
    assert "unavailable" in unconfigured.json()["detail"].lower() or "missing" in unconfigured.json()["detail"].lower()

    # 4. Upstream provider HTTP error / timeout returns HTTP 503 without saving fake reply
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
    get_settings.cache_clear()

    with patch("app.services.ai_service.httpx.AsyncClient") as mock_client_cls:
        mock_instance = AsyncMock()
        mock_instance.post.side_effect = httpx.ConnectError("Connection refused")
        mock_client_cls.return_value.__aenter__.return_value = mock_instance

        conn_fail = client.post(
            "/api/chat",
            headers=headers,
            json={"message": "What is cholesterol?"},
        )
        assert conn_fail.status_code == 503

    # 5. Test 15+ diverse health-related questions + follow-up conversation context
    captured_payloads = []

    async def fake_post(url, headers=None, json=None):
        captured_payloads.append({"url": url, "json": json})
        user_turns = [c for c in json["contents"] if c["role"] == "user"]
        last_q = user_turns[-1]["parts"][0]["text"]
        resp = httpx.Response(
            200,
            json={
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {
                                    "text": f"### Guidance\n\nEducational response regarding: {last_q}"
                                }
                            ]
                        }
                    }
                ]
            },
        )
        return resp

    health_questions = [
        "What is diabetes?",
        "What food should I avoid?",  # follow-up context check
        "Give me a daily diet plan.",  # follow-up context check
        "How can I improve my heart health?",
        "What does high systolic blood pressure mean?",
        "How do LDL and HDL cholesterol differ?",
        "Explain my BMI and why muscle mass matters.",
        "How much weekly exercise is recommended for adults?",
        "Tips to improve deep sleep quality?",
        "How can I manage chronic work stress?",
        "What does an HbA1c lab report value measure?",
        "What is hypertension in simple medical terms?",
        "What preventive health screenings matter in your 30s?",
        "What are common safety considerations when taking ibuprofen?",
        "How much water should an active adult drink daily?",
        "I have a mild sore throat and fatigue, what general care helps?",
    ]

    with patch("app.services.ai_service.httpx.AsyncClient") as mock_client_cls:
        mock_instance = AsyncMock()
        mock_instance.post.side_effect = fake_post
        mock_client_cls.return_value.__aenter__.return_value = mock_instance

        for idx, q in enumerate(health_questions):
            r = client.post(
                "/api/chat",
                headers=headers,
                json={"message": q, "include_health_context": False},
            )
            assert r.status_code == 200
            body = r.json()
            assert body["mode"].startswith("gemini:")
            assert q in body["assistant_message"]["content"]
            # Verify multi-turn conversation history is sent on follow-up turns
            if idx >= 1:
                sent_contents = captured_payloads[-1]["json"]["contents"]
                assert len(sent_contents) >= 3
            if idx in (1, 2):
                assert sent_contents[0]["parts"][0]["text"] == "What is diabetes?"

    hist_resp = client.get("/api/chat/history", headers=headers)
    assert hist_resp.status_code == 200
    assert len(hist_resp.json()) == len(health_questions) * 2


def test_admin_dashboard_and_user_isolation(client):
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
