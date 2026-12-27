import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { ClipboardList, FileText, User, BarChart2, Briefcase, RefreshCw, Trash2, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

import ResumeUpload from '../components/ResumeUpload';
import ResumeSkills from '../components/ResumeSkills';
import ResumeProjects from '../components/ResumeProjects';
import ResumeAnalysisCard from '../components/ResumeAnalysisCard';
import ResumeInterviewSetup from '../components/ResumeInterviewSetup';
import { useToast } from '../hooks/useToast';

export default function ResumeDashboard() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('profile');
  const toast = useToast();

  const fetchProfile = useCallback(() => api.get('/resume/profile'), []);

  useEffect(() => {
    let active = true;
    fetchProfile()
      .then((response) => { if (active) setProfile(response.data); })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status !== 404) {
          toast.error('Failed to load resume profile.');
        }
        setProfile(null);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [fetchProfile, toast]);

  const handleRemoveSkill = async (skillId) => {
    try {
      const response = await api.put('/resume/profile', {
        remove_skill_id: skillId
      });
      setProfile(response.data);
      toast.success("Skill removed successfully");
    } catch {
      toast.error("Failed to remove skill");
    }
  };

  const handleResetProfile = () => {
    if (!window.confirm("Are you sure you want to remove this resume profile? This cannot be undone.")) return;
    // Resetting the frontend profile prepares the dashboard for a new upload.
    setProfile(null);
    toast.success("Resume profile reset successfully. Ready for new upload.");
  };

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20 relative overflow-hidden">
      {/* Decorative Blur Orbs */}

      {/* Header Bar */}
      <nav className="sticky top-0 z-50 flex w-full items-center gap-6 border-b border-slate-200 bg-white px-6 py-4">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <ArrowLeft size={16} className="text-slate-600 hover:text-indigo-600 transition-colors" />
          <span className="font-extrabold tracking-tight text-slate-900 text-sm">Back to Dashboard</span>
        </Link>
      </nav>

      <div className="mx-auto max-w-5xl space-y-10 px-6 py-10 relative z-10">
        {/* Top Greeting */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-100/60 pb-8">
          <div className="space-y-1">
            <h1 className="font-display font-black text-3xl text-slate-800 tracking-tight flex items-center gap-2.5">
              Resume analysis
            </h1>
            <p className="text-sm text-slate-500">Resume details used to guide interview preparation</p>
          </div>
          
          {profile && (
            <button
              onClick={handleResetProfile}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-red-500 hover:bg-red-50/50 border border-transparent hover:border-red-100 rounded-xl transition-all self-start md:self-auto"
            >
              <Trash2 size={14} /> Clear Active Resume
            </button>
          )}
        </div>

        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center space-y-4">
            <RefreshCw size={36} className="animate-spin text-primary" />
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Loading resume profile</p>
          </div>
        ) : !profile ? (
          /* Empty Upload State */
          <div className="max-w-xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <h3 className="font-display font-extrabold text-slate-850 text-xl">Get Started</h3>
              <p className="text-slate-500 text-sm leading-relaxed font-medium">
                Upload your resume. The system will extract resume details and use them as context for interview preparation.
              </p>
            </div>
            <ResumeUpload onUploadSuccess={(data) => setProfile(data)} />
          </div>
        ) : (
          /* Active Profile Tab Layout */
          <div className="space-y-8 animate-fade-in">
            {/* Candidate Metadata Summary Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-primary shrink-0">
                    <User size={28} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-display font-black text-2xl text-slate-800 tracking-tight">
                      {profile.candidate_name || "Candidate Profile"}
                    </h3>
                    <p className="text-sm font-semibold text-slate-500">
                      {profile.role || "Software Engineer"}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5">
                      <span className="px-2 py-0.5 rounded bg-indigo-50 text-primary text-[10.5px] font-bold">
                        {profile.experience} Tier
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-500 text-[10.5px] font-bold">
                        Prefers {profile.coding_language}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-start md:items-end gap-1 shrink-0">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target Role</span>
                  <span className="text-sm font-bold text-slate-700 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100">
                    {profile.target_role || profile.role || "Not set"}
                  </span>
                </div>
              </div>
            </div>

            {/* Dashboard Navigation Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-200/50 pb-px">
              {[
                { id: 'profile', label: 'Interview Setup', icon: <ClipboardList size={14} /> },
                { id: 'skills', label: 'Skills Extracted', icon: <Briefcase size={14} /> },
                { id: 'projects', label: 'Projects Defense', icon: <FileText size={14} /> },
                { id: 'analysis', label: 'Resume Score', icon: <BarChart2 size={14} /> },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 -mb-px transition-all duration-300
                    ${activeTab === tab.id 
                      ? 'border-indigo-500 text-indigo-600 font-extrabold' 
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                    }
                  `}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Render Active Tab Pane */}
            <div className="animate-fade-in duration-300">
              {activeTab === 'profile' && (
                <ResumeInterviewSetup profile={profile} onUpdateProfile={(p) => setProfile(p)} />
              )}
              {activeTab === 'skills' && (
                <ResumeSkills skills={profile.skills} onRemoveSkill={handleRemoveSkill} />
              )}
              {activeTab === 'projects' && (
                <ResumeProjects projects={profile.projects} />
              )}
              {activeTab === 'analysis' && (
                <ResumeAnalysisCard 
                  score={profile.resume_score} 
                  strengths={profile.strengths} 
                  weakAreas={profile.weak_areas} 
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
