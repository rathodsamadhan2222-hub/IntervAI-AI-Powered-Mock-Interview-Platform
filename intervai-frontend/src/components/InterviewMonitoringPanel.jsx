import { useEffect, useRef } from 'react';
import { useIntegrity } from '../hooks/useIntegrity';
import { useFaceDetection } from '../hooks/useFaceDetection';
import { CAMERA_STATES } from '../services/CameraService';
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
    clearActiveWarning,
  } = useIntegrity();

  const previewVideoRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const {
    loadingError,
    aiInitError,
    faceState,
    bindVideoFeed,
    retryInit
  } = useFaceDetection(mediaStream, cameraState, reportIntegrityEvent, clearActiveWarning, overlayCanvasRef);

  useEffect(() => {
    if (previewVideoRef.current) {
      registerVideo(previewVideoRef.current);
    }
  }, [registerVideo, mediaStream, cameraState]);

  useEffect(() => {
    if (mediaStream && cameraState === CAMERA_STATES.CAMERA_CONNECTED) {
      bindVideoFeed(mediaStream);
    }
  }, [bindVideoFeed, mediaStream, cameraState]);

  const isLive =
    cameraState === CAMERA_STATES.CAMERA_CONNECTED ||
    (cameraState === CAMERA_STATES.CAMERA_CONNECTING && Boolean(mediaStream));

  return (
    <aside className="relative z-10 flex w-full min-w-0 shrink-0 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm" aria-label="Interview camera and integrity status">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
        {loadingError ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-50 p-3 text-center">
            <AlertTriangle size={18} className="text-amber-600" />
            <h5 className="text-xs font-semibold text-slate-800">Camera analysis unavailable</h5>
            <p className="max-h-12 overflow-y-auto px-1 text-xs text-slate-500">{aiInitError || 'Camera analysis could not be initialized.'}</p>
            <button type="button" onClick={retryInit} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100">
              Retry
            </button>
          </div>
        ) : isLive ? (
          <>
            <video ref={previewVideoRef} autoPlay muted playsInline className="h-full w-full scale-x-[-1] object-cover" />
            <canvas ref={overlayCanvasRef} width={320} height={240} className="pointer-events-none absolute inset-0 h-full w-full" />
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-50 p-4 text-center">
            <CameraOff size={18} className="text-slate-500" />
            <h5 className="text-xs font-semibold text-slate-800">Camera is off</h5>
            <p className="text-xs text-slate-500">Connect a camera to enable monitoring.</p>
            <button type="button" onClick={startCamera} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100">
              Connect camera
            </button>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <CameraStatusCard state={cameraState} />
        <FaceStatusCard state={faceState} />
      </div>
    </aside>
  );
}
