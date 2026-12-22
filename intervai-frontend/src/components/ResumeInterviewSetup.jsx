import React, { useState } from 'react';
import { Play, Sparkles, AlertTriangle, Code2, ShieldAlert } from 'lucide-react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../hooks/useToast';

export default function ResumeInterviewSetup({ profile, onUpdateProfile }) {
  const [codingLanguage, setCodingLanguage] = useState(profile.coding_language || 'Python');
  const [experience, setExperience] = useState(profile.experience || 'Experienced');
  const [role, setRole] = useState(profile.role || '');
  const [questionCount, setQuestionCount] = useState(8);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const handleStart = async () => {
    setLoading(true);
    const tid = toast.loading('Initializing Resume-Based Interviewer...');

    // Save profile changes first
    try {
      await api.put('/resume/profile', {
        role,
        experience,
        coding_language: codingLanguage
      });
      
      // Request session creation
      const response = await api.post('/resume/interview/create', {
        question_count: questionCount
      });
      
      toast.dismiss(tid);
      toast.success('Resume Interview Session Ready!');
      navigate(`/interview/${response.data.session_id}`);
    } catch (err) {
      toast.dismiss(tid);
      const errMsg = err.response?.data?.detail || 'Failed to start interview. Try again.';
      toast.error(errMsg);
      setLoading(false);
    }
  };

  return (
    <div className="bg-white/40 border border-slate-100 rounded-3xl p-8 shadow-premium-sm backdrop-blur-md space-y-6">
      <div className="space-y-2">
        <h4 className="font-display font-extrabold text-slate-800 text-lg tracking-tight flex items-center gap-2">
          <Sparkles size={20} className="text-primary" /> Setup Personalized Interview
        </h4>
        <p className="text-slate-500 text-sm font-medium">
          Confirm details below. The AI interviewer will tailor questions around these fields.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Target Role */}
        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Target Role</label>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full px-4 py-3 bg-white border border-slate-150 rounded-2xl text-slate-800 text-sm font-semibold focus:outline-none focus:border-primary transition-colors"
            placeholder="e.g. Full Stack Developer"
          />
        </div>

        {/* Experience Tier */}
        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Experience Level</label>
          <select
            value={experience}
            onChange={(e) => setExperience(e.target.value)}
            className="w-full px-4 py-3 bg-white border border-slate-150 rounded-2xl text-slate-800 text-sm font-semibold focus:outline-none focus:border-primary transition-colors"
          >
            <option value="Student">Student (Easy Questions)</option>
            <option value="Intern">Intern (Easy to Medium)</option>
            <option value="Experienced">Experienced (Medium Questions)</option>
            <option value="Senior">Senior (Medium to Hard)</option>
          </select>
        </div>

        {/* Coding Language */}
        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Coding Round Language</label>
          <select
            value={codingLanguage}
            onChange={(e) => setCodingLanguage(e.target.value)}
            className="w-full px-4 py-3 bg-white border border-slate-150 rounded-2xl text-slate-800 text-sm font-semibold focus:outline-none focus:border-primary transition-colors"
          >
            <option value="Python">Python</option>
            <option value="JavaScript">JavaScript</option>
            <option value="Java">Java</option>
            <option value="C++">C++</option>
          </select>
        </div>

        {/* Question Count */}
        <div className="space-y-2">
          <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Question Count</label>
          <select
            value={questionCount}
            onChange={(e) => setQuestionCount(parseInt(e.target.value))}
            className="w-full px-4 py-3 bg-white border border-slate-150 rounded-2xl text-slate-800 text-sm font-semibold focus:outline-none focus:border-primary transition-colors"
          >
            <option value="5">5 Questions (Fast Session)</option>
            <option value="8">8 Questions (Recommended)</option>
            <option value="12">12 Questions (Comprehensive)</option>
          </select>
        </div>
      </div>

      <div className="pt-6 border-t border-slate-50 flex items-center justify-between gap-6 flex-wrap">
        <div className="flex items-center gap-3 max-w-sm text-slate-400">
          <ShieldAlert size={18} className="shrink-0 text-amber-500" />
          <p className="text-[10px] font-bold uppercase tracking-wider">
            This interview contains a tailored technical discussion, coding round, and project details defense.
          </p>
        </div>

        <button
          onClick={handleStart}
          disabled={loading}
          className="px-8 py-4 bg-gradient-premium hover:brightness-105 text-white font-bold rounded-2xl text-sm shadow-lg shadow-indigo-100 flex items-center gap-2 active:scale-95 transition-all disabled:opacity-50"
        >
          <Play size={16} fill="white" /> {loading ? 'Compiling Session...' : 'Start Personalized Interview'}
        </button>
      </div>
    </div>
  );
}
