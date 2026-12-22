import React, { useEffect, useRef } from 'react';
import { useIntegrity } from '../hooks/useIntegrity';
import { useFaceDetection } from '../hooks/useFaceDetection';
import { CAMERA_STATES } from '../services/CameraService';
import { FACE_STATES } from '../services/FaceDetectionService';
import { CameraOff, AlertTriangle } from 'lucide-react';
import CameraStatusCard from './CameraStatusCard';
import FaceStatusCard from './FaceStatusCard';

export default function InterviewMonitoringPanel() {
  const {
    mediaStream,
    cameraState,
    startCamera,
    registerVideo,
    reportIntegrityEvent,
    clearActiveWarning
  } = useIntegrity();

  const previewVideoRef = useRef(null);
  const overlayCanvasRef = useRef(null);

  // Invoke face detection hook
  const {
    aiLoaded,
    loadingError,
    aiInitError,
    aiLoadingStatus,
    faceState,
    detectionConfidence,
    bindVideoFeed,
    runDetection,
    retryInit
  } = useFaceDetection(mediaStream, cameraState, reportIntegrityEvent, clearActiveWarning, overlayCanvasRef);

  // 1. Register local video player element to camera stream provider hook
  useEffect(() => {
    if (previewVideoRef.current) {
      registerVideo(previewVideoRef.current);
    }
  }, [previewVideoRef, mediaStream, cameraState]);

  // 2. Bind MediaStream tracks to hidden detection processing elements
  useEffect(() => {
    if (mediaStream && cameraState === CAMERA_STATES.CAMERA_CONNECTED) {
      bindVideoFeed(mediaStream);
    }
  }, [mediaStream, cameraState]);

  const isLive = cameraState === CAMERA_STATES.CAMERA_CONNECTED || (cameraState === CAMERA_STATES.CAMERA_CONNECTING && mediaStream);

  return (
    <div className="fixed bottom-6 right-6 z-40 bg-white/70 backdrop-blur-md border border-white/80 rounded-[20px] shadow-premium p-5 flex flex-col gap-3.5 w-[360px] select-none pointer-events-auto">
      
      {/* 1. Mirrored Camera Feed Preview / Offline Placeholder / AI Failures */}
      <div className="relative rounded-[20px] overflow-hidden w-[320px] h-[240px] aspect-[4/3] bg-slate-950 border border-slate-100/50 flex items-center justify-center shadow-inner">
        {loadingError ? (
          /* Red placeholder when AI setup fails */
          <div className="flex flex-col items-center justify-center gap-1 p-3 text-center w-full h-full bg-slate-100">
            <AlertTriangle size={18} className="text-red-500 animate-bounce stroke-[1.5]" />
            <h5 className="text-[10px] font-black text-slate-800 uppercase tracking-widest leading-none mt-1">AI Setup Failed</h5>
            <p className="text-[8px] font-bold text-slate-400 max-h-12 overflow-y-auto px-1 select-text">
              {aiInitError || 'AI scripts failed to load.'}
            </p>
            <button
              onClick={retryInit}
              className="mt-2 px-2.5 py-1 text-[8px] font-black uppercase tracking-wider bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl transition-colors shadow-sm select-none"
            >
              Retry AI Setup
            </button>
          </div>
        ) : isLive ? (
          <>
            <video
              ref={previewVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover scale-x-[-1]"
            />
            {/* Transparent bounding boxes overlay canvas */}
            <canvas
              ref={overlayCanvasRef}
              width={320}
              height={240}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
            
          </>
        ) : (
          /* Premium gray placeholder view when offline */
          <div className="flex flex-col items-center justify-center gap-1 p-4 text-center">
            <CameraOff size={18} className="text-red-500 animate-pulse stroke-[1.5]" />
            <h5 className="text-[10px] font-black text-slate-800 uppercase tracking-widest leading-none mt-1">Camera Offline</h5>
            <p className="text-[7.5px] font-black text-slate-400 uppercase tracking-widest leading-none mt-1">Waiting for camera...</p>
            <button
              onClick={startCamera}
              className="mt-2.5 px-3 py-1 text-[8px] font-black uppercase tracking-widest bg-indigo-650 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-md select-none transform hover:scale-102 hover:-translate-y-0.5"
            >
              Reconnect
            </button>
          </div>
        )}
      </div>

      {/* 2. Decoupled status indicators list */}
      <div className="flex flex-col gap-2">
        <CameraStatusCard state={cameraState} />
        <FaceStatusCard state={faceState} />
      </div>

    </div>
  );
}
