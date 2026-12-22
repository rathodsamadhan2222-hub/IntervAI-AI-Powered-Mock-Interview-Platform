import React from 'react';
import { Camera, CameraOff, Loader2 } from 'lucide-react';
import { CAMERA_STATES } from '../services/CameraService';

export default function CameraStatusCard({ state }) {
  const getStatusConfig = () => {
    switch (state) {
      case CAMERA_STATES.CAMERA_CONNECTED:
        return {
          icon: <Camera size={16} className="text-emerald-500" />,
          label: 'Connected',
          badgeStyle: 'bg-emerald-50/50 text-emerald-600 border-emerald-100',
          dotColor: 'bg-emerald-500',
        };
      case CAMERA_STATES.CAMERA_CONNECTING:
        return {
          icon: <Loader2 size={16} className="text-blue-500 animate-spin" />,
          label: 'Connecting...',
          badgeStyle: 'bg-blue-50/50 text-blue-600 border-blue-100',
          dotColor: 'bg-blue-500',
        };
      case CAMERA_STATES.CAMERA_PERMISSION_DENIED:
        return {
          icon: <CameraOff size={16} className="text-orange-500" />,
          label: 'Permission Denied',
          badgeStyle: 'bg-orange-50/50 text-orange-600 border-orange-100',
          dotColor: 'bg-orange-500',
        };
      case CAMERA_STATES.CAMERA_UNAVAILABLE:
        return {
          icon: <CameraOff size={16} className="text-slate-400" />,
          label: 'Unavailable',
          badgeStyle: 'bg-slate-50/50 text-slate-500 border-slate-100',
          dotColor: 'bg-slate-400',
        };
      case CAMERA_STATES.CAMERA_DISCONNECTED:
      default:
        return {
          icon: <CameraOff size={16} className="text-red-500" />,
          label: 'Disconnected',
          badgeStyle: 'bg-red-50/50 text-red-600 border-red-100',
          dotColor: 'bg-red-500',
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
          <h4 className="text-[10px] font-black text-slate-450 uppercase tracking-widest leading-none mb-1">Webcam Feed</h4>
          <div className="flex items-center gap-1.5">
            <span className={`w-1.5 h-1.5 rounded-full ${config.dotColor} ${state === CAMERA_STATES.CAMERA_CONNECTING ? '' : 'animate-pulse'}`} />
            <span className="text-[11px] font-extrabold text-slate-800 leading-none">{config.label}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
