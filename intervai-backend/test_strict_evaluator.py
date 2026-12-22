import sys
import os

# Add project root to sys.path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.services.evaluation_service import _validate_and_compute

def run_tests():
    print("=== Running Strict Technical Evaluator Tests ===")

    # Test Case 1: Excellent Answer (High Score)
    data_excellent = {
        "technical_accuracy": 92.0,
        "concept_coverage": 95.0,
        "problem_solving": 90.0,
        "depth": 92.0,
        "real_world_knowledge": 90.0,
        "communication": 95.0,
        "decision": "Hire",
        "hire_recommendation": "Hire",
        "expected_concepts": ["HashMap", "Buckets", "Collision Handling"],
        "covered_concepts": ["HashMap", "Buckets", "Collision Handling"],
        "missing_concepts": [],
        "strengths": ["Clear understanding of hashtables"],
        "areas_for_improvement": [],
        "feedback": "Outstanding explanation of hashing.",
        "follow_up_question": "Explain load factor scaling.",
    }
    result_exc = _validate_and_compute(data_excellent, ref_answer="HashMap uses buckets and hash function...")
    
    print("\n[Test 1] Excellent Answer:")
    print(f"  Overall Score: {result_exc['overall_score']}")
    print(f"  Grade: {result_exc['grade']}")
    print(f"  Hiring Rec: {result_exc['hiring_recommendation']}")
    print(f"  Classification: {result_exc['answer_classification']}")
    
    assert result_exc["overall_score"] >= 90.0
    assert result_exc["grade"] in ("A", "A+")
    assert result_exc["hiring_recommendation"] == "Hire"
    assert result_exc["answer_classification"] == "COMPLETE_CORRECT"

    # Test Case 2: Automatic Fail Condition (Question Repeated or Reject Decision)
    data_fail = {
        "technical_accuracy": 90.0,
        "concept_coverage": 90.0,
        "problem_solving": 90.0,
        "depth": 90.0,
        "real_world_knowledge": 90.0,
        "communication": 90.0,
        "decision": "Reject",
        "hire_recommendation": "Reject",
        "expected_concepts": ["HashMap"],
        "covered_concepts": [],
        "missing_concepts": ["HashMap"],
        "strengths": [],
        "areas_for_improvement": [],
        "feedback": "Candidate repeated the question.",
        "follow_up_question": "Can you define hash tables?",
    }
    result_fail = _validate_and_compute(data_fail, ref_answer="HashMap uses buckets...")
    
    print("\n[Test 2] Automatic Fail Condition:")
    print(f"  Overall Score: {result_fail['overall_score']}")
    print(f"  Grade: {result_fail['grade']}")
    print(f"  Hiring Rec: {result_fail['hiring_recommendation']}")
    print(f"  Classification: {result_fail['answer_classification']}")
    
    assert result_fail["overall_score"] <= 10.0
    assert result_fail["grade"] == "F"
    assert result_fail["hiring_recommendation"] == "Reject"
    assert result_fail["answer_classification"] == "INCOMPLETE"

    # Test Case 3: Moderate Answer
    data_mod = {
        "technical_accuracy": 65.0,
        "concept_coverage": 60.0,
        "problem_solving": 60.0,
        "depth": 50.0,
        "real_world_knowledge": 50.0,
        "communication": 70.0,
        "decision": "Hire",
        "hire_recommendation": "Hire",
        "expected_concepts": ["HashMap", "Buckets", "Collision Handling"],
        "covered_concepts": ["HashMap"],
        "missing_concepts": ["Buckets", "Collision Handling"],
        "strengths": ["Basic understanding"],
        "areas_for_improvement": ["Missed scaling"],
        "feedback": "Average response.",
        "follow_up_question": "What is collision?",
    }
    result_mod = _validate_and_compute(data_mod, ref_answer="HashMap uses buckets...")
    
    print("\n[Test 3] Moderate Answer:")
    print(f"  Overall Score: {result_mod['overall_score']}")
    print(f"  Grade: {result_mod['grade']}")
    print(f"  Hiring Rec: {result_mod['hiring_recommendation']}")
    print(f"  Classification: {result_mod['answer_classification']}")
    
    assert 50.0 <= result_mod["overall_score"] <= 70.0
    assert result_mod["grade"] in ("C", "D", "F")

    print("\nAll unit tests passed successfully!")

if __name__ == "__main__":
    run_tests()
