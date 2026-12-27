import { useEffect, useRef } from 'react';
import { useIntegrity } from '../hooks/useIntegrity';
import { useFaceDetection } from '../hooks/useFaceDetection';
import { CAMERA_STATES } from '../services/CameraService';
import { FACE_STATES } from '../services/FaceDetectionService';
import { CameraOff } from 'lucide-react';
import CameraStatusCard from './CameraStatusCard';
import FaceStatusCard from './FaceStatusCard';

export default function InterviewIntegrityPanel() {
  const {
    mediaStream,
    cameraState,
    startCamera,
    reportIntegrityEvent,
    clearActiveWarning
  } = useIntegrity();

  const previewVideoRef = useRef(null);
  const overlayCanvasRef = useRef(null);

  // Bind custom face landmark estimation hooks
  const {
    aiLoaded,
    faceState,
    detectionConfidence,
    bindVideoFeed,
    runDetection
  } = useFaceDetection(mediaStream, cameraState, reportIntegrityEvent, clearActiveWarning);

  // Binds track streams to video element
  useEffect(() => {
    if (mediaStream && cameraState === CAMERA_STATES.CAMERA_CONNECTED) {
      bindVideoFeed(mediaStream);
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = mediaStream;
      }
    }
  }, [mediaStream, cameraState, bindVideoFeed]);

  // Decoupled continuous MediaPipe estimation loop running every 500ms
  useEffect(() => {
    if (cameraState !== CAMERA_STATES.CAMERA_CONNECTED || !mediaStream || !aiLoaded) {
      // Clean canvas overlay
      const canvas = overlayCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      return;
    }

    const interval = setInterval(() => {
      runDetection(overlayCanvasRef.current);
    }, 500); // Throttled every 500ms

    return () => clearInterval(interval);
  }, [aiLoaded, mediaStream, cameraState, faceState, runDetection]);

  const isLive = cameraState === CAMERA_STATES.CAMERA_CONNECTED;

  return (
    <div className="fixed bottom-6 right-6 z-40 bg-white/70 backdrop-blur-md border border-white/80 rounded-3xl shadow-premium p-3 flex flex-col gap-3 w-52 select-none pointer-events-auto">
      
      {/* 1. Mirrored Camera Feed Preview Area */}
      <div className="relative rounded-2xl overflow-hidden aspect-video bg-slate-950 border border-slate-100/50 flex items-center justify-center shadow-inner">
        {isLive ? (
          <>
            <video
              ref={previewVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover scale-x-[-1]"
            />
            {/* Overlay bounding box canvas layer */}
            <canvas
              ref={overlayCanvasRef}
              width={208} // matching w-52 card container width
              height={156} // 4:3 video ratio
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
            
            {/* Real-time detection confidence overlay badge */}
            {faceState === FACE_STATES.FACE_DETECTED && detectionConfidence > 0 && (
              <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-lg bg-black/60 text-white text-[7px] font-black uppercase tracking-wider leading-none backdrop-blur-sm">
                Conf: {Math.round(detectionConfidence * 100)}%
              </div>
            )}
          </>
        ) : (
          /* Gray lock placeholder view when offline */
          <div className="flex flex-col items-center justify-center gap-1 p-4 text-center">
            <CameraOff size={18} className="text-red-500 animate-pulse stroke-[1.5]" />
            <h5 className="text-[10px] font-black text-slate-800 uppercase tracking-widest leading-none mt-1">Camera Offline</h5>
            <p className="text-[7.5px] font-black text-slate-400 uppercase tracking-widest leading-none mt-1">Waiting for camera...</p>
            <button
              onClick={startCamera}
              className="mt-2.5 px-3 py-1 text-[8px] font-black uppercase tracking-widest bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-colors shadow-sm select-none"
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
