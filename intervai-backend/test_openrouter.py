from app.services.evaluation_service import _evaluate_with_openrouter
try:
    result = _evaluate_with_openrouter('Return ONLY valid JSON with one key: {"test": "ok"}')
    print('OpenRouter call OK, response length:', len(result))
    print('First 200 chars:', result[:200])
except Exception as e:
    print(f'OpenRouter FAILED: {type(e).__name__}: {e}')
