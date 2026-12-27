/**
 * CodingEditor.jsx — Monaco editor with per-question draft persistence.
 * Individual code submission is intentionally handled by the parent page so
 * the candidate can submit the complete coding assessment in one action.
 */
import { useEffect, useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play,
  RotateCcw,
  Copy,
  ClipboardCheck,
  Maximize,
  Minimize,
} from 'lucide-react';

const LANGUAGE_KEYS = ['python', 'javascript', 'java', 'cpp'];

const LANGUAGE_LABELS = {
  python: 'Python 3',
  javascript: 'NodeJS / JavaScript',
  java: 'Java 21',
  cpp: 'C++ (GCC 6.3)',
};

const DEFAULT_CODES = {
  python: 'def solution():\n    pass',
  javascript: 'function solution() {\n    \n}',
  java: 'public class Solution {\n    public void solution() {\n        \n    }\n}',
  cpp: 'class Solution {\npublic:\n    void solution() {\n        \n    }\n};',
};

function parseStarterCodes(value) {
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? parsed
        : {};
    } catch {
      return {};
    }
  }

  return value && typeof value === 'object' && !Array.isArray(value)
    ? value
    : {};
}

function readLocalStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    console.warn('[CodingEditor] Could not save the local draft:', error);
  }
}

export default function CodingEditor({
  sessionId,
  activeQuestionId,
  starterCodes = {},
  onRun,
  runLoading = false,
}) {
  const codeStorageKey = `interv_save_${sessionId}_${activeQuestionId}`;
  const languageStorageKey = `interv_lang_${sessionId}_${activeQuestionId}`;
  const parsedStarterCodes = parseStarterCodes(starterCodes);

  const [lang, setLang] = useState(() => {
    const savedLanguage = readLocalStorage(languageStorageKey);
    return LANGUAGE_KEYS.includes(savedLanguage) ? savedLanguage : 'python';
  });

  const [codeMap, setCodeMap] = useState(() => {
    const defaults = Object.fromEntries(
      LANGUAGE_KEYS.map((language) => [
        language,
        parsedStarterCodes[language] || DEFAULT_CODES[language],
      ]),
    );

    const saved = readLocalStorage(codeStorageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return { ...defaults, ...parsed };
        }
      } catch (error) {
        console.warn('[CodingEditor] Failed to parse saved code draft:', error);
      }
    }

    return defaults;
  });

  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef(null);

  const activeCode = codeMap[lang] ?? '';

  // Persist drafts and the selected language independently for each question.
  useEffect(() => {
    writeLocalStorage(codeStorageKey, JSON.stringify(codeMap));
  }, [codeMap, codeStorageKey]);

  useEffect(() => {
    writeLocalStorage(languageStorageKey, lang);
  }, [lang, languageStorageKey]);

  const handleEditorChange = (value) => {
    const updated = {
      ...codeMap,
      [lang]: value ?? '',
    };
    setCodeMap(updated);
    // Write synchronously so a final-submit click cannot race the React effect.
    writeLocalStorage(codeStorageKey, JSON.stringify(updated));
  };

  const handleLanguageChange = (event) => {
    const nextLanguage = event.target.value;
    if (!LANGUAGE_KEYS.includes(nextLanguage)) return;
    setLang(nextLanguage);
    writeLocalStorage(languageStorageKey, nextLanguage);
  };

  const handleReset = () => {
    const updated = {
      ...codeMap,
      [lang]: parsedStarterCodes[lang] || DEFAULT_CODES[lang],
    };
    setCodeMap(updated);
    writeLocalStorage(codeStorageKey, JSON.stringify(updated));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      console.warn('[CodingEditor] Clipboard access was unavailable.');
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await containerRef.current?.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch (error) {
      console.warn('[CodingEditor] Fullscreen request failed:', error);
    }
  };

  useEffect(() => {
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  // Clean up the AMD define collision only when Monaco has installed it.
  useEffect(() => {
    return () => {
      if (window.define && window.define.amd) {
        try {
          window.define = undefined;
        } catch {
          // Monaco may already have replaced or locked the AMD loader.
        }
      }
    };
  }, []);

  const handleEditorMount = () => {
    if (window.define && window.define.amd) {
      try {
        window.define = undefined;
      } catch {
        // Monaco may already have replaced or locked the AMD loader.
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className={`flex flex-col h-full bg-[#1e1e1e] text-white rounded-3xl overflow-hidden border border-white/5 shadow-2xl transition-all duration-300 ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'relative'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-3 bg-[#181818] border-b border-white/5 select-none">
        <div className="flex items-center gap-3">
          <label
            htmlFor="coding-language"
            className="text-xs font-bold uppercase tracking-wider text-white/50"
          >
            Language
          </label>
          <select
            id="coding-language"
            value={lang}
            onChange={handleLanguageChange}
            className="bg-[#2a2a2a] text-white text-xs font-bold px-3 py-1.5 rounded-xl border border-white/10 outline-none focus:border-indigo-500 cursor-pointer"
          >
            {LANGUAGE_KEYS.map((language) => (
              <option key={language} value={language}>
                {LANGUAGE_LABELS[language]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onRun?.(lang, activeCode)}
            disabled={runLoading}
            aria-label="Run compiler test cases"
            className="btn-glass bg-white/5 hover:bg-white/10 text-white/90 border border-white/10 px-3.5 py-1.5 text-xs rounded-xl font-bold flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
          >
            <Play size={13} className={runLoading ? 'animate-spin' : ''} />
            {runLoading ? 'Compiling...' : 'Run Code'}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy Code"
            aria-label="Copy source code to clipboard"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            {copied ? (
              <ClipboardCheck size={15} className="text-emerald-400" />
            ) : (
              <Copy size={15} />
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset to Template"
            aria-label="Reset code editor template"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            <RotateCcw size={15} />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            aria-label={isFullscreen ? 'Exit editor fullscreen' : 'Enter editor fullscreen'}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-[350px] relative">
        <Editor
          height="100%"
          language={lang === 'cpp' ? 'cpp' : lang}
          theme="vs-dark"
          value={activeCode}
          onChange={handleEditorChange}
          onMount={handleEditorMount}
          options={{
            fontSize: 14,
            minimap: { enabled: false },
            lineNumbers: 'on',
            autoIndent: 'advanced',
            formatOnType: true,
            scrollBeyondLastLine: false,
            scrollbar: {
              vertical: 'visible',
              horizontal: 'visible',
            },
          }}
        />
      </div>

      <div className="flex items-center justify-between px-6 py-3 bg-[#181818] border-t border-white/5 select-none">
        <span className="text-[11px] text-white/45">
          Draft saved automatically for this question.
        </span>
        <span className="text-[11px] font-semibold text-white/45">
          Final submission is handled for the entire test.
        </span>
      </div>
    </div>
  );
}
