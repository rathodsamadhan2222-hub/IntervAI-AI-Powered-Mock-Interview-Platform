"""
evaluation_service.py — Gemini AI evaluation service.

Responsibilities:
  1. Receive transcript + question + domain context
  2. Call Gemini 1.5 Flash with a detailed rubric prompt
  3. Validate and parse JSON response
  4. Calculate weighted overall score (0–100)
  5. Assign letter grade
  6. Save Evaluation row to DB
  7. Return structured dict

Exception handling: NEVER crashes the interview session.
If Gemini fails, returns a zeroed fallback evaluation.
"""

import json
import re
from datetime import datetime
from typing import Optional

from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.evaluation import Evaluation
from app.models.interview import Question

# ── Weight map (must sum to 1.0) ──────────────────────────────────────────────
WEIGHTS = {
    "technical_accuracy"    : 0.50,
    "problem_solving"       : 0.20,
    "answer_structure"      : 0.15,
    "real_world_knowledge"  : 0.15,
}

# ── Grade thresholds ──────────────────────────────────────────────────────────
def _assign_grade(score: float) -> str:
    if score >= 95: return "A+"
    if score >= 90: return "A"
    if score >= 85: return "A-"
    if score >= 80: return "B+"
    if score >= 75: return "B"
    if score >= 70: return "B-"
    if score >= 60: return "C"
    if score >= 50: return "D"
    return "F"


# ── Fallback evaluation (when Gemini fails) ───────────────────────────────────
def _fallback_evaluation() -> dict:
    return {
        "evaluation_status"    : "SUCCESS",
        "reason"               : None,
        "answer_classification": "PARTIALLY_CORRECT",
        "concept_coverage"     : 50,
        "expected_concepts"    : ["Expected concept analysis unavailable."],
        "covered_concepts"     : [],
        "missing_concepts"     : ["Unable to verify concept coverage."],
        "incorrect_concepts"   : [],
        "extra_useful_concepts": [],
        "technical_accuracy"   : 5.0,
        "problem_solving"      : 5.0,
        "answer_structure"     : 5.0,
        "real_world_knowledge" : 5.0,
        # Legacy/calculated scores
        "technical_score"      : 5.0,
        "problem_solving_score": 5.0,
        "communication_score"  : 5.0,
        "confidence_score"     : 5.0,
        "structure_score"      : 5.0,
        "real_world_score"     : 5.0,
        "overall_score"        : 50.0,
        "grade"                : "D",
        "strengths"            : ["Your answer was recorded successfully."],
        "weaknesses"           : ["Evaluation could not be completed due to a temporary error."],
        "missing_topics"       : ["Unable to analyze missing concepts."],
        "improvements"         : ["Please try again or contact support if the issue persists."],
        "ideal_answer"         : "Unable to generate ideal answer at this time.",
        "similarity_percentage": 50.0,
        "follow_up_question"   : "Could you elaborate on the core concept?",
        "follow_up_questions"  : ["Could you elaborate on the core concept?", "How would you handle scale?"],
        "interviewer_comment"  : "Answer recorded. Manual review recommended due to temporary evaluation error.",
        "hiring_recommendation": "Lean Hire",
    }


# ── Gemini client (lazy-loaded) ───────────────────────────────────────────────
_gemini_model = None

def _get_gemini_model():
    global _gemini_model
    if _gemini_model is None:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        _gemini_model = genai.GenerativeModel("gemini-1.5-flash")
    return _gemini_model


def _evaluate_with_openrouter(prompt: str) -> str:
    """Fallback evaluator calling GPT-4o-mini via OpenRouter when direct Gemini key is missing/invalid."""
    from app.services.ai_service import get_client
    response = get_client().chat.completions.create(
        model      = "openai/gpt-4o-mini",
        messages   = [{"role": "user", "content": prompt}],
        temperature= 0.3,
        max_tokens = 4096,
    )
    return response.choices[0].message.content.strip()


# ── Prompt builder ────────────────────────────────────────────────────────────
def _build_prompt(question: str, transcript: str, domain: str, difficulty: str) -> str:
    return f"""You are a Senior Software Engineer with 15+ years of experience conducting technical interviews at top product companies.
Your responsibility is NOT to evaluate English or communication.
Your responsibility is to determine whether the candidate actually understands the technical topic.
Be strict. Never inflate scores. Think exactly like a human interviewer.

Interview Context:
- Domain/Role: {domain}
- Difficulty Level: {difficulty}
- Interview Question: {question}
- Candidate Transcript Answer: {transcript}

STEP 1 — Understand the Question
Read the interview question carefully. Determine exactly what knowledge the interviewer expects.
Internally generate (Do NOT reveal chain of thought):
- Expected concepts
- Important keywords
- Required explanation
- Expected real-world examples
- Expected reasoning

STEP 2 — Compare Answer
Read the candidate answer. Identify:
- Correct concepts
- Missing concepts
- Incorrect concepts
- Misconceptions
- Hallucinations
- Irrelevant content

STEP 3 — Classify Answer
Classify the answer into exactly one of these choices:
- COMPLETE_CORRECT: Correct explanation, terminology, reasoning, examples, discussed edge cases, production considerations.
- PARTIALLY_CORRECT: Explained some concepts correctly, but missed important concepts.
- INCOMPLETE: Answer has correct parts but misses major concepts/flows.
- INCORRECT: Explanation has critical technical mistakes or factual errors.
- IRRELEVANT: Candidate answer is completely unrelated to the question (e.g. React explanation for database normalization).
- QUESTION_REPEATED: Candidate only repeats the question or says something tautological (e.g. "React Virtual DOM is React Virtual DOM").
- MEMORIZED_DEFINITION_ONLY: Candidate only gives the acronym expansion or direct dictionary definition (e.g. "JWT means JSON Web Token") without explanation, working, or flow.

STEP 4 — Apply Scoring Constraints
- QUESTION_REPEATED: technical_accuracy must be 0, overall_score must be between 0 and 10.
- IRRELEVANT: technical_accuracy must be 0, overall_score must be between 0 and 10.
- MEMORIZED_DEFINITION_ONLY: overall_score must be between 20 and 40.
- PARTIALLY_CORRECT: overall_score must be between 40 and 70.
- COMPLETE_CORRECT: overall_score must be between 80 and 100.
Very Important: Technical correctness has the highest priority. A well-written but technically incorrect answer must receive a LOW score. A short but technically correct answer should receive a HIGHER score than a long incorrect answer.

STEP 5 — Score Categories (0.0 to 10.0 each):
1. technical_accuracy: Correct concepts, terminology, explanation, reasoning, no misconceptions (50% weight).
2. problem_solving: Logical thinking, trade-offs, decision making, reasoning, approach (20% weight).
3. answer_structure: Logical order, clear explanation, no unnecessary repetition, easy to follow (15% weight).
4. real_world_knowledge: Production experience, best practices, performance, security, scalability, examples (15% weight).

STEP 6 — Follow-up Question
Generate exactly ONE follow-up question.
Important: The follow-up question MUST be generated ONLY from the candidate's missing concepts. Do NOT use predefined questions.
Examples:
- Question: Explain JWT. Candidate forgot Refresh Token. Follow-up: Why do we use Refresh Tokens with JWT?
- Question: Explain React Virtual DOM. Candidate forgot Reconciliation. Follow-up: Can you explain React's Reconciliation Algorithm?

Return ONLY a valid JSON object. No wrapper markdown, no notes, no comments.

JSON Output Format:
{{
  "answer_classification": "PARTIALLY_CORRECT",
  "concept_coverage": 66,
  "technical_accuracy": 6.5,
  "problem_solving": 5.0,
  "answer_structure": 7.0,
  "real_world_knowledge": 4.5,
  "overall_score": 62,
  "grade": "C",
  "expected_concepts": ["Concept A", "Concept B", "Concept C"],
  "covered_concepts": ["Concept A", "Concept B"],
  "missing_concepts": ["Concept C"],
  "incorrect_concepts": [],
  "strengths": ["Point A"],
  "weaknesses": ["Point B"],
  "improvements": ["Point C"],
  "ideal_answer": "Model answer explanation here...",
  "interviewer_comment": "Interviewer reasoning comment here...",
  "follow_up_question": "Why do we use..."
}}"""


def _build_reference_prompt(
    question: str,
    reference_answer: str,
    key_concepts: list,
    expected_keywords: list,
    transcript: str,
    difficulty: str,
    domain: str,
) -> str:
    concepts_str = ", ".join(key_concepts) if key_concepts else "N/A"
    keywords_str = ", ".join(expected_keywords) if expected_keywords else "N/A"

    return f"""You are a Senior Technical Interviewer at Google, Microsoft, Amazon, Meta, OpenAI, and Stripe.
Your job is NOT to encourage the candidate.
Your job is to critically evaluate their technical answer exactly like a real interviewer.
Be extremely strict.
Never inflate scores.
Never reward guessing.
Never reward confidence.
Never reward lengthy answers without technical content.
Only award marks when technical understanding is demonstrated.

Score as if this interview determines whether the candidate is hired.
A candidate must EARN every mark.
If uncertain, choose the LOWER score.

=========================================================
STRICT EVALUATION RULES
=========================================================
Compare the candidate's answer ONLY against the provided expected reference answer.
Do not compare against the question.
Do NOT require identical wording. Alternative correct explanations, examples, terminology and approaches should receive full credit if they are technically equivalent.
Evaluate ONLY the technical content. Ignore grammar, accent, pronunciation, filler words and speaking style unless they affect understanding.
Never hallucinate missing concepts.

=========================================================
AUTOMATIC FAIL CONDITIONS
=========================================================
Immediately return Grade F, Reject decision, and score <= 10 if ANY of these occur:
• Candidate repeats the question
• Candidate copies the prompt
• Candidate gives unrelated answer
• Candidate says "I don't know"
• Candidate says "Skip"
• Candidate answers with only one or two words
• Candidate uses filler without technical explanation
• Candidate gives random technical buzzwords
• Candidate contradicts fundamental concepts
• Candidate hallucinates incorrect facts
• Candidate avoids answering the question

=========================================================
STRICT SCORING SCALE
=========================================================
Score each of the evaluation criteria (technical_accuracy, concept_coverage, problem_solving, depth, real_world_knowledge, communication) from 0 to 100 using this strict scale:
0: No answer.
5: "I don't know."
10: Question repeated. Copied prompt. Random words. Meaningless answer.
20: Very weak answer. Almost no understanding.
30: Only definition. No explanation.
40: Explains one small concept correctly.
50: Understands basics but misses most concepts.
60: Moderate understanding. Several important concepts missing.
70: Good technical explanation. Minor mistakes.
80: Strong answer. Good examples.
90: Excellent technical depth. Almost complete.
100: Exceptional answer. Interview-ready. Better than most candidates.

Never give scores between 90 and 100 unless the answer is genuinely outstanding.

=========================================================
GRADE SCALE
=========================================================
The overall weighted score determines the Grade:
95-100  A+
90-94   A
80-89   B
70-79   C
60-69   D
Below 60 = F

=========================================================
EVALUATION CRITERIA WEIGHTS
=========================================================
Compute the overall "score" out of 100 using these weights:
- Technical Accuracy (30% weight)
- Concept Coverage (25% weight)
- Problem Solving (15% weight)
- Depth of Understanding (depth) (15% weight)
- Real-world Knowledge (10% weight)
- Communication (5% weight)

Calculate:
score = (technical_accuracy * 0.30) + (concept_coverage * 0.25) + (problem_solving * 0.15) + (depth * 0.15) + (real_world_knowledge * 0.10) + (communication * 0.05)

=========================================================
DYNAMIC FOLLOW-UP QUESTION
=========================================================
Generate exactly ONE follow-up question based ONLY on the missing concepts identified in the candidate's answer.
Do not use generic prompts like "Can you elaborate?". Make it specific to the technical missing concepts.

=========================================================
INTERVIEW DETAILS
=========================================================
- Domain/Role: {domain}
- Difficulty Level: {difficulty}
- Question: {question}
- Expected Reference Answer: {reference_answer}
- Expected Key Concepts: {concepts_str}
- Expected Keywords: {keywords_str}
- Candidate's Speech Transcript: {transcript}

Return ONLY a valid JSON object. No markdown fences, no notes, no extra text.
Do NOT copy the placeholder values below — compute every value from your actual analysis.

JSON Output Format:
{{
  "score": 0,
  "grade": "F",
  "decision": "Hire",
  "similarity": 0,
  "technical_accuracy": 0,
  "concept_coverage": 0,
  "problem_solving": 0,
  "depth": 0,
  "real_world_knowledge": 0,
  "communication": 0,
  "expected_concepts": [],
  "covered_concepts": [],
  "strengths": [],
  "missing_concepts": [],
  "incorrect_statements": [],
  "extra_useful_concepts": [],
  "feedback": "",
  "follow_up_question": "",
  "hire_recommendation": "No Hire"
}}"""


# ── JSON extraction helper ────────────────────────────────────────────────────
def _extract_json(text: str) -> dict:
    """Strip markdown fences and extract the first valid JSON object."""
    text = text.strip()
    # Remove ```json ... ``` or ``` ... ``` fences
    text = re.sub(r"```(?:json)?\s*", "", text).strip().rstrip("`").strip()
    # Try direct parse first
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        # Find first {...} block
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            return json.loads(match.group())
        raise


# ── Core evaluation function ──────────────────────────────────────────────────
def evaluate(
    question   : str,
    transcript : str,
    domain     : str,
    difficulty : str,
    session_id : int,
    question_id: int,
    answer_id  : int,
    db         : Session,
) -> dict:
    """
    Run Gemini evaluation for one answer and persist the result.

    Returns a dict with all evaluation fields suitable for the API response.
    Never raises — returns fallback on any error.
    """

    # Load Question details for reference-based evaluation
    question_obj = None
    ref_answer = ""
    key_concepts = []
    
    try:
        question_obj = db.query(Question).filter(Question.id == question_id).first()
        if question_obj:
            ref_answer = (question_obj.reference_answer or "").strip()
            try:
                key_concepts = json.loads(question_obj.key_concepts or "[]")
            except Exception:
                key_concepts = []
    except Exception as e_db:
        print(f"[EvaluationService] Database query for question failed: {e_db}")

    # ── Guard: empty or trivially short transcript ────────────────────────────
    if not transcript or len(transcript.strip()) < 5:
        # Structured failed outcome due to empty input, no fake scores
        ev_data = {
            "evaluation_status"    : "SUCCESS",
            "reason"               : None,
            "answer_classification": "INCOMPLETE",
            "concept_coverage"     : 0,
            "expected_concepts"    : key_concepts,
            "covered_concepts"     : [],
            "missing_concepts"     : key_concepts,
            "incorrect_concepts"   : [],
            "extra_useful_concepts": [],
            "technical_accuracy"   : 0.0,
            "problem_solving"      : 0.0,
            "answer_structure"     : 0.0,
            "real_world_knowledge" : 0.0,
            "technical_score"      : 0.0,
            "problem_solving_score": 0.0,
            "communication_score"  : 0.0,
            "confidence_score"     : 0.0,
            "structure_score"      : 0.0,
            "real_world_score"     : 0.0,
            "overall_score"        : 0.0,
            "grade"                : "F",
            "strengths"            : [],
            "weaknesses"           : ["No speech was detected for this answer."],
            "missing_topics"       : key_concepts,
            "improvements"         : ["Please make sure your microphone is working and speak clearly."],
            "ideal_answer"         : ref_answer,
            "similarity_percentage": 0.0,
            "follow_up_question"   : "Could you elaborate on the core technical concepts?",
            "follow_up_questions"  : [],
            "interviewer_comment"  : "No answer detected.",
            "hiring_recommendation": "Reject",
        }
        _save_evaluation(ev_data, session_id, question_id, answer_id, db)
        return ev_data

    # Enforce evaluation constraints: Reference answer is mandatory (Step 4)
    if not question_obj or not ref_answer:
        print("[EvaluationService] Ref answer missing. Failing evaluation.")
        ev_data = {
            "evaluation_status"    : "FAILED",
            "reason"               : "REFERENCE_ANSWER_NOT_FOUND",
            "answer_classification": "INCOMPLETE",
            "concept_coverage"     : 0,
            "expected_concepts"    : key_concepts,
            "covered_concepts"     : [],
            "missing_concepts"     : key_concepts,
            "incorrect_concepts"   : [],
            "extra_useful_concepts": [],
            "technical_accuracy"   : 0.0,
            "problem_solving"      : 0.0,
            "answer_structure"     : 0.0,
            "real_world_knowledge" : 0.0,
            "technical_score"      : 0.0,
            "problem_solving_score": 0.0,
            "communication_score"  : 0.0,
            "confidence_score"     : 0.0,
            "structure_score"      : 0.0,
            "real_world_score"     : 0.0,
            "overall_score"        : 0.0,
            "grade"                : "F",
            "strengths"            : [],
            "weaknesses"           : ["Reference answer unavailable."],
            "missing_topics"       : key_concepts,
            "improvements"         : [],
            "ideal_answer"         : ref_answer,
            "similarity_percentage": 0.0,
            "follow_up_question"   : "Could you elaborate on the core technical concepts?",
            "follow_up_questions"  : [],
            "interviewer_comment"  : "Reference answer is missing in the database.",
            "hiring_recommendation": "Reject",
        }
        _save_evaluation(ev_data, session_id, question_id, answer_id, db)
        return ev_data

    try:
        try:
            expected_keywords = json.loads(question_obj.expected_keywords or "[]")
        except Exception:
            expected_keywords = []

        # Print Evaluation Logs: Reference Answer Loaded (Step 11)
        print(f"[EvaluationService] Reference Answer Loaded for question_id={question_id}.")
        print(f"[EvaluationService] Reference Answer Length: {len(ref_answer)} characters.")

        prompt = _build_reference_prompt(
            question=question,
            reference_answer=ref_answer,
            key_concepts=key_concepts,
            expected_keywords=expected_keywords,
            transcript=transcript,
            difficulty=difficulty,
            domain=domain,
        )

        # ── Call AI (Retry Loop: Gemini → OpenRouter → Retry) ────────────────
        attempts = 2
        raw_text = None

        # A real Google AI Studio Gemini API key always starts with "AIza"
        has_gemini_key = (
            settings.GEMINI_API_KEY 
            and settings.GEMINI_API_KEY.strip() 
            and settings.GEMINI_API_KEY.strip().startswith("AIza")
        )
        
        for attempt in range(1, attempts + 1):
            try:
                print(f"[EvaluationService] Evaluation attempt {attempt}/{attempts} for question_id={question_id}...")

                if has_gemini_key:
                    try:
                        model = _get_gemini_model()
                        response = model.generate_content(
                            prompt,
                            generation_config={
                                "temperature"      : 0.3,
                                "max_output_tokens": 4096,
                            },
                        )
                        raw_text = response.text
                        print(f"[EvaluationService] Gemini direct call succeeded (attempt {attempt}).")
                    except Exception as e_direct:
                        print(f"[EvaluationService] Direct Gemini API failed: {e_direct}. Falling back to OpenRouter...")
                        raw_text = _evaluate_with_openrouter(prompt)
                        print(f"[EvaluationService] OpenRouter fallback succeeded (attempt {attempt}).")
                else:
                    print(f"[EvaluationService] Gemini key not configured (must start with AIza). Using OpenRouter.")
                    raw_text = _evaluate_with_openrouter(prompt)
                    print(f"[EvaluationService] OpenRouter call succeeded (attempt {attempt}).")
                
                if raw_text and raw_text.strip():
                    break
            except Exception as e_attempt:
                print(f"[EvaluationService] Attempt {attempt} failed: {type(e_attempt).__name__}: {e_attempt}")
                if attempt == attempts:
                    raise ValueError(f"AI evaluation failed after {attempts} attempts. Last error: {e_attempt}")

        # ── Parse + validate ──────────────────────────────────────────────────
        data = _extract_json(raw_text)
        ev_data = _validate_and_compute(data, ref_answer=ref_answer)

        # Print Evaluation Logs: Outcomes (Step 11)
        print(f"[EvaluationService] Similarity: {ev_data.get('similarity_percentage')}%")
        print(f"[EvaluationService] Coverage: {ev_data.get('concept_coverage')}%")
        print(f"[EvaluationService] Evaluation Completed for question_id={question_id}.")

    except Exception as e:
        import traceback
        print(f"[EvaluationService] Gemini error: {type(e).__name__}: {e}")
        traceback.print_exc()
        
        # Output structured failure error object, no fabricated/placeholder scores
        ev_data = {
            "evaluation_status"    : "FAILED",
            "reason"               : "EVALUATION_FAILED",
            "answer_classification": "INCOMPLETE",
            "concept_coverage"     : 0,
            "expected_concepts"    : key_concepts,
            "covered_concepts"     : [],
            "missing_concepts"     : key_concepts,
            "incorrect_concepts"   : [],
            "extra_useful_concepts": [],
            "technical_accuracy"   : 0.0,
            "problem_solving"      : 0.0,
            "answer_structure"     : 0.0,
            "real_world_knowledge" : 0.0,
            "technical_score"      : 0.0,
            "problem_solving_score": 0.0,
            "communication_score"  : 0.0,
            "confidence_score"     : 0.0,
            "structure_score"      : 0.0,
            "real_world_score"     : 0.0,
            "overall_score"        : 0.0,
            "grade"                : "F",
            "strengths"            : [],
            "weaknesses"           : ["AI evaluation failed to process this response."],
            "missing_topics"       : key_concepts,
            "improvements"         : ["Please review backend logs or retry the evaluation."],
            "ideal_answer"         : ref_answer,
            "similarity_percentage": 0.0,
            "follow_up_question"   : "AI evaluation failed.",
            "follow_up_questions"  : [],
            "interviewer_comment"  : "AI evaluation failed to process this response.",
            "hiring_recommendation": "Reject",
        }

    # ── Persist ───────────────────────────────────────────────────────────────
    try:
        _save_evaluation(ev_data, session_id, question_id, answer_id, db)
    except Exception as e:
        print(f"[EvaluationService] DB save error: {type(e).__name__}: {e}")

    return ev_data


# ── Similarity normalization helper ──────────────────────────────────────────
def _normalize_similarity(val) -> float:
    """Normalize similarity to 0-100 scale.
    Some models return 0.5 instead of 50 for percentages.
    If value is between 0 and 1, multiply by 100.
    """
    try:
        v = float(val)
        if 0.0 <= v <= 1.0:
            # Value is in 0-1 range (e.g. 0.5 means 50%)
            v = v * 100.0
        return max(0.0, min(100.0, v))
    except (TypeError, ValueError):
        return 0.0


# ── Validation + weighted score computation ───────────────────────────────────
def _validate_and_compute(data: dict, ref_answer: str = "") -> dict:
    """Clamp scores, apply strict technical criteria and fail conditions, assign grade."""

    def clamp(val, lo=0.0, hi=100.0) -> float:
        try:
            return max(lo, min(hi, float(val)))
        except (TypeError, ValueError):
            return 50.0

    def clamp100(val, lo=0.0, hi=100.0) -> float:
        try:
            return max(lo, min(hi, float(val)))
        except (TypeError, ValueError):
            return 50.0

    def safe_list(val) -> list:
        if isinstance(val, list):
            return [str(x) for x in val]
        return []

    # Get decision and recommendation
    decision = str(data.get("decision", "Reject")).strip()
    hire_recommendation = str(data.get("hire_recommendation", "Reject")).strip()

    # Get semantic fields
    expected_concepts = safe_list(data.get("expected_concepts"))
    covered_concepts = safe_list(data.get("covered_concepts"))
    missing_concepts = safe_list(data.get("missing_concepts"))
    incorrect_statements = safe_list(data.get("incorrect_statements") or data.get("incorrect_concepts"))
    extra_useful_concepts = safe_list(data.get("extra_useful_concepts"))

    # Compute concept coverage % internally
    expected_len = len(expected_concepts)
    if expected_len > 0:
        concept_coverage = int(clamp100((len(covered_concepts) / expected_len) * 100))
    else:
        concept_coverage = int(clamp100(data.get("concept_coverage", 50)))

    # Get criteria scores (each out of 100)
    ta  = clamp(data.get("technical_accuracy",     50))
    cc  = clamp(data.get("concept_coverage",        concept_coverage))
    ps  = clamp(data.get("problem_solving",        50))
    dp  = clamp(data.get("depth",                  50))
    rw  = clamp(data.get("real_world_knowledge", data.get("real_world", 50)))
    co  = clamp(data.get("communication",          50))

    # Check if AI explicitly returned a very low pre-computed score or
    # technical_accuracy <= 10 — these are the REAL automatic fail conditions
    # (question repeated, copied prompt, unrelated answer, "I don't know", etc.)
    # Do NOT trigger fail just because hire_recommendation = "Reject" (that's normal for low scores)
    ai_score_raw = data.get("score", None)
    is_automatic_fail = (
        ta <= 10.0 or 
        (ai_score_raw is not None and float(ai_score_raw) <= 15)
    )

    if is_automatic_fail:
        # Hard cap: automatic fail conditions mean score <= 10
        ta = min(ta, 10.0)
        cc = min(cc, 10.0)
        ps = min(ps, 10.0)
        dp = min(dp, 10.0)
        rw = min(rw, 10.0)
        co = min(co, 10.0)

    # Weighted overall score (0–100) based on criteria:
    # Technical Accuracy (30), Concept Coverage (25), Problem Solving (15), Depth (15), Real-world (10), Communication (5)
    overall = (ta * 0.30) + (cc * 0.25) + (ps * 0.15) + (dp * 0.15) + (rw * 0.10) + (co * 0.05)

    if is_automatic_fail:
        overall = min(overall, 10.0)

    # Grade thresholds: 95-100 A+, 90-94 A, 80-89 B, 70-79 C, 60-69 D, Below 60 = F
    overall = round(clamp100(overall), 2)
    
    if overall >= 95:
        grade = "A+"
    elif overall >= 90:
        grade = "A"
    elif overall >= 80:
        grade = "B"
    elif overall >= 70:
        grade = "C"
    elif overall >= 60:
        grade = "D"
    else:
        grade = "F"

    # Set hire_recommendation based on grade (not from AI output, to prevent incorrect defaults)
    if overall >= 80:
        hire_recommendation = "Strong Hire"
    elif overall >= 70:
        hire_recommendation = "Hire"
    elif overall >= 55:
        hire_recommendation = "Lean Hire"
    else:
        hire_recommendation = "No Hire"

    # Map legacy score properties for backward compatibility
    ts_legacy = ta
    ps_legacy = ps
    cs_legacy = co
    cf_legacy = clamp(data.get("confidence_score", ps))
    st_legacy = dp
    rw_legacy = rw

    # Get single follow-up question
    follow_up_question = str(data.get("follow_up_question", "")).strip()
    if not follow_up_question and data.get("follow_up_questions"):
        f_list = safe_list(data.get("follow_up_questions"))
        if f_list:
            follow_up_question = f_list[0]
            
    if not follow_up_question:
        follow_up_question = "Could you elaborate on the core technical concepts?"

    # Classification check based on performance
    classification = "PARTIALLY_CORRECT"
    if grade == "F":
        classification = "INCOMPLETE"
    elif grade in ("A", "A+"):
        classification = "COMPLETE_CORRECT"

    return {
        "answer_classification": classification,
        "concept_coverage"     : concept_coverage,
        "expected_concepts"    : expected_concepts,
        "covered_concepts"     : covered_concepts,
        "missing_concepts"     : missing_concepts,
        "incorrect_concepts"   : incorrect_statements,
        "extra_useful_concepts": extra_useful_concepts,
        "technical_accuracy"   : ta,
        "problem_solving"      : ps,
        "answer_structure"     : dp,  # Map depth of understanding to answer_structure column
        "real_world_knowledge" : rw,
        # Legacy/Calculated metrics
        "technical_score"      : ts_legacy,
        "problem_solving_score": ps_legacy,
        "communication_score"  : cs_legacy,
        "confidence_score"     : cf_legacy,
        "structure_score"      : st_legacy,
        "real_world_score"     : rw_legacy,
        "overall_score"        : overall,
        "grade"                : grade,
        "evaluation_status"    : "SUCCESS",
        "reason"               : None,
        "strengths"            : safe_list(data.get("strengths")) or ["Good attempt."],
        "weaknesses"           : safe_list(data.get("weaknesses")) or ["Needs improvement."],
        "missing_topics"       : missing_concepts or ["No concepts missed."],  # Legacy layout support
        "improvements"         : safe_list(data.get("areas_for_improvement") or data.get("improvements")) or ["Keep practicing."],
        "ideal_answer"         : ref_answer.strip(),
        "similarity_percentage": _normalize_similarity(data.get("similarity", data.get("similarity_percentage", concept_coverage))),
        "follow_up_question"   : follow_up_question,
        "follow_up_questions"  : [follow_up_question], # backward compatibility array list
        "interviewer_comment"  : str(data.get("feedback", data.get("interviewer_comment", ""))).strip() or "Keep practicing.",
        "hiring_recommendation": hire_recommendation,
    }


# ── DB persistence ────────────────────────────────────────────────────────────
def _save_evaluation(
    ev_data    : dict,
    session_id : int,
    question_id: int,
    answer_id  : int,
    db         : Session,
) -> None:
    """Insert or update the Evaluation row for this answer."""
    existing = db.query(Evaluation).filter(Evaluation.answer_id == answer_id).first()
    
    json_fields = (
        "strengths", "weaknesses", "missing_topics", "improvements", "follow_up_questions",
        "expected_concepts", "covered_concepts", "missing_concepts", "incorrect_concepts", "extra_useful_concepts"
    )
    
    if existing:
        for key, val in ev_data.items():
            if key in json_fields:
                setattr(existing, key, json.dumps(val))
            elif hasattr(existing, key):
                setattr(existing, key, val)
        db.commit()
        return

    evaluation = Evaluation(
        session_id             = session_id,
        question_id            = question_id,
        answer_id              = answer_id,
        evaluation_status      = ev_data.get("evaluation_status", "SUCCESS") or "SUCCESS",
        reason                 = ev_data.get("reason"),
        answer_classification  = ev_data["answer_classification"],
        concept_coverage       = ev_data["concept_coverage"],
        expected_concepts      = json.dumps(ev_data["expected_concepts"]),
        covered_concepts       = json.dumps(ev_data["covered_concepts"]),
        missing_concepts       = json.dumps(ev_data["missing_concepts"]),
        incorrect_concepts     = json.dumps(ev_data["incorrect_concepts"]),
        extra_useful_concepts  = json.dumps(ev_data["extra_useful_concepts"]),
        technical_accuracy     = ev_data["technical_accuracy"],
        problem_solving        = ev_data["problem_solving"],
        answer_structure       = ev_data["answer_structure"],
        real_world_knowledge   = ev_data["real_world_knowledge"],
        # Legacy/Calculated metrics
        technical_score        = ev_data["technical_score"],
        problem_solving_score  = ev_data["problem_solving_score"],
        communication_score    = ev_data["communication_score"],
        confidence_score       = ev_data["confidence_score"],
        structure_score        = ev_data["structure_score"],
        real_world_score       = ev_data["real_world_score"],
        overall_score          = ev_data["overall_score"],
        grade                  = ev_data["grade"],
        strengths              = json.dumps(ev_data["strengths"]),
        weaknesses             = json.dumps(ev_data["weaknesses"]),
        missing_topics         = json.dumps(ev_data["missing_topics"]),
        improvements           = json.dumps(ev_data["improvements"]),
        ideal_answer           = ev_data["ideal_answer"],
        similarity_percentage  = ev_data["similarity_percentage"],
        follow_up_question     = ev_data["follow_up_question"],
        follow_up_questions    = json.dumps(ev_data["follow_up_questions"]),
        hiring_recommendation  = ev_data["hiring_recommendation"],
        interviewer_comment    = ev_data["interviewer_comment"],
    )
    db.add(evaluation)
    db.commit()
