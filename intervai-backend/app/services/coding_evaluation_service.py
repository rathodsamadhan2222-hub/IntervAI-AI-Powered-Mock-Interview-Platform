"""
coding_evaluation_service.py — Hybrid evaluation service for candidate code submissions.

Combines deterministic test case scores (70%) with Gemini AI code review for
complexity analysis (20%) and code quality reviews (10%).
"""

import json
import re
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.coding import CodingSubmission, CodingEvaluation, CodingQuestion
from app.services.evaluation_service import _assign_grade, _get_gemini_model, _evaluate_with_openrouter


def evaluate_coding_submission(
    submission_id: int,
    db: Session
) -> dict:
    """
    Evaluates a candidate's coding submission.
    1. Reads execution results and calculates Test Case Score (70%).
    2. Spawns Gemini / OpenRouter to evaluate Complexity (20%) and Quality (10%).
    3. Persists CodingEvaluation record to DB and returns the evaluated fields.
    """
    submission = db.query(CodingSubmission).filter(CodingSubmission.id == submission_id).first()
    if not submission:
        raise ValueError(f"Submission ID {submission_id} not found")
        
    question = db.query(CodingQuestion).filter(CodingQuestion.id == submission.question_id).first()
    if not question:
        raise ValueError(f"Coding Question ID {submission.question_id} not found")

    # 1. Deterministic test case score (70% weight)
    total_cases = submission.total_test_cases
    passed_cases = submission.test_cases_passed
    
    test_case_score = 0.0
    if total_cases > 0:
        test_case_score = round((passed_cases / total_cases) * 70.0, 2)

    # 2. Build Prompt for Gemini AI Analysis
    prompt = f"""You are a Senior Technical Lead evaluating a candidate's coding interview solution.
Analyze the candidate's code quality and complexity. Do NOT decide correctness — correctness is already determined by hidden test cases.

Interview Coding Problem Details:
- Title: {question.title}
- Description: {question.description}
- Constraints: {question.constraints}
- Expected Optimal Time Complexity: {question.expected_time_complexity}
- Expected Optimal Space Complexity: {question.expected_space_complexity}

Candidate Submission Details:
- Language Used: {submission.language}
- Candidate Code:
\"\"\"
{submission.source_code}
\"\"\"
- Subprocess Test Case Results: Passed {passed_cases} out of {total_cases} test cases. (Execution time: {submission.execution_time}s)

Your Evaluation Task:
1. Complexity Review (0 to 20 points):
   - Assess if the candidate used an optimal approach.
   - Analyze the asymptotic Time Complexity and Space Complexity.
   - Score the complexity:
     - 18–20: Optimal algorithmic approach and complexity.
     - 14–17: Sub-optimal but correct approach (e.g. O(n log n) instead of O(n)).
     - 10–13: Brute-force approach with high time complexity (e.g. O(n^2) instead of O(n)).
     - 0–9: Algorithm is completely inefficient, incomplete, or fails to solve the logical boundaries.
     
2. Code Quality Review (0 to 10 points):
   - Assess readability, variable naming, modularity, comments, formatting, and redundancy (loops/duplicate blocks).
   - Score the quality:
     - 9–10: Extremely clean, readable, modular code.
     - 7–8: Good formatting, clear naming, minor redundancy.
     - 5–6: Readable but messy, duplicate loops, poor naming.
     - 0–4: Messy, hard to follow, high redundancy.

3. Optimization Suggestions:
   - Provide concrete code optimization guidelines and steps to improve the code.

4. Review Feedback:
   - Provide a constructive constructive coding analysis feedback for the candidate.

Return ONLY a valid JSON object. No markdown fences, no notes, no extra text.

JSON Output Schema:
{{
  "complexity_score": 18,
  "code_quality_score": 9,
  "estimated_time_complexity": "O(n)",
  "estimated_space_complexity": "O(1)",
  "optimization_suggestions": "Use a two-pointer approach to avoid nested loops...",
  "feedback": "The solution is clean, readable, and uses an optimal hash map to check matching targets in single pass."
}}"""

    # 3. Invoke Gemini / OpenRouter
    complexity_score = 10.0
    code_quality_score = 5.0
    time_comp = "N/A"
    space_comp = "N/A"
    opt_suggestions = "No suggestions available."
    feedback_text = "Good attempt. Code evaluation fallback completed."
    
    try:
        has_gemini_key = (
            settings.GEMINI_API_KEY 
            and settings.GEMINI_API_KEY.strip() 
            and "your-gemini-api-key-here" not in settings.GEMINI_API_KEY
        )
        
        if has_gemini_key:
            model = _get_gemini_model()
            response = model.generate_content(
                prompt,
                generation_config={
                    "temperature": 0.2,
                    "max_output_tokens": 1200,
                }
            )
            raw_text = response.text
        else:
            raw_text = _evaluate_with_openrouter(prompt)
            
        # Parse JSON output
        # Remove markdown wrappers if any
        if raw_text.strip().startswith("```"):
            raw_text = re.sub(r"```(?:json)?\s*", "", raw_text).strip().rstrip("`").strip()
            
        data = json.loads(raw_text)
        
        def clamp(val, lo, hi):
            return max(lo, min(hi, float(val)))
            
        complexity_score = clamp(data.get("complexity_score", 10.0), 0.0, 20.0)
        code_quality_score = clamp(data.get("code_quality_score", 5.0), 0.0, 10.0)
        time_comp = str(data.get("estimated_time_complexity", "N/A")).strip()
        space_comp = str(data.get("estimated_space_complexity", "N/A")).strip()
        opt_suggestions = str(data.get("optimization_suggestions", "")).strip()
        feedback_text = str(data.get("feedback", "")).strip()
        
    except Exception as e:
        print(f"[CodingEvaluationService] Gemini evaluation failed: {e}")
        # Default fallback values for AI scores

    # 4. Sum scores and assign grade
    overall_score = round(test_case_score + complexity_score + code_quality_score, 2)
    grade = _assign_grade(overall_score)
    
    # 5. Persist the Evaluation record
    existing_eval = db.query(CodingEvaluation).filter(CodingEvaluation.submission_id == submission_id).first()
    if existing_eval:
        existing_eval.test_case_score = test_case_score
        existing_eval.complexity_score = complexity_score
        existing_eval.code_quality_score = code_quality_score
        existing_eval.overall_score = overall_score
        existing_eval.grade = grade
        existing_eval.time_complexity = time_comp
        existing_eval.space_complexity = space_comp
        existing_eval.optimization_suggestions = opt_suggestions
        existing_eval.feedback = feedback_text
        db.commit()
        return _to_dict(existing_eval)
        
    coding_eval = CodingEvaluation(
        submission_id            = submission_id,
        test_case_score          = test_case_score,
        complexity_score         = complexity_score,
        code_quality_score       = code_quality_score,
        overall_score            = overall_score,
        grade                    = grade,
        time_complexity          = time_comp,
        space_complexity         = space_comp,
        optimization_suggestions = opt_suggestions,
        feedback                 = feedback_text
    )
    db.add(coding_eval)
    db.commit()
    db.refresh(coding_eval)
    
    return _to_dict(coding_eval)


def _to_dict(eval_obj: CodingEvaluation) -> dict:
    return {
        "id": eval_obj.id,
        "submission_id": eval_obj.submission_id,
        "test_case_score": eval_obj.test_case_score,
        "complexity_score": eval_obj.complexity_score,
        "code_quality_score": eval_obj.code_quality_score,
        "overall_score": eval_obj.overall_score,
        "grade": eval_obj.grade,
        "time_complexity": eval_obj.time_complexity,
        "space_complexity": eval_obj.space_complexity,
        "optimization_suggestions": eval_obj.optimization_suggestions,
        "feedback": eval_obj.feedback
    }
