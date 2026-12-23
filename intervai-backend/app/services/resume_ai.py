import json
from app.services.ai_service import get_client

RESUME_EXTRACTION_PROMPT = """You are an expert ATS (Applicant Tracking System) parser and technical profile analyzer.
Analyze the following raw resume text and generate a structured JSON profile.

You must extract and generate:
1. Basic info: Candidate Name, Role, Target Role, Experience level (must be exactly one of: "Student", "Intern", "Experienced", "Senior").
2. Preferred coding language (e.g. "Python", "Java", "C++", "JavaScript", "Go", "Rust"). Default to "Python" if not obvious.
3. Adaptive Difficulty assessment:
   - "easy" if experience is "Student"
   - "medium" if experience is "Intern" or "Experienced"
   - "hard" if experience is "Senior"
4. Overall resume profile score (0 to 100) based on achievements, layout description, clarity, and tech alignment.
5. Structured Skills categorization into:
   - Programming Languages
   - Frameworks
   - Libraries
   - Databases
   - Cloud
   - DevOps
6. Strengths (at least 3 key architectural or professional strengths) and Weak Areas (at least 3 key skill gaps or areas for technical depth improvement).
7. Projects: A list of projects mentioned. For each project, extract:
   - Title
   - Summary/Description
   - Technologies used (list)
   - Complexity tier ("Low", "Medium", "High")
   - Project Architecture analysis (e.g. MVC, Monolith, Serverless, Microservices, Event-Driven).

Return ONLY valid JSON. Do not write any introduction, markdown formatting outside of JSON, or markdown ticks.

JSON Output Schema:
{
  "candidate_name": "string or null",
  "role": "string or null",
  "experience": "Student | Intern | Experienced | Senior",
  "resume_score": integer,
  "coding_language": "string",
  "target_role": "string or null",
  "strengths": ["string", "string", ...],
  "weak_areas": ["string", "string", ...],
  "difficulty": "easy | medium | hard",
  "skills": {
    "languages": ["string", ...],
    "frameworks": ["string", ...],
    "libraries": ["string", ...],
    "databases": ["string", ...],
    "cloud": ["string", ...],
    "devops": ["string", ...]
  },
  "projects": [
    {
      "title": "string",
      "description": "string",
      "technologies": ["string", ...],
      "complexity": "Low | Medium | High",
      "architecture": "string"
    }
  ]
}

Resume Text:
\"\"\"
{resume_text}
\"\"\""""

def _parse_json_from_ai_response(content: str) -> dict:
    """
    Robustly extract a JSON dict from an AI response string.
    Handles: plain JSON, ```json ... ```, ``` ... ```, extra leading/trailing text.
    Raises ValueError if no valid dict can be extracted.
    """
    import re
    text = content.strip()

    # 1. Try stripping markdown code fences (``` or ```json)
    fence_match = re.search(r"```(?:json)?\s*([\s\S]+?)```", text)
    if fence_match:
        text = fence_match.group(1).strip()

    # 2. Try to find the outermost JSON object in the text
    brace_start = text.find("{")
    brace_end = text.rfind("}")
    if brace_start != -1 and brace_end != -1 and brace_end > brace_start:
        text = text[brace_start:brace_end + 1]

    parsed = json.loads(text)

    if not isinstance(parsed, dict):
        raise ValueError(f"Expected a JSON object, got {type(parsed).__name__}")

    return parsed


def extract_profile_from_resume(resume_text: str) -> dict:
    """Analyze resume text and extract candidate profile JSON using GPT-4o Mini via OpenRouter."""
    prompt = RESUME_EXTRACTION_PROMPT.replace("{resume_text}", resume_text)

    FALLBACK = {
        "candidate_name": "Candidate",
        "role": "Software Engineer",
        "experience": "Experienced",
        "resume_score": 70,
        "coding_language": "Python",
        "target_role": "Software Engineer",
        "strengths": ["Software Engineering Fundamentals", "Problem Solving", "Adaptability"],
        "weak_areas": ["System Design Scalability", "Cloud Infrastructure", "Advanced Security Concepts"],
        "difficulty": "medium",
        "skills": {
            "languages": ["Python", "JavaScript"],
            "frameworks": ["Django", "React"],
            "libraries": [],
            "databases": ["PostgreSQL"],
            "cloud": ["AWS"],
            "devops": ["Docker"]
        },
        "projects": []
    }

    try:
        response = get_client().chat.completions.create(
            model="openai/gpt-4o-mini",
            messages=[{"role": "user", "content": prompt}],
            temperature=0.1,
        )
        content = response.choices[0].message.content.strip()

        parsed_data = _parse_json_from_ai_response(content)
        print("[GPT-4o-Mini] Resume profile extraction completed successfully.")

        # Ensure required fallback lists and structures exist
        parsed_data.setdefault("strengths", [])
        parsed_data.setdefault("weak_areas", [])
        parsed_data.setdefault("skills", {})
        parsed_data.setdefault("projects", [])
        parsed_data.setdefault("candidate_name", None)
        parsed_data.setdefault("role", None)
        parsed_data.setdefault("experience", "Experienced")
        parsed_data.setdefault("resume_score", 70)
        parsed_data.setdefault("coding_language", "Python")
        parsed_data.setdefault("target_role", None)
        parsed_data.setdefault("difficulty", "medium")

        return parsed_data

    except Exception as e:
        print(
            f"[GPT-4o-Mini] Resume profile extraction failed "
            f"({type(e).__name__}); using fallback profile."
        )
        return FALLBACK

