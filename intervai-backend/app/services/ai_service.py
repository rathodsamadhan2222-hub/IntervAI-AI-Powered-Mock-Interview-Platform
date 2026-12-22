import json
import os
from app.core.config import settings

# Single lazy-loaded client — OpenRouter only
# GPT-4o via OpenRouter handles both question generation AND scoring
# No Whisper / No direct OpenAI needed
_client = None


def get_client():
    """Returns OpenAI-compatible client pointed at OpenRouter."""
    global _client
    if _client is None:
        from openai import OpenAI
        _client = OpenAI(
            api_key  = settings.OPENAI_API_KEY,
            base_url = "https://openrouter.ai/api/v1",
        )
    return _client


DOMAIN_CONTEXT = {
    "dsa"          : "Data Structures and Algorithms",
    "os"           : "Operating Systems",
    "dbms"         : "Database Management Systems and SQL",
    "cn"           : "Computer Networks",
    "system_design": "System Design and Architecture",
    "hr"           : "HR and Behavioral",
    "oops"         : "Object-Oriented Programming concepts",
    "web"          : "Web Development (HTML, CSS, JavaScript, frameworks)",
}


def generate_questions(domain: str, difficulty: str, count: int) -> list:
    """Generate interview questions + ideal reference answers + metadata using GPT-4o via OpenRouter."""
    domain_label = DOMAIN_CONTEXT.get(domain, domain)
    difficulty_guidance = {
        "easy"  : "freshman or internship level, fundamental concepts",
        "medium": "SDE-1 or campus placement level, intermediate depth",
        "hard"  : "SDE-2 or product company level, deep understanding required",
    }.get(difficulty, "intermediate")

    prompt = f"""You are an expert technical interviewer. Generate exactly {count} distinct interview questions for the domain: {domain_label}.
Difficulty: {difficulty_guidance}.

For each question, you MUST also generate:
1. An ideal reference answer.
2. A list of key concepts that are central to this question.
3. A list of expected keywords that the candidate should use.
4. The difficulty of this question (e.g. {difficulty}).
5. A specific subtopic name.
6. Expected answer duration time in seconds (e.g. between 90 and 180 seconds).
7. A list of follow-up concept areas for exploration.

Return ONLY a valid JSON array of objects. No markdown formatting outside of JSON, no notes, no extra text.

Example format:
[
  {{
    "question_text": "Explain JWT Authentication.",
    "reference_answer": "JWT (JSON Web Token) is a compact authentication mechanism...",
    "key_concepts": ["JWT", "Header", "Payload", "Signature", "Bearer Token", "Stateless Authentication", "Refresh Token"],
    "expected_keywords": ["jwt", "header", "payload", "signature", "stateless", "refresh token"],
    "difficulty": "{difficulty}",
    "topic": "Security & Auth",
    "expected_answer_time": 120,
    "follow_up_concept_areas": ["Refresh Tokens", "Token Storage", "CSRF/XSS"]
  }}
]"""

    try:
        response = get_client().chat.completions.create(
            model      = "openai/gpt-4o-mini",
            messages   = [{"role": "user", "content": prompt}],
            temperature= 0.7,
            max_tokens = 1200,
        )
        content = response.choices[0].message.content.strip()
        # Strip markdown fences if present
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        questions = json.loads(content.strip())
        if isinstance(questions, list):
            # Print generation logs (Step 11)
            for idx, q in enumerate(questions[:count], 1):
                print(f"[Question Generator] Question {idx} Generated: {q.get('question_text', '')[:40]}...")
                print(f"[Question Generator] Reference Answer Generated for Question {idx} (length: {len(q.get('reference_answer', ''))} chars)")
                print(f"[Question Generator] Concepts Generated for Question {idx}: {q.get('key_concepts', [])}")
                print(f"[Question Generator] Keywords Generated for Question {idx}: {q.get('expected_keywords', [])}")
            return questions[:count]
        else:
            raise ValueError("Response is not a JSON array")
    except Exception as e:
        print(f"[GPT-4o] generate_questions error: {e}")
        # Structured fallback questions matching MySQL schema requirements
        return [
            {
                "question_text": f"Explain the fundamental concepts of {domain_label}.",
                "reference_answer": f"The fundamental concepts of {domain_label} include its core components, default architectures, operational rules, and key use cases in application development.",
                "key_concepts": [domain_label, "Fundamentals", "Architecture"],
                "expected_keywords": [domain.lower(), "concepts", "basics"],
                "difficulty": difficulty,
                "topic": domain_label,
                "expected_answer_time": 120,
            },
            {
                "question_text": f"What are the key challenges in scaling {domain_label}?",
                "reference_answer": f"Scaling {domain_label} involves overcoming latency overheads, concurrency issues, resource limits, and data serialization constraints under high throughput.",
                "key_concepts": ["Scalability", "Latency", "Concurrency"],
                "expected_keywords": ["scaling", "latency", "concurrency", "performance"],
                "difficulty": difficulty,
                "topic": domain_label,
                "expected_answer_time": 120,
            },
            {
                "question_text": f"Describe a real-world application of {domain_label}.",
                "reference_answer": f"Real-world application of {domain_label} is found in high-performance web backends, caching layers, real-time message brokers, or event-driven microservices architecture.",
                "key_concepts": ["Real-world application", "Architecture", "Microservices"],
                "expected_keywords": ["production", "real-world", "application"],
                "difficulty": difficulty,
                "topic": domain_label,
                "expected_answer_time": 120,
            }
        ][:count]


def validate_question_data(q_data: dict, index: int, default_difficulty: str = "medium") -> dict:
    """
    Validates that a generated question dictionary has all required non-null fields.
    Raises ValueError if validation fails.
    Returns the cleaned/sanitized dictionary.
    """
    if not isinstance(q_data, dict):
        raise ValueError(f"Question {index} data must be a structured dictionary, got {type(q_data)}")
        
    question_text = q_data.get("question_text") or q_data.get("question")
    ref_answer = q_data.get("reference_answer")
    key_concepts = q_data.get("key_concepts")
    expected_keywords = q_data.get("expected_keywords")
    topic = q_data.get("topic")
    difficulty = q_data.get("difficulty") or default_difficulty
    expected_time = q_data.get("expected_answer_time") or 120

    if not question_text or not str(question_text).strip():
        raise ValueError(f"Question {index}: missing or empty 'question_text'")
    if not ref_answer or not str(ref_answer).strip():
        raise ValueError(f"Question {index}: missing or empty 'reference_answer'")
    if not isinstance(key_concepts, list) or not key_concepts:
        raise ValueError(f"Question {index}: missing, empty, or invalid 'key_concepts'")
    if not isinstance(expected_keywords, list) or not expected_keywords:
        raise ValueError(f"Question {index}: missing, empty, or invalid 'expected_keywords'")
    if not topic or not str(topic).strip():
        raise ValueError(f"Question {index}: missing or empty 'topic'")
    if not difficulty or not str(difficulty).strip():
        raise ValueError(f"Question {index}: missing or empty 'difficulty'")
        
    return {
        "question_text": str(question_text).strip(),
        "reference_answer": str(ref_answer).strip(),
        "key_concepts": [str(x).strip() for x in key_concepts if str(x).strip()],
        "expected_keywords": [str(x).strip() for x in expected_keywords if str(x).strip()],
        "topic": str(topic).strip(),
        "difficulty": str(difficulty).strip(),
        "expected_answer_time": int(expected_time),
    }


def score_answer(question: str, transcript: str, domain: str) -> dict:
    """Score a transcript across 5 dimensions using GPT-4o via OpenRouter."""
    if not transcript or len(transcript.strip()) < 5:
        return {
            "transcript" : transcript or "",
            "ai_feedback": "No answer was detected. Please speak clearly and try again.",
            "scores"     : {
                "technical"    : 0.0,
                "communication": 0.0,
                "confidence"   : 0.0,
                "relevance"    : 0.0,
                "structure"    : 0.0,
            }
        }

    domain_label = DOMAIN_CONTEXT.get(domain, domain)

    prompt = f"""You are an expert technical interviewer evaluating a candidate's answer.

Domain: {domain_label}
Question: {question}
Candidate Answer: {transcript}

Score the answer on 5 dimensions (each 0–10):
1. technical     — accuracy and depth of technical knowledge
2. communication — clarity and articulation
3. confidence    — assertiveness and certainty
4. relevance     — how directly it addresses the question
5. structure     — logical flow and organisation

Write 2-3 sentences of constructive feedback.

Return ONLY this exact JSON (no markdown, no extra text):
{{
  "technical": 7.5,
  "communication": 8.0,
  "confidence": 6.5,
  "relevance": 7.0,
  "structure": 7.5,
  "ai_feedback": "Your answer demonstrated..."
}}"""

    try:
        response = get_client().chat.completions.create(
            model      = "openai/gpt-4o",
            messages   = [{"role": "user", "content": prompt}],
            temperature= 0.3,
            max_tokens = 400,
        )
        content = response.choices[0].message.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        data = json.loads(content.strip())
        return {
            "transcript" : transcript,
            "ai_feedback": data.get("ai_feedback", "Good attempt. Keep practicing."),
            "scores"     : {
                "technical"    : float(data.get("technical",     5.0)),
                "communication": float(data.get("communication", 5.0)),
                "confidence"   : float(data.get("confidence",    5.0)),
                "relevance"    : float(data.get("relevance",     5.0)),
                "structure"    : float(data.get("structure",     5.0)),
            }
        }
    except Exception as e:
        print(f"[GPT-4o] score_answer error: {e}")
        return {
            "transcript" : transcript,
            "ai_feedback": "Your answer has been recorded. Keep practicing to improve.",
            "scores"     : {
                "technical"    : 5.0,
                "communication": 5.0,
                "confidence"   : 5.0,
                "relevance"    : 5.0,
                "structure"    : 5.0,
            }
        }


def generate_session_feedback(domain: str, avg_scores: dict) -> str:
    """Generate overall session feedback string."""
    weakest  = min(avg_scores, key=avg_scores.get)
    strongest= max(avg_scores, key=avg_scores.get)
    overall  = sum(avg_scores.values()) / len(avg_scores)

    if overall >= 8:
        return f"Excellent performance! You showed strong {strongest} skills. Keep it up."
    elif overall >= 6:
        return f"Good job overall. Your {strongest} was a highlight. Focus on improving {weakest} next time."
    else:
        return f"Keep practicing! Focus on improving your {weakest} in your next session."