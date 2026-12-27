
"""
coding_evaluation_service.py

Hybrid evaluation service for candidate coding submissions.

Scoring:
- Test case results: 70 points
- Algorithm complexity: 20 points
- Code quality: 10 points

AI provider: OpenRouter
"""

import json
import math
import re

from sqlalchemy.orm import Session

from app.models.coding import (
    CodingSubmission,
    CodingEvaluation,
    CodingQuestion,
)

from app.services.evaluation_service import (
    _assign_grade,
    _evaluate_with_openrouter,
)


def _clamp_score(value, minimum, maximum, field_name):
    """Validate and clamp an AI-generated score."""

    try:
        score = float(value)
    except (TypeError, ValueError):
        raise ValueError(
            f"Invalid numeric value for {field_name}."
        )

    if not math.isfinite(score):
        raise ValueError(
            f"Non-finite score returned for {field_name}."
        )

    return max(minimum, min(maximum, score))


def _parse_ai_response(raw_text: str) -> dict:
    """Parse and validate the OpenRouter JSON response."""

    if not isinstance(raw_text, str) or not raw_text.strip():
        raise ValueError(
            "OpenRouter returned an empty coding evaluation."
        )

    cleaned_text = raw_text.strip()

    # Remove optional Markdown JSON fences.
    if cleaned_text.startswith("```"):
        cleaned_text = re.sub(
            r"^```(?:json)?\s*",
            "",
            cleaned_text,
            flags=re.IGNORECASE,
        )
        cleaned_text = re.sub(
            r"\s*```$",
            "",
            cleaned_text,
        ).strip()

    # Parse JSON.
    try:
        data = json.loads(cleaned_text)

    except json.JSONDecodeError:
        # Allow JSON surrounded by harmless explanatory text.
        match = re.search(
            r"\{[\s\S]*\}",
            cleaned_text,
        )

        if not match:
            raise ValueError(
                "OpenRouter response did not contain valid JSON."
            )

        try:
            data = json.loads(match.group(0))
        except json.JSONDecodeError as exc:
            raise ValueError(
                "OpenRouter returned malformed JSON."
            ) from exc

    if not isinstance(data, dict):
        raise ValueError(
            "Coding evaluation response must be a JSON object."
        )

    required_fields = [
        "complexity_score",
        "code_quality_score",
    ]

    for field in required_fields:
        if field not in data:
            raise ValueError(
                f"Coding evaluation response is missing {field}."
            )

    return data


def _build_evaluation_prompt(
    question: CodingQuestion,
    submission: CodingSubmission,
    passed_cases: int,
    total_cases: int,
) -> str:
    """Build the AI code evaluation prompt."""

    return f"""
You are a Senior Technical Lead evaluating a coding interview solution.

Evaluate algorithmic complexity and code quality.

IMPORTANT RULES:
- Do NOT calculate test-case correctness.
- Correctness is already determined by hidden test cases.
- Do NOT invent code behavior.
- Base your analysis on the submitted source code.
- Be strict and objective.
- Return only valid JSON.
- Never include Markdown fences.

CODING PROBLEM:

Title:
{question.title}

Description:
{question.description}

Constraints:
{question.constraints}

Expected optimal time complexity:
{question.expected_time_complexity}

Expected optimal space complexity:
{question.expected_space_complexity}

CANDIDATE SUBMISSION:

Language:
{submission.language}

Source code:
\"\"\"
{submission.source_code}
\"\"\"

Execution results:
Passed test cases: {passed_cases}/{total_cases}

Execution time:
{submission.execution_time}s

EVALUATION CRITERIA:

1. COMPLEXITY SCORE (0-20)

18-20:
Optimal algorithm and complexity.

14-17:
Good approach with minor inefficiencies.

10-13:
Brute-force or inefficient approach.

0-9:
Poor, incomplete, or highly inefficient algorithm.

2. CODE QUALITY SCORE (0-10)

9-10:
Excellent readability, naming, structure, and maintainability.

7-8:
Good code with minor issues.

5-6:
Readable but contains noticeable quality problems.

0-4:
Poor readability, structure, or maintainability.

3. TIME COMPLEXITY

Identify the actual asymptotic time complexity.

4. SPACE COMPLEXITY

Identify the actual auxiliary space complexity.

5. OPTIMIZATION SUGGESTIONS

Provide concrete improvements based on the submitted code.

6. FEEDBACK

Give concise, constructive technical feedback.

RETURN EXACTLY THIS JSON STRUCTURE:

{{
    "complexity_score": 18,
    "code_quality_score": 9,
    "estimated_time_complexity": "O(n)",
    "estimated_space_complexity": "O(1)",
    "optimization_suggestions": "Explain concrete improvements.",
    "feedback": "Explain the strengths and weaknesses of the solution."
}}
"""


def evaluate_coding_submission(
    submission_id: int,
    db: Session,
) -> dict:
    """
    Evaluate a coding submission and persist its evaluation.

    Test case score: 70 points.
    Complexity score: 20 points.
    Code quality score: 10 points.
    """

    # --------------------------------------------------
    # 1. Retrieve submission
    # --------------------------------------------------

    submission = (
        db.query(CodingSubmission)
        .filter(CodingSubmission.id == submission_id)
        .first()
    )

    if not submission:
        raise ValueError(
            f"Submission ID {submission_id} not found."
        )

    # --------------------------------------------------
    # 2. Retrieve coding question
    # --------------------------------------------------

    question = (
        db.query(CodingQuestion)
        .filter(
            CodingQuestion.id == submission.question_id
        )
        .first()
    )

    if not question:
        raise ValueError(
            f"Coding Question ID {submission.question_id} not found."
        )

    # --------------------------------------------------
    # 3. Calculate deterministic test-case score
    # --------------------------------------------------

    total_cases = submission.total_test_cases or 0
    passed_cases = submission.test_cases_passed or 0

    if total_cases < 0 or passed_cases < 0:
        raise ValueError(
            "Test case counts cannot be negative."
        )

    if passed_cases > total_cases:
        raise ValueError(
            "Passed test cases cannot exceed total test cases."
        )

    if total_cases == 0:
        raise ValueError(
            "Cannot evaluate a submission without test cases."
        )

    test_case_score = round(
        (passed_cases / total_cases) * 70.0,
        2,
    )

    # --------------------------------------------------
    # 4. Build AI evaluation prompt
    # --------------------------------------------------

    prompt = _build_evaluation_prompt(
        question=question,
        submission=submission,
        passed_cases=passed_cases,
        total_cases=total_cases,
    )

    # --------------------------------------------------
    # 5. Evaluate using OpenRouter
    # --------------------------------------------------

    try:
        raw_text = _evaluate_with_openrouter(prompt)

        data = _parse_ai_response(raw_text)

        complexity_score = _clamp_score(
            data["complexity_score"],
            0.0,
            20.0,
            "complexity_score",
        )

        code_quality_score = _clamp_score(
            data["code_quality_score"],
            0.0,
            10.0,
            "code_quality_score",
        )

        time_comp = str(
            data.get(
                "estimated_time_complexity",
                "N/A",
            )
        ).strip()

        space_comp = str(
            data.get(
                "estimated_space_complexity",
                "N/A",
            )
        ).strip()

        opt_suggestions = str(
            data.get(
                "optimization_suggestions",
                "No optimization suggestions provided.",
            )
        ).strip()

        feedback_text = str(
            data.get(
                "feedback",
                "No evaluation feedback provided.",
            )
        ).strip()

        if not time_comp:
            time_comp = "N/A"

        if not space_comp:
            space_comp = "N/A"

        if not opt_suggestions:
            opt_suggestions = "No optimization suggestions provided."

        if not feedback_text:
            feedback_text = "No evaluation feedback provided."

        print(
            "[CodingEvaluationService] OpenRouter evaluation succeeded. "
            f"Submission: {submission_id}, "
            f"Test cases: {passed_cases}/{total_cases}, "
            f"Complexity: {complexity_score}/20, "
            f"Code quality: {code_quality_score}/10"
        )

    except Exception as exc:
        print(
            "[CodingEvaluationService] OpenRouter evaluation failed. "
            f"Submission: {submission_id}, "
            f"Error: {type(exc).__name__}: {exc}"
        )
        raise

    # --------------------------------------------------
    # 6. Calculate overall score
    # --------------------------------------------------

    overall_score = round(
        test_case_score
        + complexity_score
        + code_quality_score,
        2,
    )

    grade = _assign_grade(overall_score)

    # --------------------------------------------------
    # 7. Persist evaluation in database
    # --------------------------------------------------

    try:
        existing_eval = (
            db.query(CodingEvaluation)
            .filter(
                CodingEvaluation.submission_id == submission_id
            )
            .first()
        )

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
            db.refresh(existing_eval)

            return _to_dict(existing_eval)

        coding_eval = CodingEvaluation(
            submission_id=submission_id,
            test_case_score=test_case_score,
            complexity_score=complexity_score,
            code_quality_score=code_quality_score,
            overall_score=overall_score,
            grade=grade,
            time_complexity=time_comp,
            space_complexity=space_comp,
            optimization_suggestions=opt_suggestions,
            feedback=feedback_text,
        )

        db.add(coding_eval)
        db.commit()
        db.refresh(coding_eval)

        return _to_dict(coding_eval)

    except Exception:
        db.rollback()
        raise


def _to_dict(eval_obj: CodingEvaluation) -> dict:
    """Convert a CodingEvaluation database object into a dictionary."""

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
        "feedback": eval_obj.feedback,
    }
