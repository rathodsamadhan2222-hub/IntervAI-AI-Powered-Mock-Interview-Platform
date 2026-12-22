from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

class CreateInterviewRequest(BaseModel):
    domain: str
    difficulty: str = "medium"
    question_count: int = 8

class CreateInterviewResponse(BaseModel):
    session_id: int
    domain: str
    difficulty: str
    question_count: int
    status: str

class SessionResponse(BaseModel):
    id: int
    domain: str
    difficulty: str
    question_count: int
    status: str
    started_at: datetime
    total_duration_sec: int
    class Config:
        from_attributes = True

class QuestionResponse(BaseModel):
    id: int
    question_text: str
    order_index: int
    topic: Optional[str] = None
    expected_answer_time: Optional[int] = None
    difficulty: Optional[str] = None
    done: bool = False

class AnswerScores(BaseModel):
    technical: float
    communication: float
    confidence: float
    relevance: float
    structure: float

class EvaluationResult(BaseModel):
    evaluation_status: str = "SUCCESS"
    reason: Optional[str] = None
    answer_classification: str
    concept_coverage: int
    expected_concepts: List[str]
    covered_concepts: List[str]
    missing_concepts: List[str]
    incorrect_concepts: List[str]
    extra_useful_concepts: List[str] = []
    technical_accuracy: float
    problem_solving: float
    answer_structure: float
    real_world_knowledge: float
    technical_score: float
    problem_solving_score: float
    communication_score: float
    confidence_score: float
    structure_score: float
    real_world_score: float
    overall_score: float
    grade: str
    strengths: List[str]
    weaknesses: List[str]
    missing_topics: List[str]
    improvements: List[str]
    ideal_answer: str
    similarity_percentage: float
    follow_up_question: str
    follow_up_questions: List[str] = []
    interviewer_comment: str
    hiring_recommendation: str

class SubmitAnswerResponse(BaseModel):
    transcript: str
    ai_feedback: str
    scores: AnswerScores
    evaluation: Optional[EvaluationResult] = None

class QuestionEvaluation(BaseModel):
    evaluation_status: str = "SUCCESS"
    reason: Optional[str] = None
    question_text: str
    order_index: int
    transcript: Optional[str] = None
    time_spent_sec: Optional[int] = None
    expected_answer_time: Optional[int] = None
    answer_classification: str
    concept_coverage: int
    expected_concepts: List[str]
    covered_concepts: List[str]
    missing_concepts: List[str]
    incorrect_concepts: List[str]
    extra_useful_concepts: List[str] = []
    technical_accuracy: float
    problem_solving: float
    answer_structure: float
    real_world_knowledge: float
    overall_score: float
    grade: str
    technical_score: float
    problem_solving_score: float
    communication_score: float
    confidence_score: float
    structure_score: float
    real_world_score: float
    strengths: List[str]
    weaknesses: List[str]
    missing_topics: List[str]
    improvements: List[str]
    ideal_answer: str
    similarity_percentage: float
    follow_up_question: str
    follow_up_questions: List[str] = []
    interviewer_comment: str
    hiring_recommendation: str

class SessionEvaluationsResponse(BaseModel):
    session_id: int
    questions: List[QuestionEvaluation]
    average_score: float
    final_grade: str
    best_skill: str
    weakest_skill: str

class SessionSummary(BaseModel):
    id: int
    domain: str
    difficulty: str
    status: str
    started_at: datetime
    total_duration_sec: Optional[int] = None
    score: Optional[float] = None
    class Config:
        from_attributes = True

class HistoryResponse(BaseModel):
    sessions: List[SessionSummary]

class ScoresResponse(BaseModel):
    session_id: int
    technical: float
    communication: float
    confidence: float
    relevance: float
    structure: float
    overall: float
    ai_feedback: Optional[str]
    # Analytics fields
    total_duration_sec: Optional[int] = None
    time_spent_sec: Optional[int] = None
    average_time_per_question: Optional[float] = None
    coding_time_sec: Optional[int] = None
    speaking_time_sec: Optional[int] = None
    thinking_time_sec: Optional[int] = None
    idle_time_sec: Optional[int] = None
    camera_active_sec: Optional[int] = None
    fullscreen_active_sec: Optional[int] = None
    tab_switch_count: Optional[int] = None
    warning_count: Optional[int] = None

class AnalyticsUpdateRequest(BaseModel):
    time_spent_sec: int
    average_time_per_question: Optional[float] = None
    coding_time_sec: Optional[int] = None
    speaking_time_sec: Optional[int] = None
    thinking_time_sec: Optional[int] = None
    idle_time_sec: Optional[int] = None
    camera_active_sec: Optional[int] = None
    fullscreen_active_sec: Optional[int] = None
    tab_switch_count: Optional[int] = None
    warning_count: Optional[int] = None

class TranscriptQuestion(BaseModel):
    question_text: str
    transcript: Optional[str]
    ai_feedback: Optional[str]
    scores: Optional[AnswerScores]
    time_spent_sec: Optional[int] = None

class TranscriptResponse(BaseModel):
    questions: List[TranscriptQuestion]

class DomainProgress(BaseModel):
    domain: str
    sessions_count: int
    avg_overall: float

class ProgressResponse(BaseModel):
    total_sessions: int
    avg_overall: Optional[float]
    best_domain: Optional[str]
    streak: int
    domains: List[DomainProgress]

class UpdateProfileRequest(BaseModel):
    name: str
    email: str

class ProfileResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str
    created_at: datetime
    class Config:
        from_attributes = True

class AdminUserItem(BaseModel):
    id: int
    name: str
    email: str
    role: str
    created_at: datetime
    session_count: int = 0
    class Config:
        from_attributes = True

class AdminUsersResponse(BaseModel):
    users: List[AdminUserItem]

class AdminStatsResponse(BaseModel):
    total_users: int
    total_sessions: int
    sessions_today: int
    avg_score: Optional[float]
    domain_distribution: Dict[str, int]
    recent_activity: List[Dict[str, Any]]

class HealthService(BaseModel):
    api: bool = True
    database: bool = True
    openai: bool = True
    whisper: bool = True

class HealthResponse(BaseModel):
    status: str
    services: HealthService
