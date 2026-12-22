/**
 * CodingEditor.jsx — Premium code editing component using Monaco Editor.
 * Encompasses language selector, code reset, fullscreen toggle, and action buttons.
 */
import { useState, useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { Play, Send, RotateCcw, Copy, ClipboardCheck, Maximize, Minimize } from 'lucide-react';

const LANGUAGE_KEYS = {
  python: 'python',
  javascript: 'javascript',
  java: 'java',
  cpp: 'cpp',
};

const LANGUAGE_LABELS = {
  python: 'Python 3',
  javascript: 'NodeJS / JavaScript',
  java: 'Java 21',
  cpp: 'C++ (GCC 6.3)',
};

export default function CodingEditor({
  sessionId,
  activeQuestionId,
  starterCodes = {},
  onRun,
  onSubmit,
  runLoading = false,
  submitLoading = false,
}) {
  const [lang, setLang] = useState('python');
  
  const [codeMap, setCodeMap] = useState(() => {
    const parsed = typeof starterCodes === 'string' ? JSON.parse(starterCodes) : starterCodes;
    const defaults = {
      python: parsed.python || 'def solution():\n    pass',
      javascript: parsed.javascript || 'function solution() {\n    \n}',
      java: parsed.java || 'public class Solution {\n    public void solution() {\n        \n    }\n}',
      cpp: parsed.cpp || 'class Solution {\npublic:\n    void solution() {\n        \n    }\n};',
    };

    if (sessionId && activeQuestionId) {
      const key = `interv_save_${sessionId}_${activeQuestionId}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {
          console.warn("Failed to parse saved code draft", e);
        }
      }
    }
    return defaults;
  });

  // Auto-save changes to localStorage
  useEffect(() => {
    if (sessionId && activeQuestionId) {
      const key = `interv_save_${sessionId}_${activeQuestionId}`;
      localStorage.setItem(key, JSON.stringify(codeMap));
    }
  }, [codeMap, sessionId, activeQuestionId]);

  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const containerRef = useRef(null);

  const activeCode = codeMap[lang];

  const handleEditorChange = (value) => {
    setCodeMap((prev) => ({
      ...prev,
      [lang]: value || '',
    }));
  };

  const handleLanguageChange = (e) => {
    setLang(e.target.value);
  };

  const handleReset = () => {
    const parsed = typeof starterCodes === 'string' ? JSON.parse(starterCodes) : starterCodes;
    const defaultTemplate = parsed[lang] || '';
    setCodeMap((prev) => ({
      ...prev,
      [lang]: defaultTemplate,
    }));
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(activeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleFullscreen = () => {
    if (!isFullscreen) {
      if (containerRef.current?.requestFullscreen) {
        containerRef.current.requestFullscreen();
      }
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      setIsFullscreen(false);
    }
  };

  // Clean up window.define on unmount
  useEffect(() => {
    return () => {
      if (window.define && window.define.amd) {
        try {
          window.define = undefined;
        } catch (e) {}
      }
    };
  }, []);

  const handleEditorMount = () => {
    if (window.define && window.define.amd) {
      try {
        window.define = undefined;
      } catch (e) {}
    }
  };

  return (
    <div
      ref={containerRef}
      className={`flex flex-col h-full bg-[#1e1e1e] text-white rounded-3xl overflow-hidden border border-white/5 shadow-2xl transition-all duration-300 ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'relative'
      }`}
    >
      {/* Editor Header Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-3 bg-[#181818] border-b border-white/5 select-none">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold uppercase tracking-wider text-white/50">Language</label>
          <select
            value={lang}
            onChange={handleLanguageChange}
            className="bg-[#2a2a2a] text-white text-xs font-bold px-3 py-1.5 rounded-xl border border-white/10 outline-none focus:border-indigo-500 cursor-pointer"
          >
            {Object.keys(LANGUAGE_KEYS).map((k) => (
              <option key={k} value={k}>
                {LANGUAGE_LABELS[k]}
              </option>
            ))}
          </select>

          <button
            onClick={() => onSubmit(lang, activeCode)}
            disabled={runLoading || submitLoading}
            aria-label="Submit solution for AI evaluation"
            className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 px-4 py-1.5 text-xs rounded-xl font-bold flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50 ml-1"
          >
            <Send size={13} className={submitLoading ? 'animate-spin' : ''} />
            {submitLoading ? 'Evaluating...' : 'Submit Solution'}
          </button>
        </div>

        {/* Small Tool Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => onRun(lang, activeCode)}
            disabled={runLoading || submitLoading}
            aria-label="Run compiler test cases"
            className="btn-glass bg-white/5 hover:bg-white/10 text-white/90 border border-white/10 px-3.5 py-1.5 text-xs rounded-xl font-bold flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
          >
            <Play size={13} className={runLoading ? 'animate-spin' : ''} />
            {runLoading ? 'Compiling...' : 'Run Code'}
          </button>

          <button
            onClick={handleCopy}
            title="Copy Code"
            aria-label="Copy source code to clipboard"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            {copied ? <ClipboardCheck size={15} className="text-emerald-400" /> : <Copy size={15} />}
          </button>
          <button
            onClick={handleReset}
            title="Reset to Template"
            aria-label="Reset code editor template"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            <RotateCcw size={15} />
          </button>
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            aria-label={isFullscreen ? 'Exit editor fullscreen' : 'Enter editor fullscreen'}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
          >
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>
        </div>
      </div>

      {/* Editor Core */}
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
            scrollbar: {
              vertical: 'visible',
              horizontal: 'visible',
            },
          }}
        />
      </div>

      {/* Run & Submit Footer Bar */}
      <div className="flex items-center justify-between px-6 py-3 bg-[#181818] border-t border-white/5 select-none">
        <button
          onClick={() => onRun(lang, activeCode)}
          disabled={runLoading || submitLoading}
          aria-label="Run compiler test cases"
          className="btn-glass bg-white/5 hover:bg-white/10 text-white/90 border-white/10 px-5 py-2 text-xs rounded-xl font-bold flex items-center gap-2.5 transition-all active:scale-95 disabled:opacity-50"
        >
          <Play size={14} className={runLoading ? 'animate-spin' : ''} />
          {runLoading ? 'Compiling...' : 'Run Code'}
        </button>

        <button
          onClick={() => onSubmit(lang, activeCode)}
          disabled={runLoading || submitLoading}
          aria-label="Submit solution for AI evaluation"
          className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 px-5 py-2 text-xs rounded-xl font-bold flex items-center gap-2.5 transition-all active:scale-95 disabled:opacity-50"
        >
          <Send size={14} className={submitLoading ? 'animate-spin' : ''} />
          {submitLoading ? 'Evaluating...' : 'Submit Solution'}
        </button>
      </div>
    </div>
  );
}
