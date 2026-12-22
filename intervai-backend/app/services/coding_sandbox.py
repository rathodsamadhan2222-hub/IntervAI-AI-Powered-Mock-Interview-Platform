"""
coding_sandbox.py — Secure local execution sandbox for programming challenge runs.

Enforces static analysis security restrictions, writes code to isolated scratch directories,
compiles (for Java/C++), executes against inputs via stdin, and cleans up workspace artifacts.
"""

import os
import re
import sys
import shutil
import uuid
import time
import subprocess
from typing import List, Dict, Any


# ── Static Security Regexes ──────────────────────────────────────────────────
SECURITY_BLOCK_PATTERNS = {
    "python": [
        r"\bos\b", r"\bsys\b", r"\bsubprocess\b", r"\bctypes\b", r"\bbuiltins\b",
        r"\bopen\b", r"\beval\b", r"\bexec\b", r"\bimportlib\b", r"\brequests\b",
        r"\bsocket\b", r"__import__", r"\bshutil\b", r"\bpty\b", r"\bplatform\b"
    ],
    "javascript": [
        r"\brequire\b", r"\bimport\b", r"\bchild_process\b", r"\bfs\b", r"\bpath\b",
        r"\beval\b", r"\bFunction\b", r"\bprocess\b", r"\bglobal\b", r"\bhttp\b",
        r"\bnet\b", r"\btls\b"
    ],
    "java": [
        r"java\.io", r"java\.nio", r"java\.net", r"java\.lang\.reflect",
        r"ProcessBuilder", r"Runtime\.getRuntime", r"System\.exit", r"ClassLoader",
        r"java\.awt", r"javax\.swing"
    ],
    "cpp": [
        r"#include\s*<\s*fstream\s*>", r"#include\s*<\s*filesystem\s*>",
        r"\bsystem\s*\(", r"\bpopen\s*\(", r"\bfork\s*\(", r"\bexec\s*\(",
        r"#include\s*<\s*thread\s*>", r"#include\s*<\s*future\s*>"
    ]
}


def verify_code_security(source_code: str, language: str) -> bool:
    """Returns True if code is clean. Returns False if blocked keywords/libraries are matched."""
    lang_key = language.lower()
    if lang_key not in SECURITY_BLOCK_PATTERNS:
        return True
    
    # Strip comments first to prevent false positives in remarks
    clean_code = source_code
    if lang_key in ("python",):
        # Strip python hash comments and docstrings
        clean_code = re.sub(r"#.*", "", clean_code)
        clean_code = re.sub(r'""".*?"""', "", clean_code, flags=re.DOTALL)
        clean_code = re.sub(r"'''.*?'''", "", clean_code, flags=re.DOTALL)
    elif lang_key in ("javascript", "java", "cpp"):
        # Strip C-style comments
        clean_code = re.sub(r"//.*", "", clean_code)
        clean_code = re.sub(r"/\*.*?\*/", "", clean_code, flags=re.DOTALL)
        
    for pattern in SECURITY_BLOCK_PATTERNS[lang_key]:
        if re.search(pattern, clean_code):
            print(f"[Sandbox Security] Code blocked by match pattern: {pattern}")
            return False
            
    return True


def run_test_cases(
    source_code: str,
    language: str,
    harness: str,
    test_cases: List[Dict[str, Any]]
) -> Dict[str, Any]:
    """
    Spawns subprocesses to execute candidate code + harness against a list of test cases.
    Cleans up all execution files afterwards.
    """
    lang = language.lower()
    
    # 1. Perform static analysis check
    if not verify_code_security(source_code, lang):
        return {
            "success": False,
            "blocked": True,
            "results": [
                {
                    "test_case_id": tc.get("id"),
                    "input": tc.get("input"),
                    "expected_output": tc.get("expected_output"),
                    "actual_output": "",
                    "status": "BLOCKED",
                    "error_message": "Security Violation: Source code uses blocked keywords or system access libraries.",
                    "execution_time": 0.0,
                    "is_hidden": tc.get("is_hidden", True)
                }
                for tc in test_cases
            ]
        }

    # 2. Inject candidate code into harness
    # Usually harnesses contain a placeholder: "# {CANDIDATE_CODE}" or "// {CANDIDATE_CODE}"
    # Let's perform regex substitution safely
    merged_code = harness
    placeholder_found = False
    for p in (r"#\s*\{\s*CANDIDATE_CODE\s*\}", r"//\s*\{\s*CANDIDATE_CODE\s*\}"):
        if re.search(p, merged_code):
            merged_code = re.sub(p, source_code, merged_code)
            placeholder_found = True
            break
            
    if not placeholder_found:
        # Fallback append
        merged_code = f"{source_code}\n\n{harness}"

    # 3. Create unique scratch directory inside workspace temp folder
    scratch_root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sandbox_scratch")
    os.makedirs(scratch_root, exist_ok=True)
    session_dir_name = f"run_{uuid.uuid4().hex}"
    session_dir = os.path.join(scratch_root, session_dir_name)
    os.makedirs(session_dir, exist_ok=True)
    
    results = []
    success = True
    
    try:
        # File path setups
        file_path = ""
        compile_cmd = None
        run_cmd = []
        
        if lang == "python":
            file_path = os.path.join(session_dir, "solution.py")
            with open(file_path, "w", encoding="utf-8") as f:
                f.write(merged_code)
            run_cmd = ["python", "solution.py"]
            
        elif lang == "javascript":
            file_path = os.path.join(session_dir, "solution.js")
            with open(file_path, "w", encoding="utf-8") as f:
                f.write(merged_code)
            run_cmd = ["node", "solution.js"]
            
        elif lang == "java":
            # For Java, harness uses Main class
            file_path = os.path.join(session_dir, "Main.java")
            with open(file_path, "w", encoding="utf-8") as f:
                f.write(merged_code)
            compile_cmd = ["javac", "Main.java"]
            run_cmd = ["java", "Main"]
            
        elif lang == "cpp":
            file_path = os.path.join(session_dir, "main.cpp")
            with open(file_path, "w", encoding="utf-8") as f:
                f.write(merged_code)
            
            # C++ compiles into main.exe on Windows
            exe_path = "main.exe" if sys.platform == "win32" else "./main"
            compile_cmd = ["g++", "-O3", "main.cpp", "-o", "main.exe" if sys.platform == "win32" else "main"]
            run_cmd = [exe_path]
            
        else:
            raise ValueError(f"Unsupported execution language: {language}")

        # 4. Compilation phase (if applicable)
        if compile_cmd:
            comp_start = time.perf_counter()
            comp_res = subprocess.run(
                compile_cmd,
                cwd=session_dir,
                capture_output=True,
                text=True,
                timeout=15.0
            )
            if comp_res.returncode != 0:
                print(f"[Sandbox Compile Error] {comp_res.stderr}")
                return {
                    "success": False,
                    "blocked": False,
                    "results": [
                        {
                            "test_case_id": tc.get("id"),
                            "input": tc.get("input"),
                            "expected_output": tc.get("expected_output"),
                            "actual_output": "",
                            "status": "COMPILE_ERROR",
                            "error_message": comp_res.stderr or comp_res.stdout,
                            "execution_time": 0.0,
                            "is_hidden": tc.get("is_hidden", True)
                        }
                        for tc in test_cases
                    ]
                }

        # 5. Run test cases sequentially
        for tc in test_cases:
            tc_id = tc.get("id")
            input_str = tc.get("input", "").strip()
            expected_str = tc.get("expected_output", "").strip()
            is_hidden = tc.get("is_hidden", True)
            
            # Subprocess execution
            start_time = time.perf_counter()
            try:
                proc = subprocess.run(
                    run_cmd,
                    cwd=session_dir,
                    input=input_str,
                    capture_output=True,
                    text=True,
                    timeout=2.0 # 2.0 seconds execution limit
                )
                end_time = time.perf_counter()
                exec_time = round(end_time - start_time, 4)
                
                if proc.returncode != 0:
                    status = "RUNTIME_ERROR"
                    err_msg = proc.stderr.strip() or f"Process exited with code {proc.returncode}"
                    results.append({
                        "test_case_id": tc_id,
                        "input": input_str,
                        "expected_output": expected_str,
                        "actual_output": "",
                        "status": status,
                        "error_message": err_msg,
                        "execution_time": exec_time,
                        "is_hidden": is_hidden
                    })
                    success = False
                else:
                    actual_str = proc.stdout.strip()
                    if actual_str == expected_str:
                        status = "PASSED"
                        err_msg = ""
                    else:
                        status = "FAILED"
                        err_msg = f"Expected: '{expected_str}', Got: '{actual_str}'"
                        success = False
                        
                    results.append({
                        "test_case_id": tc_id,
                        "input": input_str,
                        "expected_output": expected_str,
                        "actual_output": actual_str,
                        "status": status,
                        "error_message": err_msg,
                        "execution_time": exec_time,
                        "is_hidden": is_hidden
                    })
                    
            except subprocess.TimeoutExpired:
                exec_time = 2.0
                results.append({
                    "test_case_id": tc_id,
                    "input": input_str,
                    "expected_output": expected_str,
                    "actual_output": "",
                    "status": "TIMEOUT",
                    "error_message": "Time Limit Exceeded (TLE) - execution took longer than 2.0 seconds.",
                    "execution_time": exec_time,
                    "is_hidden": is_hidden
                })
                success = False
                
    except Exception as e:
        print(f"[Sandbox Error] Exception: {e}")
        success = False
        results = [
            {
                "test_case_id": tc.get("id"),
                "input": tc.get("input"),
                "expected_output": tc.get("expected_output"),
                "actual_output": "",
                "status": "RUNTIME_ERROR",
                "error_message": str(e),
                "execution_time": 0.0,
                "is_hidden": tc.get("is_hidden", True)
            }
            for tc in test_cases
        ]
        
    finally:
        # 6. Cleanup session scratch files
        try:
            shutil.rmtree(session_dir)
        except Exception as e:
            print(f"[Sandbox Cleanup Warning] Unable to delete session files: {e}")
            
    return {
        "success": success,
        "blocked": False,
        "results": results
    }
