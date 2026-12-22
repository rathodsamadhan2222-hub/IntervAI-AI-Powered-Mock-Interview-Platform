"""
coding_ai_service.py — AI service to generate coding challenges using GPT-4o via OpenRouter.
"""

import json
from app.core.config import settings
from app.services.ai_service import get_client, DOMAIN_CONTEXT

def generate_coding_questions(domain: str, difficulty: str) -> list[dict]:
    """
    Generates exactly CODING_QUESTION_COUNT (2) coding questions tailored to the domain.
    Difficulty progression: Q1 -> Medium, Q2 -> Medium/Hard depending on tier.
    Returns a list of dicts conforming to the database mapping.
    """
    domain_label = DOMAIN_CONTEXT.get(domain, domain)
    q2_diff = "hard" if (difficulty and difficulty.lower() in ["senior", "hard", "expert"]) else "medium"
    
    prompt = f"""You are an expert technical interviewer operating at a FAANG level.
Generate exactly {settings.CODING_QUESTION_COUNT} programming questions for the domain: {domain_label}.

Difficulty Progression:
- Question 1 MUST be 'medium' difficulty.
- Question 2 MUST be '{q2_diff}' difficulty.

For each question, you MUST generate:
1. Title
2. Detailed description (description text with full explanation)
3. Difficulty ('medium' or '{q2_diff}')
4. List of constraints (e.g. constraints on input sizes, values)
5. Optimal Expected Time Complexity (e.g. O(n), O(log n))
6. Optimal Expected Space Complexity (e.g. O(1), O(n))
7. Starter codes (templates) for Python, JavaScript, Java, C++.
8. Harness codes (full runnable wrapper main code) for Python, JavaScript, Java, C++.
9. Optimal solution code for Python, JavaScript, Java, C++.
10. Test cases: at least 6 test cases per question, including:
    - Sample cases (which will be visible to candidates)
    - Hidden test cases (basic cases, edge cases, large inputs, negative inputs, duplicate values, boundary conditions, performance cases)
    - The expected outputs must be identical for all languages.

Important Harness & Input-Output Design:
- Stdin Input Format: Design a simple, line-separated text format to pass arguments.
- The harness code must read this format from standard input (stdin/System.in/std::cin), call the candidate's function, and print the serialized result to standard output (stdout/System.out/std::cout) exactly.
- Make sure that for Python and JavaScript, the harness contains a placeholder `# {{CANDIDATE_CODE}}` which we will replace with candidate code.
- For Java, the harness must contain a `public class Main` wrapper with the `main` method that parses inputs, calls the `Solution` class, and prints the outputs. The candidate's starter code must be `public class Solution {{ ... }}`.
- For C++, the harness must contain the `int main()` parser, and the candidate's code must be `class Solution {{ ... }};`.

Return ONLY a valid JSON array of exactly {settings.CODING_QUESTION_COUNT} objects. No markdown formatting outside of JSON, no notes, no extra text.

JSON Schema:
[
  {{
    "title": "Two Sum II - Input Array Is Sorted",
    "description": "Given a 1-indexed array of integers numbers that is already sorted in non-decreasing order...",
    "difficulty": "medium",
    "constraints": ["2 <= numbers.length <= 3 * 10^4", "-1000 <= numbers[i] <= 1000"],
    "expected_time_complexity": "O(n)",
    "expected_space_complexity": "O(1)",
    "starter_codes": {{
      "python": "def solution(numbers, target):\n    return []",
      "javascript": "function solution(numbers, target) {{\n    return [];\n}}",
      "java": "public class Solution {{\n    public int[] solution(int[] numbers, int target) {{\n        return new int[]{{}};\n    }}\n}}",
      "cpp": "class Solution {{\npublic:\n    vector<int> solution(vector<int>& numbers, int target) {{\n        return {{}};\n    }}\n}};"
    }},
    "harnesses": {{
      "python": "import sys\n# {{CANDIDATE_CODE}}\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split('\\n')\n    n = int(lines[0])\n    nums = [int(x) for x in lines[1].split()] if n > 0 else []\n    target = int(lines[2])\n    res = solution(nums, target)\n    print(' '.join(map(str, res)))",
      "javascript": "const readline = require('readline');\n# {{CANDIDATE_CODE}}\nconst rl = readline.createInterface({{ input: process.stdin }});\nlet lines = [];\nrl.on('line', (line) => lines.push(line));\nrl.on('close', () => {{\n    const n = parseInt(lines[0]);\n    const nums = n > 0 ? lines[1].trim().split(/\\s+/).map(Number) : [];\n    const target = parseInt(lines[2]);\n    console.log(solution(nums, target).join(' '));\n}});",
      "java": "import java.util.Scanner;\n// {{CANDIDATE_CODE}}\npublic class Main {{\n    public static void main(String[] args) {{\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int target = sc.nextInt();\n        Solution sol = new Solution();\n        int[] res = sol.solution(nums, target);\n        System.out.print(res[0] + \" \" + res[1]);\n    }}\n}}",
      "cpp": "#include <iostream>\n#include <vector>\nusing namespace std;\n// {{CANDIDATE_CODE}}\nint main() {{\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> nums(n);\n    for(int i=0; i<n; ++i) cin >> nums[i];\n    int target; cin >> target;\n    Solution sol;\n    vector<int> res = sol.solution(nums, target);\n    if (!res.empty()) cout << res[0] << \" \" << res[1];\n    return 0;\n}}"
    }},
    "optimal_solutions": {{
      "python": "def solution(numbers, target):\n    l, r = 0, len(numbers) - 1\n    while l < r:\n        s = numbers[l] + numbers[r]\n        if s == target: return [l + 1, r + 1]\n        elif s < target: l += 1\n        else: r -= 1\n    return []",
      "javascript": "function solution(numbers, target) {{\n    let l = 0, r = numbers.length - 1;\n    while (l < r) {{\n        let sum = numbers[l] + numbers[r];\n        if (sum === target) return [l + 1, r + 1];\n        else if (sum < target) l++;\n        else r--;\n    }}\n    return [];\n}}",
      "java": "public class Solution {{\n    public int[] solution(int[] numbers, int target) {{\n        int l = 0, r = numbers.length - 1;\n        while (l < r) {{\n            int sum = numbers[l] + numbers[r];\n            if (sum == target) return new int[]{{l + 1, r + 1}};\n            else if (sum < target) l++;\n            else r--;\n        }}\n        return new int[]{{}};\n    }}\n}}",
      "cpp": "class Solution {{\npublic:\n    vector<int> solution(vector<int>& numbers, int target) {{\n        int l = 0, r = numbers.size() - 1;\n        while (l < r) {{\n            int sum = numbers[l] + numbers[r];\n            if (sum == target) return {{l + 1, r + 1}};\n            else if (sum < target) l++;\n            else r--;\n        }}\n        return {{}};\n    }}\n}};"
    }},
    "sample_cases": [
      {{
        "input": "4\n2 7 11 15\n9",
        "expected_output": "1 2",
        "explanation": "The sum of 2 and 7 is 9. Therefore index1 = 1, index2 = 2."
      }}
    ],
    "test_cases": [
      {{ "input": "4\n2 7 11 15\n9", "expected_output": "1 2", "is_hidden": false }},
      {{ "input": "3\n2 3 4\n6", "expected_output": "1 3", "is_hidden": false }},
      {{ "input": "2\n-1 0\n-1", "expected_output": "1 2", "is_hidden": true }},
      {{ "input": "5\n1 2 3 4 4\n8", "expected_output": "4 5", "is_hidden": true }},
      {{ "input": "3\n5 25 75\n100", "expected_output": "2 3", "is_hidden": true }},
      {{ "input": "2\n0 0\n0", "expected_output": "1 2", "is_hidden": true }}
    ]
  }}
]
"""

    try:
        response = get_client().chat.completions.create(
            model      = "openai/gpt-4o",
            messages   = [{"role": "user", "content": prompt}],
            temperature= 0.7,
            max_tokens = 3200,
        )
        content = response.choices[0].message.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        questions = json.loads(content.strip())
        if isinstance(questions, list) and len(questions) >= settings.CODING_QUESTION_COUNT:
            return questions[:settings.CODING_QUESTION_COUNT]
        else:
            raise ValueError(f"Response is not a JSON array of {settings.CODING_QUESTION_COUNT} items")
    except Exception as e:
        print(f"[GPT-4o Coding Service] generate error: {e}")
        return _fallback_coding_questions()


def _fallback_coding_questions() -> list[dict]:
    """Self-contained coding questions fallback when API generates errors (2 questions: Medium, Medium/Hard)."""
    return [
        {
            "title": "Two Sum II - Input Array Is Sorted",
            "description": "Given a 1-indexed array of integers numbers that is already sorted in non-decreasing order, find two numbers such that they add up to a specific target number. Return their 1-based indices.",
            "difficulty": "medium",
            "constraints": ["2 <= numbers.length <= 3 * 10^4", "-1000 <= numbers[i] <= 1000", "numbers is sorted in non-decreasing order"],
            "expected_time_complexity": "O(n)",
            "expected_space_complexity": "O(1)",
            "starter_codes": {
                "python": "def solution(numbers, target):\n    left, right = 0, len(numbers) - 1\n    while left < right:\n        s = numbers[left] + numbers[right]\n        if s == target:\n            return [left + 1, right + 1]\n        elif s < target:\n            left += 1\n        else:\n            right -= 1\n    return []",
                "javascript": "function solution(numbers, target) {\n    let left = 0, right = numbers.length - 1;\n    while (left < right) {\n        let sum = numbers[left] + numbers[right];\n        if (sum === target) return [left + 1, right + 1];\n        else if (sum < target) left++;\n        else right--;\n    }\n    return [];\n}",
                "java": "public class Solution {\n    public int[] solution(int[] numbers, int target) {\n        int left = 0, right = numbers.length - 1;\n        while (left < right) {\n            int sum = numbers[left] + numbers[right];\n            if (sum == target) return new int[]{left + 1, right + 1};\n            else if (sum < target) left++;\n            else right--;\n        }\n        return new int[]{};\n    }\n}",
                "cpp": "class Solution {\npublic:\n    vector<int> solution(vector<int>& numbers, int target) {\n        int left = 0, right = numbers.size() - 1;\n        while (left < right) {\n            int sum = numbers[left] + numbers[right];\n            if (sum == target) return {left + 1, right + 1};\n            else if (sum < target) left++;\n            else right--;\n        }\n        return {};\n    }\n};"
            },
            "harnesses": {
                "python": "import sys\n# {CANDIDATE_CODE}\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split('\\n')\n    n = int(lines[0])\n    nums = [int(x) for x in lines[1].split()] if n > 0 else []\n    target = int(lines[2])\n    res = solution(nums, target)\n    print(' '.join(map(str, res)))",
                "javascript": "const readline = require('readline');\n# {CANDIDATE_CODE}\nconst rl = readline.createInterface({ input: process.stdin });\nlet lines = [];\nrl.on('line', (line) => lines.push(line));\nrl.on('close', () => {\n    const n = parseInt(lines[0]);\n    const nums = n > 0 ? lines[1].trim().split(/\\s+/).map(Number) : [];\n    const target = parseInt(lines[2]);\n    console.log(solution(nums, target).join(' '));\n});",
                "java": "import java.util.Scanner;\n// {CANDIDATE_CODE}\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int target = sc.nextInt();\n        Solution sol = new Solution();\n        int[] res = sol.solution(nums, target);\n        System.out.print(res[0] + \" \" + res[1]);\n    }\n}",
                "cpp": "#include <iostream>\n#include <vector>\nusing namespace std;\n// {CANDIDATE_CODE}\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<string> nums(n);\n    for(int i=0; i<n; ++i) cin >> nums[i];\n    int target; cin >> target;\n    Solution sol;\n    vector<int> res = sol.solution(nums, target);\n    if (!res.empty()) cout << res[0] << \" \" << res[1];\n    return 0;\n}"
            },
            "optimal_solutions": {
                "python": "def solution(numbers, target):\n    l, r = 0, len(numbers) - 1\n    while l < r:\n        s = numbers[l] + numbers[r]\n        if s == target: return [l + 1, r + 1]\n        elif s < target: l += 1\n        else: r -= 1\n    return []",
                "javascript": "function solution(numbers, target) {\n    let l = 0, r = numbers.length - 1;\n    while (l < r) {\n        let sum = numbers[l] + numbers[r];\n        if (sum === target) return [l + 1, r + 1];\n        else if (sum < target) l++;\n        else r--;\n    }\n    return [];\n}",
                "java": "public class Solution {\n    public int[] solution(int[] numbers, int target) {\n        int l = 0, r = numbers.length - 1;\n        while (l < r) {\n            int sum = numbers[l] + numbers[r];\n            if (sum == target) return new int[]{l + 1, r + 1};\n            else if (sum < target) l++;\n            else r--;\n        }\n        return new int[]{};\n    }\n}",
                "cpp": "class Solution {\npublic:\n    vector<int> solution(vector<int>& numbers, int target) {\n        int l = 0, r = numbers.size() - 1;\n        while (l < r) {\n            int sum = numbers[l] + numbers[r];\n            if (sum == target) return {l + 1, r + 1};\n            else if (sum < target) l++;\n            else r--;\n        }\n        return {};\n    }\n};"
            },
            "sample_cases": [
                { "input": "4\n2 7 11 15\n9", "expected_output": "1 2", "explanation": "The sum of 2 and 7 is 9. Therefore index1 = 1, index2 = 2." }
            ],
            "test_cases": [
                { "input": "4\n2 7 11 15\n9", "expected_output": "1 2", "is_hidden": False },
                { "input": "3\n2 3 4\n6", "expected_output": "1 3", "is_hidden": False },
                { "input": "2\n-1 0\n-1", "expected_output": "1 2", "is_hidden": True },
                { "input": "5\n1 2 3 4 4\n8", "expected_output": "4 5", "is_hidden": True },
                { "input": "3\n5 25 75\n100", "expected_output": "2 3", "is_hidden": True },
                { "input": "2\n0 0\n0", "expected_output": "1 2", "is_hidden": True }
            ]
        },
        {
            "title": "Longest Substring Without Repeating Characters",
            "description": "Given a string s, find the length of the longest substring without repeating characters.",
            "difficulty": "medium",
            "constraints": ["0 <= s.length <= 5 * 10^4", "s consists of English letters, digits, symbols and spaces."],
            "expected_time_complexity": "O(n)",
            "expected_space_complexity": "O(min(m, n))",
            "starter_codes": {
                "python": "def solution(s):\n    char_map = {}\n    left = max_len = 0\n    for right, char in enumerate(s):\n        if char in char_map and char_map[char] >= left:\n            left = char_map[char] + 1\n        char_map[char] = right\n        max_len = max(max_len, right - left + 1)\n    return max_len",
                "javascript": "function solution(s) {\n    let map = {}, left = 0, maxLen = 0;\n    for (let right = 0; right < s.length; right++) {\n        if (map[s[right]] !== undefined && map[s[right]] >= left) {\n            left = map[s[right]] + 1;\n        }\n        map[s[right]] = right;\n        maxLen = Math.max(maxLen, right - left + 1);\n    }\n    return maxLen;\n}",
                "java": "import java.util.HashMap;\npublic class Solution {\n    public int solution(String s) {\n        HashMap<Character, Integer> map = new HashMap<>();\n        int left = 0, maxLen = 0;\n        for (int right = 0; right < s.length(); right++) {\n            char c = s.charAt(right);\n            if (map.containsKey(c) && map.get(c) >= left) {\n                left = map.get(c) + 1;\n            }\n            map.put(c, right);\n            maxLen = Math.max(maxLen, right - left + 1);\n        }\n        return maxLen;\n    }\n}",
                "cpp": "#include <string>\n#include <unordered_map>\n#include <algorithm>\nusing namespace std;\nclass Solution {\npublic:\n    int solution(string s) {\n        unordered_map<char, int> m;\n        int left = 0, maxLen = 0;\n        for (int right = 0; right < s.size(); right++) {\n            if (m.count(s[right]) && m[s[right]] >= left) {\n                left = m[s[right]] + 1;\n            }\n            m[s[right]] = right;\n            maxLen = max(maxLen, right - left + 1);\n        }\n        return maxLen;\n    }\n};"
            },
            "harnesses": {
                "python": "import sys\n# {CANDIDATE_CODE}\nif __name__ == '__main__':\n    s = sys.stdin.read().rstrip('\\r\\n')\n    print(solution(s))",
                "javascript": "const readline = require('readline');\n# {CANDIDATE_CODE}\nconst rl = readline.createInterface({ input: process.stdin });\nlet inputData = '';\nrl.on('line', (line) => inputData += line);\nrl.on('close', () => {\n    console.log(solution(inputData));\n});",
                "java": "import java.util.Scanner;\n// {CANDIDATE_CODE}\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        String s = sc.hasNextLine() ? sc.nextLine() : \"\";\n        Solution sol = new Solution();\n        System.out.print(sol.solution(s));\n    }\n}",
                "cpp": "#include <iostream>\n#include <string>\nusing namespace std;\n// {CANDIDATE_CODE}\nint main() {\n    string s;\n    getline(cin, s);\n    Solution sol;\n    cout << sol.solution(s);\n    return 0;\n}"
            },
            "optimal_solutions": {
                "python": "def solution(s):\n    char_map = {}\n    left = max_len = 0\n    for right, char in enumerate(s):\n        if char in char_map and char_map[char] >= left:\n            left = char_map[char] + 1\n        char_map[char] = right\n        max_len = max(max_len, right - left + 1)\n    return max_len",
                "javascript": "function solution(s) {\n    let map = {}, left = 0, maxLen = 0;\n    for (let right = 0; right < s.length; right++) {\n        if (map[s[right]] !== undefined && map[s[right]] >= left) {\n            left = map[s[right]] + 1;\n        }\n        map[s[right]] = right;\n        maxLen = Math.max(maxLen, right - left + 1);\n    }\n    return maxLen;\n}",
                "java": "import java.util.HashMap;\npublic class Solution {\n    public int solution(String s) {\n        HashMap<Character, Integer> map = new HashMap<>();\n        int left = 0, maxLen = 0;\n        for (int right = 0; right < s.length(); right++) {\n            char c = s.charAt(right);\n            if (map.containsKey(c) && map.get(c) >= left) {\n                left = map.get(c) + 1;\n            }\n            map.put(c, right);\n            maxLen = Math.max(maxLen, right - left + 1);\n        }\n        return maxLen;\n    }\n}",
                "cpp": "#include <string>\n#include <unordered_map>\n#include <algorithm>\nusing namespace std;\nclass Solution {\npublic:\n    int solution(string s) {\n        unordered_map<char, int> m;\n        int left = 0, maxLen = 0;\n        for (int right = 0; right < s.size(); right++) {\n            if (m.count(s[right]) && m[s[right]] >= left) {\n                left = m[s[right]] + 1;\n            }\n            m[s[right]] = right;\n            maxLen = max(maxLen, right - left + 1);\n        }\n        return maxLen;\n    }\n};"
            },
            "sample_cases": [
                { "input": "abcabcbb", "expected_output": "3", "explanation": "The answer is 'abc', with the length of 3." }
            ],
            "test_cases": [
                { "input": "abcabcbb", "expected_output": "3", "is_hidden": False },
                { "input": "bbbbb", "expected_output": "1", "is_hidden": False },
                { "input": "pwwkew", "expected_output": "3", "is_hidden": True },
                { "input": "", "expected_output": "0", "is_hidden": True },
                { "input": "au", "expected_output": "2", "is_hidden": True },
                { "input": "dvdf", "expected_output": "3", "is_hidden": True }
            ]
        }
    ]


def generate_resume_coding_questions(language: str, skills: list, difficulty: str) -> list[dict]:
    """
    Generates exactly CODING_QUESTION_COUNT (2) personalized coding questions
    tailored to the candidate's preferred coding language and skills context.
    Difficulty progression: Q1 -> Medium, Q2 -> Medium/Hard depending on difficulty tier.
    """
    skills_str = ", ".join(skills) if skills else "General Software Engineering"
    q2_diff = "hard" if (difficulty and difficulty.lower() in ["senior", "hard", "expert"]) else "medium"
    
    prompt = f"""You are an expert technical interviewer.
    Generate exactly {settings.CODING_QUESTION_COUNT} programming questions for a candidate.
    
    Candidate Context:
    - Preferred Coding Language: {language}
    - Technical Skills: {skills_str}
    
    Question Specifications:
    - Question 1 MUST be 'medium' difficulty.
    - Question 2 MUST be '{q2_diff}' difficulty.
    - The questions should conceptually relate to, or be highly suitable for testing, the core skills and technologies listed.
    
    For each question, you MUST generate:
    1. Title
    2. Detailed description
    3. Difficulty ('medium' or '{q2_diff}')
    4. List of constraints
    5. Optimal Expected Time Complexity
    6. Optimal Expected Space Complexity
    7. Starter codes (templates) for Python, JavaScript, Java, C++.
    8. Harness codes for Python, JavaScript, Java, C++.
    9. Optimal solution code for Python, JavaScript, Java, C++.
    10. Test cases: at least 6 test cases per question, including sample and hidden cases.
    
    Return ONLY a valid JSON array of exactly {settings.CODING_QUESTION_COUNT} objects. No markdown formatting outside of JSON, no notes, no extra text.
    """

    try:
        response = get_client().chat.completions.create(
            model      = "openai/gpt-4o-mini",
            messages   = [{"role": "user", "content": prompt}],
            temperature= 0.5,
            max_tokens = 3200,
        )
        content = response.choices[0].message.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        questions = json.loads(content.strip())
        if isinstance(questions, list) and len(questions) >= settings.CODING_QUESTION_COUNT:
            return questions[:settings.CODING_QUESTION_COUNT]
        else:
            raise ValueError(f"Response is not a JSON array of {settings.CODING_QUESTION_COUNT} items")
    except Exception as e:
        print(f"[GPT-4o-Mini Resume Coding Service] generate error: {e}")
        return _fallback_coding_questions()
