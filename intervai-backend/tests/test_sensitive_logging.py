import json
from types import SimpleNamespace

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.database import Base, get_db, register_models
from app.core.security import get_current_user
from app.models.interview import InterviewSession, Question
from app.models.user import User
from app.routers import interviews as interviews_router
from app.routers import resume_router
from app.services import resume_ai


@pytest.fixture
def interview_client():
    register_models()
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    sessions = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    with sessions() as db:
        user = User(name="Log Test", email="sensitive-log-test@example.com", role="candidate")
        db.add(user)
        db.flush()
        session = InterviewSession(
            user_id=user.id,
            domain="general",
            difficulty="medium",
            question_count=1,
            total_duration_sec=3600,
            status="active",
        )
        db.add(session)
        db.flush()
        question = Question(
            session_id=session.id,
            question_text="INTERVIEW_QUESTION_MARKER",
            order_index=1,
            is_answered=False,
        )
        db.add(question)
        db.commit()
        user_id = user.id
        session_id = session.id

    app = FastAPI()
    app.include_router(interviews_router.router)

    def override_get_db():
        db = sessions()
        try:
            yield db
        finally:
            db.close()

    def override_current_user():
        with sessions() as db:
            return db.query(User).filter(User.id == user_id).one()

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = override_current_user
    client = TestClient(app)
    try:
        yield client, session_id
    finally:
        client.close()
        engine.dispose()


@pytest.fixture
def resume_client():
    app = FastAPI()
    app.include_router(resume_router.router)

    def override_get_db():
        yield object()

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=42)
    client = TestClient(app)
    try:
        yield client
    finally:
        client.close()


def test_interview_question_and_answer_content_are_not_logged(
    interview_client, monkeypatch, capsys
):
    client, session_id = interview_client
    question_marker = "INTERVIEW_QUESTION_MARKER"
    transcript_marker = "INTERVIEW_TRANSCRIPT_PRIVATE_MARKER"
    score_call = {}

    def fake_score_answer(question, transcript, domain):
        score_call.update(question=question, transcript=transcript, domain=domain)
        return {
            "transcript": transcript,
            "ai_feedback": "Safe feedback",
            "scores": {
                "technical": 80,
                "communication": 80,
                "confidence": 80,
                "relevance": 80,
                "structure": 80,
            },
        }

    monkeypatch.setattr(interviews_router, "score_answer", fake_score_answer)
    monkeypatch.setattr(interviews_router.evaluation_service, "evaluate", lambda **_: None)

    response = client.post(
        f"/interviews/{session_id}/answer-text",
        json={"transcript": transcript_marker, "duration": 10},
    )

    assert response.status_code == 200
    assert response.json()["transcript"] == transcript_marker
    assert score_call == {
        "question": question_marker,
        "transcript": transcript_marker,
        "domain": "general",
    }
    captured = capsys.readouterr()
    output = captured.out + captured.err
    assert question_marker not in output
    assert transcript_marker not in output
    assert "transcript_length=" in output


def test_interview_scoring_error_keeps_response_and_omits_exception_text(
    interview_client, monkeypatch, capsys
):
    client, session_id = interview_client
    exception_marker = "INTERVIEW_EXCEPTION_PRIVATE_MARKER"

    def fail_score(*_):
        raise RuntimeError(exception_marker)

    monkeypatch.setattr(interviews_router, "score_answer", fail_score)

    response = client.post(
        f"/interviews/{session_id}/answer-text",
        json={"transcript": "INTERVIEW_ANSWER_MARKER", "duration": 10},
    )

    assert response.status_code == 500
    assert response.json() == {"detail": "AI scoring failed"}
    assert exception_marker not in response.text
    captured = capsys.readouterr()
    output = captured.out + captured.err
    assert exception_marker not in output
    assert "RuntimeError" in output


def test_resume_upload_success_response_is_unchanged(resume_client, monkeypatch):
    profile = SimpleNamespace(
        id=7,
        candidate_name="Test Candidate",
        role="Engineer",
        experience="Experienced",
        resume_score=80,
        coding_language="Python",
        target_role="Backend Engineer",
        strengths='["Testing"]',
        weak_areas='[]',
        difficulty="medium",
        projects=[],
        skills=[],
    )
    monkeypatch.setattr(resume_router, "process_and_save_resume", lambda *_: profile)

    response = resume_client.post(
        "/resume/upload",
        files={"file": ("candidate.pdf", b"synthetic PDF bytes", "application/pdf")},
    )

    assert response.status_code == 200
    assert response.json() == {
        "id": 7,
        "candidate_name": "Test Candidate",
        "role": "Engineer",
        "experience": "Experienced",
        "resume_score": 80,
        "coding_language": "Python",
        "target_role": "Backend Engineer",
        "strengths": ["Testing"],
        "weak_areas": [],
        "difficulty": "medium",
        "projects": [],
        "skills": [],
    }


def test_resume_upload_value_error_is_client_error_without_exception_text(
    resume_client, monkeypatch
):
    marker = "RESUME_VALIDATION_EXCEPTION_MARKER"

    def fail_processing(*_):
        raise ValueError(marker)

    monkeypatch.setattr(resume_router, "process_and_save_resume", fail_processing)

    response = resume_client.post(
        "/resume/upload",
        files={"file": ("candidate.pdf", b"synthetic PDF bytes", "application/pdf")},
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "Resume could not be processed."}
    assert marker not in response.text


def test_resume_upload_unexpected_error_is_generic_and_has_no_traceback(
    resume_client, monkeypatch, capsys
):
    marker = "RESUME_INTERNAL_EXCEPTION_MARKER"

    def fail_processing(*_):
        raise RuntimeError(marker)

    monkeypatch.setattr(resume_router, "process_and_save_resume", fail_processing)

    response = resume_client.post(
        "/resume/upload",
        files={"file": ("candidate.pdf", b"synthetic PDF bytes", "application/pdf")},
    )

    assert response.status_code == 500
    assert response.json() == {"detail": "Failed to process resume."}
    assert marker not in response.text
    captured = capsys.readouterr()
    output = captured.out + captured.err
    assert marker not in output
    assert "Traceback" not in output
    assert "RuntimeError" in output


def test_update_profile_value_error_preserves_404_without_exception_text(
    resume_client, monkeypatch
):
    marker = "PROFILE_INTERNAL_EXCEPTION_MARKER"

    def missing_profile(*_):
        raise ValueError(marker)

    monkeypatch.setattr(resume_router, "update_user_resume_profile", missing_profile)

    response = resume_client.put("/resume/profile", json={"role": "Engineer"})

    assert response.status_code == 404
    assert response.json() == {
        "detail": "No resume profile found. Please upload a resume first."
    }
    assert marker not in response.text


def _mock_resume_ai_client(content=None, error=None):
    def create(**_):
        if error is not None:
            raise error
        return SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content=content))]
        )

    return SimpleNamespace(
        chat=SimpleNamespace(
            completions=SimpleNamespace(create=create)
        )
    )


def test_resume_extraction_response_and_input_are_not_logged(monkeypatch, capsys):
    resume_marker = "RESUME_INPUT_PRIVATE_MARKER"
    response_marker = "RESUME_RESPONSE_PRIVATE_MARKER"
    response_content = json.dumps({"candidate_name": response_marker})
    fake_client = _mock_resume_ai_client(content=response_content)
    monkeypatch.setattr(resume_ai, "get_client", lambda: fake_client)

    result = resume_ai.extract_profile_from_resume(resume_marker)

    assert result["candidate_name"] == response_marker
    output = capsys.readouterr()
    combined_output = output.out + output.err
    assert resume_marker not in combined_output
    assert response_marker not in combined_output
    assert "Resume profile extraction completed successfully." in output.out


def test_resume_extraction_failure_uses_fallback_without_logging_error_text(
    monkeypatch, capsys
):
    resume_marker = "RESUME_FAILURE_INPUT_PRIVATE_MARKER"
    exception_marker = "RESUME_PROVIDER_EXCEPTION_PRIVATE_MARKER"
    fake_client = _mock_resume_ai_client(error=RuntimeError(exception_marker))
    monkeypatch.setattr(resume_ai, "get_client", lambda: fake_client)

    result = resume_ai.extract_profile_from_resume(resume_marker)

    assert result["candidate_name"] == "Candidate"
    output = capsys.readouterr()
    combined_output = output.out + output.err
    assert resume_marker not in combined_output
    assert exception_marker not in combined_output
    assert "RuntimeError" in output.out
    assert "using fallback profile" in output.out
