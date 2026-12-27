
import { Layers, Cpu, AlertCircle } from 'lucide-react';

export default function ResumeProjects({ projects }) {
  const getComplexityBadge = (complexity) => {
    const norm = typeof complexity === 'string' ? complexity.toLowerCase() : '';
    if (!['high', 'medium', 'low'].includes(norm)) {
      return <span className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-500">Complexity unavailable</span>;
    }
    if (norm === 'high') {
      return (
        <span className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600 rounded-md border border-slate-200">
          High Complexity
        </span>
      );
    }
    if (norm === 'medium') {
      return (
        <span className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600 rounded-md border border-slate-200">
          Medium Complexity
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-600 rounded-md border border-slate-200">
        Low Complexity
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {projects.length === 0 ? (
        <div className="text-center p-12 bg-slate-50 rounded-3xl space-y-3">
          <AlertCircle size={24} className="text-slate-400 mx-auto" />
          <p className="text-slate-500 text-sm font-bold">No projects identified in the resume.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-8">
          {projects.map((proj) => (
            <div
              key={proj.id}
              className="bg-white/40 border border-slate-100 rounded-3xl p-8 shadow-premium-sm hover:shadow-premium-md backdrop-blur-md transition-all duration-300 flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <h4 className="font-display font-extrabold text-slate-800 text-lg tracking-tight">
                      {proj.title}
                    </h4>
                    {proj.architecture && (
                      <p className="text-xs font-semibold text-indigo-500 flex items-center gap-1.5 uppercase tracking-wider">
                        <Layers size={12} /> {proj.architecture} Architecture
                      </p>
                    )}
                  </div>
                  {getComplexityBadge(proj.complexity)}
                </div>

                <p className="text-slate-500 text-sm leading-relaxed font-medium">
                  {proj.description || "No project description extracted."}
                </p>
              </div>

              {proj.technologies && proj.technologies.length > 0 && (
                <div className="mt-6 pt-6 border-t border-slate-50 space-y-2">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                    <Cpu size={10} /> Technologies
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {proj.technologies.map((tech, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 bg-slate-100 text-slate-600 rounded-md text-[10.5px] font-bold"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
