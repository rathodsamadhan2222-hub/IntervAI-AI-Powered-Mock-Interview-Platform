import React from 'react';
import { Tag, X, Code2, Database, LayoutGrid, Cpu, Cloud, Settings } from 'lucide-react';

export default function ResumeSkills({ skills, onRemoveSkill }) {
  // Group skills by category
  const categories = skills.reduce((acc, skill) => {
    const cat = skill.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(skill);
    return acc;
  }, {});

  const getCategoryIcon = (category) => {
    const catLower = category.toLowerCase();
    if (catLower.includes('language')) return <Code2 size={16} className="text-blue-500" />;
    if (catLower.includes('framework')) return <Cpu size={16} className="text-purple-500" />;
    if (catLower.includes('database') || catLower.includes('db')) return <Database size={16} className="text-cyan-500" />;
    if (catLower.includes('cloud')) return <Cloud size={16} className="text-emerald-500" />;
    if (catLower.includes('devops') || catLower.includes('tool')) return <Settings size={16} className="text-orange-500" />;
    return <LayoutGrid size={16} className="text-slate-500" />;
  };

  return (
    <div className="space-y-8">
      {Object.keys(categories).length === 0 ? (
        <div className="text-center p-8 bg-slate-50 rounded-2xl">
          <p className="text-slate-400 text-sm font-semibold">No skills identified in the profile.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-8">
          {Object.entries(categories).map(([category, items]) => (
            <div 
              key={category} 
              className="bg-white/40 border border-slate-100 rounded-3xl p-6 shadow-premium-sm backdrop-blur-md space-y-4"
            >
              <div className="flex items-center gap-3 border-b border-slate-50 pb-3">
                <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center">
                  {getCategoryIcon(category)}
                </div>
                <h4 className="font-display font-bold text-slate-800 text-sm">{category}</h4>
                <span className="text-[10px] font-black bg-indigo-50 text-primary px-2 py-0.5 rounded-lg ml-auto">
                  {items.length}
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {items.map((skill) => (
                  <div
                    key={skill.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-100 text-xs font-bold text-slate-600 hover:border-red-200 hover:bg-red-50/30 transition-all duration-300 group"
                  >
                    <span>{skill.name}</span>
                    <button
                      onClick={() => onRemoveSkill(skill.id)}
                      className="text-slate-400 hover:text-red-500 transition-colors p-0.5 rounded-md hover:bg-red-50 group-hover:text-red-400"
                      title={`Remove ${skill.name}`}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
