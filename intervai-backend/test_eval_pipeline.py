"""
Full evaluation pipeline test - simulates what happens when a candidate submits an answer.
Tests: prompt building, OpenRouter API call, JSON parsing, score validation.
"""
from app.services.evaluation_service import _build_reference_prompt, _evaluate_with_openrouter, _extract_json, _validate_and_compute

ref_answer = (
    "A HashMap (or HashTable) is a data structure that maps keys to values using a hash function. "
    "The hash function computes an index into an array of buckets. Ideally, the hash function assigns "
    "each key to a unique bucket, but hash collisions can occur. Collisions are handled via separate "
    "chaining (linked list at each bucket) or open addressing (probe for next empty slot). "
    "Average time complexity for get/put/delete is O(1), but worst case is O(n) when all keys collide. "
    "Load factor determines when to resize (rehash) the table to maintain performance."
)

key_concepts = ["Hash Function", "Buckets", "Collision Handling", "Separate Chaining", "Load Factor", "O(1) Average"]
expected_keywords = ["hash", "bucket", "collision", "O(1)", "load factor", "rehash"]
transcript = "A HashMap stores key-value pairs. It uses a hash function to find the bucket index. When two keys hash to the same bucket, that's a collision and it's handled by chaining with a linked list."

prompt = _build_reference_prompt(
    question="Explain how a HashMap works internally.",
    reference_answer=ref_answer,
    key_concepts=key_concepts,
    expected_keywords=expected_keywords,
    transcript=transcript,
    difficulty="medium",
    domain="dsa"
)

print(f"Prompt length: {len(prompt)} chars (~{len(prompt)//4} tokens)")
print("Calling OpenRouter for evaluation...")

try:
    raw_text = _evaluate_with_openrouter(prompt)
    print(f"Got response ({len(raw_text)} chars):")
    print(raw_text[:500])
    
    data = _extract_json(raw_text)
    print("\nParsed JSON keys:", list(data.keys()))
    
    ev = _validate_and_compute(data, ref_answer=ref_answer)
    print(f"\nFinal evaluation:")
    print(f"  Overall Score: {ev['overall_score']}/100")
    print(f"  Grade: {ev['grade']}")
    print(f"  Hiring Rec: {ev['hiring_recommendation']}")
    print(f"  Similarity: {ev['similarity_percentage']}%")
    print(f"  Concept Coverage: {ev['concept_coverage']}%")
    print(f"  Follow-up: {ev['follow_up_question']}")
    print(f"  Ideal Answer set: {'yes' if ev['ideal_answer'] else 'NO - EMPTY!'}")
    print("\nEvaluation pipeline PASSED!")
except Exception as e:
    import traceback
    print(f"\nEvaluation pipeline FAILED: {type(e).__name__}: {e}")
    traceback.print_exc()
