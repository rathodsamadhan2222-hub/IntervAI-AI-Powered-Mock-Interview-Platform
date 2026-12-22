import json
from app.services.ai_service import get_client
from app.models.resume import ResumeProfile

RESUME_QUESTION_PROMPT = """You are an elite technical interviewer. Generate exactly {count} distinct interview questions for a candidate based strictly on their resume profile.

Candidate Profile:
- Target Role: {target_role}
- Experience Level: {experience} (Adaptive Difficulty: {difficulty})
- Core Skills: {skills}
- Projects Details:
{projects_details}

Do NOT generate generic interview questions. Questions MUST be personalized and deeply test the skills, frameworks, and projects listed above.

Generate questions using the following constraints:
1. For projects, generate questions covering Architecture, Optimization, Scaling, or Real-world scenarios (e.g. "Where would you use Redis in your IntervAI project?", "Explain the database schema of your Tourism App", etc.).
2. For core skills and frameworks, test deep concepts (e.g. "Explain Dependency Injection in FastAPI", "Explain React Fiber Architecture", "Explain Docker Networking").
3. Set the difficulty of each question aligned with the candidate's level: {difficulty}.

For each question, you MUST also generate:
1. An ideal reference answer.
2. A list of key concepts that are central to this question.
3. A list of expected keywords that the candidate should use.
4. The difficulty of this question.
5. A specific subtopic name.
6. Expected answer duration time in seconds (between 90 and 180 seconds).

Return ONLY a valid JSON array of objects. No markdown formatting outside of JSON, no notes, no extra text.

JSON format:
[
  {{
    "question_text": "Explain Dependency Injection in FastAPI and how you used it in your IntervAI project.",
    "reference_answer": "Dependency Injection in FastAPI allows you to declare dependencies that your endpoint needs...",
    "key_concepts": ["FastAPI", "Dependency Injection", "Depends", "Decoupling", "Testing Mocking"],
    "expected_keywords": ["depends", "dependency injection", "decoupling", "ioc"],
    "difficulty": "{difficulty}",
    "topic": "FastAPI & Frameworks",
    "expected_answer_time": 120
  }}
]"""

PROJECTS_DISCUSSION_PROMPT = """You are an elite technical interviewer. Generate exactly 2 personalized project-based discussion questions for a candidate based on their projects:
{projects_details}

Generate questions like:
- "Explain your biggest technical challenge in [Project Title]."
- "Why did you choose this architecture for [Project Title]?"
- "How would you scale [Project Title] to 1 million daily active users?"
- "What would you improve or refactor if you rebuilt [Project Title]?"

Return ONLY a valid JSON array of objects.

JSON format:
[
  {{
    "question_text": "...",
    "reference_answer": "...",
    "key_concepts": [],
    "expected_keywords": [],
    "difficulty": "{difficulty}",
    "topic": "Project Discussion",
    "expected_answer_time": 150
  }}
]"""

def generate_resume_based_questions(profile: ResumeProfile, count: int) -> list:
    """Generate personalized questions matching the candidate's projects, skills, and experience."""
    skills_list = [s.name for s in profile.skills]
    skills_str = ", ".join(skills_list)
    
    projects_list = []
    for p in profile.projects:
        tech_list = json.loads(p.technologies) if p.technologies else []
        proj_str = (
            f"- Title: {p.title}\n"
            f"  Description: {p.description}\n"
            f"  Tech: {', '.join(tech_list)}\n"
            f"  Complexity: {p.complexity}\n"
            f"  Architecture: {p.architecture}\n"
        )
        projects_list.append(proj_str)
    projects_details = "\n".join(projects_list) if projects_list else "None listed."
    
    difficulty_map = {
        "Student": "easy",
        "Intern": "easy to medium",
        "Experienced": "medium",
        "Senior": "medium to hard"
    }
    difficulty_str = difficulty_map.get(profile.experience, "medium")
    
    # We will generate (count - 2) technical concept / scenario questions, and 2 project discussion questions
    tech_count = max(1, count - 2)
    
    prompt = RESUME_QUESTION_PROMPT.format(
        count=tech_count,
        target_role=profile.target_role or profile.role or "Software Engineer",
        experience=profile.experience,
        difficulty=difficulty_str,
        skills=skills_str,
        projects_details=projects_details
    )
    
    questions = []
    try:
        response = get_client().chat.completions.create(
            model      = "openai/gpt-4o-mini",
            messages   = [{"role": "user", "content": prompt}],
            temperature= 0.5,
        )
        content = response.choices[0].message.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        questions = json.loads(content.strip())
    except Exception as e:
        print(f"[GPT-4o-Mini] generate_resume_based_questions tech part error: {e}")
        # Return generic fallback
        questions = [
            {
                "question_text": f"Explain a core architectural pattern you used in one of your projects using {profile.coding_language}.",
                "reference_answer": "Architecture design plays a vital role in scalability...",
                "key_concepts": ["Software Architecture", "Coding Patterns"],
                "expected_keywords": ["architecture", "scaling"],
                "difficulty": profile.difficulty,
                "topic": "System Architecture",
                "expected_answer_time": 120
            }
        ]
        
    # Generate the 2 project discussion questions
    disc_prompt = PROJECTS_DISCUSSION_PROMPT.format(
        projects_details=projects_details,
        difficulty=difficulty_str
    )
    
    try:
        response = get_client().chat.completions.create(
            model      = "openai/gpt-4o-mini",
            messages   = [{"role": "user", "content": disc_prompt}],
            temperature= 0.6,
        )
        content = response.choices[0].message.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        disc_questions = json.loads(content.strip())
        questions.extend(disc_questions[:2])
    except Exception as e:
        print(f"[GPT-4o-Mini] generate_resume_based_questions project discussion error: {e}")
        questions.extend([
            {
                "question_text": "What was the most challenging technical problem you solved in your projects, and how did you resolve it?",
                "reference_answer": "Describe a scenario where you faced debugging or performance blocks...",
                "key_concepts": ["Problem Solving", "Debugging"],
                "expected_keywords": ["challenge", "problem solving"],
                "difficulty": profile.difficulty,
                "topic": "Project Discussion",
                "expected_answer_time": 150
            },
            {
                "question_text": "How would you scale your project's data storage to support high concurrency?",
                "reference_answer": "Scaling databases involves sharding, caching, and read-replicas...",
                "key_concepts": ["Database Scaling", "Concurrency"],
                "expected_keywords": ["scaling", "cache", "database"],
                "difficulty": profile.difficulty,
                "topic": "Scaling & Systems",
                "expected_answer_time": 150
            }
        ])
        
    return questions[:count]
