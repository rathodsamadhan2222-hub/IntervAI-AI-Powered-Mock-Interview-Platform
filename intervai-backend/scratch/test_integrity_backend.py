"""
test_integrity_backend.py — E2E database and endpoint testing for the Integrity Monitoring System.
"""

from fastapi.testclient import TestClient
from app.main import app
from app.core.database import SessionLocal
from app.models.user import User
from app.models.interview import InterviewSession
from app.models.integrity import IntegrityEvent, IntegrityReport
from app.core.security import create_access_token

def test_integrity_flow():
    print("Initializing test client and database session...")
    client = TestClient(app)
    db = SessionLocal()

    try:
        # 1. Create a mock coder user
        user_email = "tester_integrity_e2e@example.com"
        db_user = db.query(User).filter(User.email == user_email).first()
        if not db_user:
            db_user = User(name="Integrity Tester", email=user_email, hashed_password="dummy")
            db.add(db_user)
            db.commit()
            db.refresh(db_user)

        # 2. Authenticate
        token = create_access_token({"sub": str(db_user.id)})
        headers = {"Authorization": f"Bearer {token}"}

        # 3. Create a mock interview session
        session = InterviewSession(user_id=db_user.id, domain="dsa", difficulty="medium", status="active")
        db.add(session)
        db.commit()
        db.refresh(session)
        session_id = session.id
        print(f"Created interview session ID: {session_id}")

        # 4. Submit TAB_SWITCH event (Medium, penalty 5, warning_issued=True)
        print("\nSubmitting TAB_SWITCH event...")
        resp = client.post(
            f"/interviews/{session_id}/integrity/event",
            json={"event_type": "TAB_SWITCH", "severity": "Medium", "penalty": 5, "confidence": 1.0, "warning_issued": True, "description": "User switched tabs"},
            headers=headers
        )
        print(f"Response: {resp.status_code} - {resp.json()}")
        assert resp.status_code == 200
        assert resp.json()["score"] == 95
        assert resp.json()["risk_level"] == "Excellent"
        assert resp.json()["warnings_count"] == 1

        # 5. Submit DEV_TOOLS event (High, penalty 10, warning_issued=True)
        print("\nSubmitting DEV_TOOLS event...")
        resp = client.post(
            f"/interviews/{session_id}/integrity/event",
            json={"event_type": "DEV_TOOLS", "severity": "High", "penalty": 10, "confidence": 1.0, "warning_issued": True, "description": "DevTools debugger triggered"},
            headers=headers
        )
        print(f"Response: {resp.status_code} - {resp.json()}")
        assert resp.status_code == 200
        assert resp.json()["score"] == 85
        assert resp.json()["risk_level"] == "Low Risk"
        assert resp.json()["warnings_count"] == 2

        # 6. Submit COPY event (Minor, penalty 2, warning_issued=False)
        print("\nSubmitting COPY event...")
        resp = client.post(
            f"/interviews/{session_id}/integrity/event",
            json={"event_type": "COPY", "severity": "Minor", "penalty": 2, "confidence": 1.0, "warning_issued": False, "description": "Copied source code"},
            headers=headers
        )
        print(f"Response: {resp.status_code} - {resp.json()}")
        assert resp.status_code == 200
        assert resp.json()["score"] == 83
        assert resp.json()["warnings_count"] == 2

        # 7. Submit excessive penalties to verify score clamp at 0
        print("\nSubmitting multiple High events to verify 0 clamping...")
        for i in range(10):
            client.post(
                f"/interviews/{session_id}/integrity/event",
                json={"event_type": "BLACK_FRAME", "severity": "High", "penalty": 10, "confidence": 0.95, "warning_issued": False, "description": "Camera covered"},
                headers=headers
            )
        
        # 8. Fetch compiled report and check clamping and order
        print("\nFetching final integrity report...")
        resp = client.get(f"/interviews/{session_id}/integrity/report", headers=headers)
        print(f"Response: {resp.status_code} - {resp.json()}")
        assert resp.status_code == 200
        report = resp.json()
        assert report["integrity_score"] == 0
        assert report["risk_level"] == "Very High Risk"
        assert report["total_warnings"] == 2  # Capped at exactly 2 warning popups shown!
        assert len(report["events"]) == 13
        
        # Check event properties
        first_event = report["events"][0]
        assert first_event["event_type"] == "TAB_SWITCH"
        assert first_event["confidence"] == 1.0
        assert first_event["warning_issued"] is True

        black_frame_event = report["events"][3]
        assert black_frame_event["event_type"] == "BLACK_FRAME"
        assert black_frame_event["confidence"] == 0.95
        assert black_frame_event["warning_issued"] is False
        print("Backend report parameters and clamping verified!")

        # 9. Clean up test session data
        print("\nCleaning up test database records...")
        db.query(IntegrityEvent).filter(IntegrityEvent.session_id == session_id).delete()
        db.query(IntegrityReport).filter(IntegrityReport.session_id == session_id).delete()
        db.query(InterviewSession).filter(InterviewSession.id == session_id).delete()
        db.commit()

        print("\nAll integrity backend integration E2E tests passed successfully!")

    finally:
        db.close()

if __name__ == "__main__":
    test_integrity_flow()
