import React from 'react';
import { Eye, EyeOff, UserCheck, UserX, Loader2, Brain } from 'lucide-react';
import { FACE_STATES } from '../services/FaceDetectionService';

export default function FaceStatusCard({ state }) {
  const getStatusConfig = () => {
    switch (state) {
      case FACE_STATES.FACE_DETECTED:
        return {
          icon: <UserCheck size={16} className="text-emerald-500" />,
          label: 'Face Detected',
          dotColor: 'bg-emerald-500',
        };
      case FACE_STATES.SEARCHING:
        return {
          icon: <Loader2 size={16} className="text-blue-500 animate-spin" />,
          label: 'Searching for Face...',
          dotColor: 'bg-blue-500',
        };
      case FACE_STATES.NO_FACE:
        return {
          icon: <UserX size={16} className="text-yellow-500" />,
          label: 'No Face Detected',
          dotColor: 'bg-yellow-500',
        };
      case FACE_STATES.MULTIPLE_FACES:
        return {
          icon: <UserX size={16} className="text-red-500" />,
          label: 'Multiple Faces',
          dotColor: 'bg-red-500',
        };
      case FACE_STATES.LOOKING_AWAY:
        return {
          icon: <EyeOff size={16} className="text-orange-500" />,
          label: 'Looking Away',
          dotColor: 'bg-orange-500',
        };
      case FACE_STATES.HEAD_TURNED:
        return {
          icon: <EyeOff size={16} className="text-orange-500" />,
          label: 'Head Turned',
          dotColor: 'bg-orange-500',
        };
      case FACE_STATES.PAUSED:
      default:
        return {
          icon: <EyeOff size={16} className="text-slate-400" />,
          label: 'Face Detection Paused',
          dotColor: 'bg-slate-400',
        };
    }
  };

  const config = getStatusConfig();

  return (
    <div className="flex items-center justify-between p-2.5 rounded-2xl bg-white/40 border border-white/60 backdrop-blur-md transition-all select-none">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-slate-50/80 flex items-center justify-center border border-slate-100/50 shadow-sm shrink-0">
          {config.icon}
        </div>
        <div>
          <h4 className="text-[10px] font-black text-slate-450 uppercase tracking-widest leading-none mb-1">AI Face Tracking</h4>
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${config.dotColor} ${state === FACE_STATES.SEARCHING ? '' : 'animate-pulse'}`} />
            <span className="text-[11px] font-extrabold text-slate-800 leading-none">{config.label}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
