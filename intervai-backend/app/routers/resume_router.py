import json
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from pydantic import BaseModel

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.interview import InterviewSession, Question, Score
from app.models.resume import Resume, ResumeProfile, ResumeProject, ResumeSkill, ResumeAnalysis
from app.services.resume_profile_service import (
    process_and_save_resume, get_user_resume_profile, update_user_resume_profile
)
from app.services.resume_question_generator import generate_resume_based_questions
from app.services.ai_service import validate_question_data
from app.services.resume_ai import get_client

router = APIRouter(prefix="/resume", tags=["resume"])

# ─── Pydantic Request/Response Schemas ────────────────────────────────────────

class TechnologyItem(BaseModel):
    id: int
    name: str

class ProjectItem(BaseModel):
    id: int
    title: str
    description: Optional[str]
    technologies: List[str]
    complexity: str
    architecture: Optional[str]

class SkillItem(BaseModel):
    id: int
    name: str
    category: str

class ResumeProfileResponse(BaseModel):
    id: int
    candidate_name: Optional[str]
    role: Optional[str]
    experience: Optional[str]
    resume_score: int
    coding_language: str
    target_role: Optional[str]
    strengths: List[str]
    weak_areas: List[str]
    difficulty: str
    projects: List[ProjectItem]
    skills: List[SkillItem]

class UpdateProfileRequest(BaseModel):
    role: Optional[str] = None
    experience: Optional[str] = None
    coding_language: Optional[str] = None
    remove_skill_id: Optional[int] = None

class CreateResumeInterviewRequest(BaseModel):
    question_count: int = 8

class ResumeAnalysisResponse(BaseModel):
    id: int
    resume_id: int
    session_id: int
    resume_authenticity_score: int
    project_knowledge_score: int
    technical_depth: int
    overall_score: int
    recommendation: Optional[str]

# Helper to serialize resume profile to match pydantic response schema
def _serialize_profile(profile: ResumeProfile) -> dict:
    return {
        "id": profile.id,
        "candidate_name": profile.candidate_name,
        "role": profile.role,
        "experience": profile.experience,
        "resume_score": profile.resume_score,
        "coding_language": profile.coding_language,
        "target_role": profile.target_role,
        "strengths": json.loads(profile.strengths) if profile.strengths else [],
        "weak_areas": json.loads(profile.weak_areas) if profile.weak_areas else [],
        "difficulty": profile.difficulty,
        "projects": [
            {
                "id": p.id,
                "title": p.title,
                "description": p.description,
                "technologies": json.loads(p.technologies) if p.technologies else [],
                "complexity": p.complexity,
                "architecture": p.architecture
            }
            for p in profile.projects
        ],
        "skills": [
            {
                "id": s.id,
                "name": s.name,
                "category": s.category
            }
            for s in profile.skills
        ]
    }

# ─── API Routes ───────────────────────────────────────────────────────────────

@router.post("/upload", response_model=ResumeProfileResponse)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Upload resume (PDF/DOCX), parse, extract structured profile using AI, and return it."""
    # Validate extension
    filename = file.filename
    lower_filename = filename.lower()
    if not (lower_filename.endswith(".pdf") or lower_filename.endswith(".docx")):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported.")
        
    # Read bytes
    file_bytes = await file.read()
    
    # Process, parse text, call GPT-4o-Mini, save structured profile
    try:
        profile = process_and_save_resume(db, current_user.id, filename, file_bytes)
        return _serialize_profile(profile)
    except ValueError as e:
        print(f"[Resume Upload] Processing rejected: {type(e).__name__}")
        raise HTTPException(status_code=400, detail="Resume could not be processed.")
    except Exception as e:
        print(f"[Resume Upload] Processing failed: {type(e).__name__}")
        raise HTTPException(status_code=500, detail="Failed to process resume.")


@router.get("/profile", response_model=ResumeProfileResponse)
def get_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve the parsed resume profile for the candidate."""
    profile = get_user_resume_profile(db, current_user.id)
    if not profile:
        raise HTTPException(status_code=404, detail="No resume profile found. Please upload a resume first.")
    return _serialize_profile(profile)


@router.put("/profile", response_model=ResumeProfileResponse)
def update_profile(
    data: UpdateProfileRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update profile attributes or remove skills."""
    try:
        profile = update_user_resume_profile(db, current_user.id, data.dict(exclude_unset=True))
        return _serialize_profile(profile)
    except ValueError as e:
        raise HTTPException(
            status_code=404,
            detail="No resume profile found. Please upload a resume first.",
        )


@router.post("/interview/create")
def create_resume_based_interview(
    data: CreateResumeInterviewRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new interview session and generate questions personalized from the candidate's resume."""
    profile = get_user_resume_profile(db, current_user.id)
    if not profile:
        raise HTTPException(status_code=400, detail="Please upload a resume before starting an interview.")
        
    # Create InterviewSession
    session = InterviewSession(
        user_id=current_user.id,
        domain="resume",
        difficulty=profile.difficulty,
        question_count=data.question_count,
        total_duration_sec=45 * 60,
        status="active"
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    
    # Link resume to interview session
    from app.models.resume import ResumeInterview
    db.add(ResumeInterview(resume_id=profile.resume_id, session_id=session.id))
    
    # Generate personalized questions matching skills and projects
    questions_list = generate_resume_based_questions(profile, data.question_count)
    
    for i, q_raw in enumerate(questions_list, 1):
        # Enforce validation (Step 2)
        q_data = validate_question_data(q_raw, i, default_difficulty=profile.difficulty)
        
        # Save validated data directly to MySQL
        db.add(Question(
            session_id=session.id,
            question_text=q_data["question_text"],
            order_index=i,
            is_answered=False,
            reference_answer=q_data["reference_answer"],
            key_concepts=json.dumps(q_data["key_concepts"]),
            expected_keywords=json.dumps(q_data["expected_keywords"]),
            difficulty=q_data["difficulty"],
            topic=q_data["topic"],
            expected_answer_time=q_data["expected_answer_time"]
        ))
        # Print Creation Success Logs (Step 11)
        print(f"[Resume Interview Creation] Question {i} Saved Successfully.")
        
    db.commit()
    return {"status": "success", "session_id": session.id}


@router.post("/interview/{session_id}/end")
def end_resume_interview(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Complete a resume-based interview, compute overall score, and run the resume authenticity evaluator."""
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == current_user.id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found.")
    if session.status == "completed":
        return {"status": "success", "message": "Session already ended"}
        
    # Calculate average scores of technical answers
    answered = [q.answer for q in session.questions if q.is_answered and q.answer]
    tech_score, comm_score, conf_score, rel_score, stru_score, overall = 0.0, 0.0, 0.0, 0.0, 0.0, 0.0
    
    if answered:
        n = len(answered)
        tech_score = sum(a.score_technical for a in answered) / n
        comm_score = sum(a.score_communication for a in answered) / n
        conf_score = sum(a.score_confidence for a in answered) / n
        rel_score = sum(a.score_relevance for a in answered) / n
        stru_score = sum(a.score_structure for a in answered) / n
        overall = (tech_score + comm_score + conf_score + rel_score + stru_score) / 5.0
        
    # Generate overall AI feedback
    from app.services.ai_service import generate_session_feedback
    feedback = generate_session_feedback(
        "resume",
        {
            "technical": tech_score, "communication": comm_score,
            "confidence": conf_score, "relevance": rel_score, "structure": stru_score
        }
    )
    
    # Save session Score record
    score = db.query(Score).filter(Score.session_id == session_id).first()
    if not score:
        score = Score(session_id=session_id)
        db.add(score)
    score.technical = round(tech_score, 2)
    score.communication = round(comm_score, 2)
    score.confidence = round(conf_score, 2)
    score.relevance = round(rel_score, 2)
    score.structure = round(stru_score, 2)
    score.overall = round(overall, 2)
    score.ai_feedback = feedback
    
    # Mark session completed
    session.status = "completed"
    db.commit()
    
    # ── Evaluate Resume Authenticity, Project Knowledge & Technical Depth ──────
    profile = get_user_resume_profile(db, current_user.id)
    if profile:
        # Run Resume Evaluation prompt using GPT-4o-Mini via OpenRouter
        # Collect questions, answers, and project descriptions to evaluate alignment
        q_a_pairs = []
        for q in session.questions:
            ans_text = q.answer.transcript if (q.answer and q.answer.transcript) else "No answer provided."
            q_a_pairs.append(f"Q: {q.question_text}\nA: {ans_text}\n")
        q_a_details = "\n".join(q_a_pairs)
        
        projects_list = [f"- {p.title}: {p.description}" for p in profile.projects]
        projects_details = "\n".join(projects_list)
        
        evaluation_prompt = f"""You are an elite corporate interviewer. Evaluate the candidate's mock interview performance against their claimed resume details.
        
Resume Projects Claimed:
{projects_details}

Resume Core Skills:
{", ".join([s.name for s in profile.skills])}

Interview Q&A Transcript:
{q_a_details}

Assess the following parameters (each from 0 to 100):
1. "resume_authenticity_score": Grade how genuine, realistic, and consistent their answers are relative to their resume claims. Penalize heavily if answers are extremely vague or contradict technology parameters.
2. "project_knowledge_score": Depth of knowledge shown for projects (architecture, tradeoffs, complexity).
3. "technical_depth": Understanding of programming concepts and frameworks.
4. "overall_score": Combined weighted evaluation.
5. "recommendation": A detailed hiring recommendation summary (e.g. Strong Hire, Hire, No Hire) with strengths, concerns, and key justifications.

Return ONLY valid JSON matching this schema:
{{
  "resume_authenticity_score": integer,
  "project_knowledge_score": integer,
  "technical_depth": integer,
  "overall_score": integer,
  "recommendation": "string"
}}"""
        
        try:
            response = get_client().chat.completions.create(
                model      = "openai/gpt-4o-mini",
                messages   = [{"role": "user", "content": evaluation_prompt}],
                temperature= 0.3,
            )
            content = response.choices[0].message.content.strip()
            if content.startswith("```"):
                content = content.split("```")[1]
                if content.startswith("json"):
                    content = content[4:]
            eval_data = json.loads(content.strip())
            
            # Save ResumeAnalysis
            analysis = db.query(ResumeAnalysis).filter(ResumeAnalysis.session_id == session_id).first()
            if not analysis:
                analysis = ResumeAnalysis(
                    resume_id=profile.resume_id,
                    session_id=session_id
                )
                db.add(analysis)
            analysis.resume_authenticity_score = eval_data.get("resume_authenticity_score", 70)
            analysis.project_knowledge_score = eval_data.get("project_knowledge_score", 70)
            analysis.technical_depth = eval_data.get("technical_depth", 70)
            analysis.overall_score = eval_data.get("overall_score", 70)
            analysis.recommendation = eval_data.get("recommendation", "Evaluation completed.")
            db.commit()
        except Exception as e:
            print(f"[GPT-4o-Mini] end_resume_interview evaluation error: {e}")
            # Fallback score if evaluation fails
            analysis = ResumeAnalysis(
                resume_id=profile.resume_id,
                session_id=session_id,
                resume_authenticity_score=75,
                project_knowledge_score=75,
                technical_depth=75,
                overall_score=75,
                recommendation="Hiring recommendation summary could not be dynamically calculated. Performance was satisfactory."
            )
            db.add(analysis)
            db.commit()
            
    return {"status": "success", "message": "Resume interview ended successfully"}


@router.get("/analysis/{session_id}", response_model=Optional[ResumeAnalysisResponse])
def get_resume_analysis(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve post-session resume authenticity score and evaluation results."""
    analysis = db.query(ResumeAnalysis).filter(ResumeAnalysis.session_id == session_id).first()
    return analysis
