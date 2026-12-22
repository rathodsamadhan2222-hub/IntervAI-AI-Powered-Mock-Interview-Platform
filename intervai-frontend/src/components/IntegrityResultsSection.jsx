import { useEffect, useState } from 'react';
import api from '../services/api';
import { Shield, ShieldAlert, AlertTriangle, Clock, Activity, Zap } from 'lucide-react';
import GlassPanel from './GlassPanel';

export default function IntegrityResultsSection({ sessionId }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    const fetchReport = async () => {
      try {
        const res = await api.get(`/interviews/${sessionId}/integrity/report`);
        setReport(res.data);
      } catch (err) {
        console.error('[IntegrityResultsSection] Failed to load report:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [sessionId]);

  if (loading) {
    return (
      <GlassPanel variant="flat" className="p-8 border-slate-100 bg-white/70 animate-pulse text-center">
        <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">Loading Integrity Audit Report...</span>
      </GlassPanel>
    );
  }

  if (!report) return null;

  const { integrity_score: score, risk_level: riskLevel, total_warnings: totalWarnings, events } = report;

  // Visual formatting maps based on risk level
  const getRiskStatus = (risk) => {
    const r = risk.toLowerCase();
    if (r.includes('excellent')) return { text: 'text-emerald-600', border: 'border-emerald-100', bg: 'bg-emerald-50/50', badge: 'Excellent' };
    if (r.includes('low')) return { text: 'text-emerald-500', border: 'border-emerald-100', bg: 'bg-emerald-50/40', badge: 'Low Risk' };
    if (r.includes('moderate')) return { text: 'text-amber-600', border: 'border-amber-100', bg: 'bg-amber-50/50', badge: 'Moderate Risk' };
    if (r.includes('very high')) return { text: 'text-red-700', border: 'border-red-200', bg: 'bg-red-50/70', badge: 'Very High Risk' };
    return { text: 'text-red-650', border: 'border-red-150', bg: 'bg-red-50/40', badge: 'High Risk' };
  };

  const risk = getRiskStatus(riskLevel);

  return (
    <GlassPanel variant="spatial" className="bg-white border-slate-100 shadow-premium p-10 space-y-8 select-none">
      
      {/* Title Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
            <Shield size={18} />
          </div>
          <div>
            <h3 className="text-lg font-bold tracking-tight text-slate-900">Integrity & Session Audit</h3>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Autonomous compliance log</p>
          </div>
        </div>
        <div className={`flex items-center gap-2 px-4 py-1.5 border rounded-full text-xs font-bold ${risk.bg} ${risk.border} ${risk.text}`}>
          <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
          {risk.badge}
        </div>
      </div>

      {/* Main Score Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Score Card */}
        <div className="p-6 rounded-3xl bg-slate-50 flex flex-col justify-between aspect-[1.4] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 text-slate-100 group-hover:scale-110 transition-transform">
            <Zap size={64} className="stroke-[1.5]" />
          </div>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Integrity Score</span>
          <div>
            <span className="text-5xl font-black tracking-tight text-slate-900">{score}</span>
            <span className="text-slate-400 text-xs font-bold">/100</span>
          </div>
        </div>

        {/* Warnings Card */}
        <div className="p-6 rounded-3xl bg-slate-50 flex flex-col justify-between aspect-[1.4] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 text-slate-100 group-hover:scale-110 transition-transform">
            <AlertTriangle size={64} className="stroke-[1.5]" />
          </div>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Warnings Issued</span>
          <div>
            <span className="text-5xl font-black tracking-tight text-slate-900">{totalWarnings}</span>
            <span className="text-slate-400 text-xs font-bold"> times</span>
          </div>
        </div>

        {/* Dynamic AI Risk Assessment Comment */}
        <div className="p-6 rounded-3xl bg-indigo-900 text-white flex flex-col justify-between aspect-[1.4]">
          <span className="text-[10px] font-black text-indigo-300 uppercase tracking-wider">Risk Level</span>
          <div className="space-y-1">
            <h4 className="text-2xl font-black tracking-tight">{riskLevel}</h4>
            <p className="text-[11px] text-indigo-200 leading-relaxed font-medium">
              {score >= 95
                ? 'Excellent focus! Zero or minor warnings detected.'
                : score >= 85
                ? 'Standard developer activity. Low compliance risk.'
                : score >= 70
                ? 'Multiple browser tab switches or exits detected. Moderate risk.'
                : 'High warning density. Integrity report recommended for review.'}
            </p>
          </div>
        </div>

      </div>

      {/* Warnings Log Timeline */}
      <div className="space-y-4">
        <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Integrity Logs Timeline</h4>
        {events.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs font-semibold bg-slate-50 rounded-2xl">
            No integrity incidents logged for this session.
          </div>
        ) : (
          <div className="border border-slate-100 rounded-3xl overflow-hidden divide-y divide-slate-100">
            {events.map((ev) => (
              <div key={ev.id} className="p-5 flex items-center justify-between gap-6 hover:bg-slate-50/50 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="p-2 rounded-xl bg-slate-50 text-slate-500 shrink-0">
                    <Clock size={15} />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900">{ev.event_type.replace('_', ' ')}</h5>
                    <p className="text-[11px] text-slate-500 font-medium">{ev.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-right">
                  <span className="text-[10px] font-bold text-slate-450 pr-2">
                    {ev.confidence < 1.0 ? `Conf: ${Math.round(ev.confidence * 100)}%` : ''}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {new Date(ev.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                  <span className="px-3 py-1 bg-red-55/10 text-red-600 rounded-full text-[10px] font-extrabold shrink-0 border border-red-100/10">
                    -{ev.penalty} points
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Compliance recommendations box */}
      <div className="space-y-4 pt-6 border-t border-slate-100">
        <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Compliance Recommendations</h4>
        <div className="p-6 rounded-3xl bg-slate-50 border border-slate-100 space-y-3 text-xs font-semibold text-slate-600">
          {events.length === 0 ? (
            <p className="text-slate-500">Fantastic job adhering to compliance guidelines. Keep up the high standard!</p>
          ) : (
            <ul className="space-y-2 list-disc list-inside">
              {Array.from(new Set(events.map(e => e.event_type))).map((type, i) => {
                if (type === 'TAB_SWITCH' || type === 'WINDOW_BLUR') {
                  return <li key={i}>Ensure browser notifications/popups are disabled and avoid shifting tabs during active rounds.</li>;
                }
                if (type === 'PHONE_DETECTED') {
                  return <li key={i}>Remove all mobile phones, tablets, and external device accessories from your workspace.</li>;
                }
                if (type === 'LOOKING_AWAY' || type === 'HEAD_TURNED') {
                  return <li key={i}>Maintain direct focus and eye contact with the center camera lens during response delivery.</li>;
                }
                if (type === 'NO_FACE' || type === 'BLACK_FRAME') {
                  return <li key={i}>Position your desk in a well-lit environment and avoid covering the webcam feed.</li>;
                }
                if (type === 'MULTIPLE_FACES' || type === 'SECOND_PERSON_DETECTED') {
                  return <li key={i}>Conduct the interview in a private room free from additional background personnel.</li>;
                }
                return null;
              })}
            </ul>
          )}
        </div>
      </div>

    </GlassPanel>
  );
}
