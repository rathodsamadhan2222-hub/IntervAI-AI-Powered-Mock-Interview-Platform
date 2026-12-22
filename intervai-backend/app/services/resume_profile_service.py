import json
from sqlalchemy.orm import Session
from app.models.resume import Resume, ResumeProfile, ResumeProject, ResumeSkill
from app.services.resume_parser import parse_resume_file
from app.services.resume_ai import extract_profile_from_resume

def process_and_save_resume(db: Session, user_id: int, filename: str, file_bytes: bytes) -> ResumeProfile:
    """
    Orchestrate parsing of the uploaded file bytes, extract structured intelligence,
    save to database models, and ensure raw file is not saved permanently.
    """
    # 1. Parse file bytes to extract raw text (throws ValueError on file size > 5MB or invalid format)
    raw_text = parse_resume_file(filename, file_bytes)
    
    # 2. Check if a resume already exists for the user.
    # If the raw text is exactly the same, we reuse the existing profile (caching/performance optimization).
    existing_resume = db.query(Resume).filter(Resume.user_id == user_id).first()
    if existing_resume and existing_resume.raw_text == raw_text:
        # Avoid repeated AI call, return the existing profile
        if existing_resume.profile:
            return existing_resume.profile
            
    # 3. Clean up any existing resume and profile for the user since they uploaded a new/changed resume
    if existing_resume:
        db.delete(existing_resume)
        db.commit()

    # 4. Invoke OpenRouter GPT-4o-Mini to extract structured intelligence
    profile_data = extract_profile_from_resume(raw_text)
    
    # 5. Create Resume model
    new_resume = Resume(
        user_id=user_id,
        filename=filename,
        raw_text=raw_text
    )
    db.add(new_resume)
    db.commit()
    db.refresh(new_resume)
    
    # 6. Create ResumeProfile model
    new_profile = ResumeProfile(
        resume_id=new_resume.id,
        candidate_name=profile_data.get("candidate_name"),
        role=profile_data.get("role"),
        experience=profile_data.get("experience"),
        resume_score=profile_data.get("resume_score", 70),
        coding_language=profile_data.get("coding_language", "Python"),
        target_role=profile_data.get("target_role"),
        strengths=json.dumps(profile_data.get("strengths", [])),
        weak_areas=json.dumps(profile_data.get("weak_areas", [])),
        difficulty=profile_data.get("difficulty", "medium")
    )
    db.add(new_profile)
    db.commit()
    db.refresh(new_profile)
    
    # 7. Create ResumeProject models
    for proj in profile_data.get("projects", []):
        new_proj = ResumeProject(
            profile_id=new_profile.id,
            title=proj.get("title", "Project"),
            description=proj.get("description"),
            technologies=json.dumps(proj.get("technologies", [])),
            complexity=proj.get("complexity", "Medium"),
            architecture=proj.get("architecture")
        )
        db.add(new_proj)
        
    # 8. Create ResumeSkill models
    skills_dict = profile_data.get("skills", {})
    for category, skills_list in skills_dict.items():
        # Map JSON categories to friendly names
        cat_map = {
            "languages": "Programming Languages",
            "frameworks": "Frameworks",
            "libraries": "Libraries",
            "databases": "Databases",
            "cloud": "Cloud",
            "devops": "DevOps"
        }
        friendly_category = cat_map.get(category, category.capitalize())
        for skill_name in skills_list:
            new_skill = ResumeSkill(
                profile_id=new_profile.id,
                name=skill_name,
                category=friendly_category
            )
            db.add(new_skill)
            
    db.commit()
    db.refresh(new_profile)
    return new_profile


def get_user_resume_profile(db: Session, user_id: int) -> ResumeProfile:
    """Fetch the cached resume profile of the user directly from DB."""
    resume = db.query(Resume).filter(Resume.user_id == user_id).first()
    if resume:
        return resume.profile
    return None


def update_user_resume_profile(db: Session, user_id: int, profile_updates: dict) -> ResumeProfile:
    """Update profile parameters: remove skills, change role, change experience, etc."""
    profile = get_user_resume_profile(db, user_id)
    if not profile:
        raise ValueError("No resume profile exists to update.")
        
    # Update candidate fields
    if "role" in profile_updates:
        profile.role = profile_updates["role"]
    if "experience" in profile_updates:
        profile.experience = profile_updates["experience"]
        # Recalculate difficulty adaptively based on experience level update
        exp_tier = profile_updates["experience"]
        diff_map = {
            "Student": "easy",
            "Intern": "medium",
            "Experienced": "medium",
            "Senior": "hard"
        }
        profile.difficulty = diff_map.get(exp_tier, "medium")
    if "coding_language" in profile_updates:
        profile.coding_language = profile_updates["coding_language"]
        
    # Handle removing skills
    if "remove_skill_id" in profile_updates:
        skill_id = profile_updates["remove_skill_id"]
        skill_to_remove = db.query(ResumeSkill).filter(
            ResumeSkill.profile_id == profile.id,
            ResumeSkill.id == skill_id
        ).first()
        if skill_to_remove:
            db.delete(skill_to_remove)
            
    db.commit()
    db.refresh(profile)
    return profile
