import { useEffect, useRef } from 'react';
import { useIntegrity } from '../hooks/useIntegrity';
import { useFaceDetection } from '../hooks/useFaceDetection';
import { CAMERA_STATES } from '../services/CameraService';
import { FACE_STATES } from '../services/FaceDetectionService';
import { Camera } from 'lucide-react';

export default function CameraMonitor() {
  const {
    mediaStream,
    cameraState,
    reportIntegrityEvent,
    clearActiveWarning
  } = useIntegrity();

  const previewVideoRef = useRef(null);
  const overlayCanvasRef = useRef(null);

  // Invoke face detection hook
  const {
    aiLoaded,
    faceState,
    bindVideoFeed,
    runDetection
  } = useFaceDetection(mediaStream, cameraState, reportIntegrityEvent, clearActiveWarning);

  // Bind video feed stream
  useEffect(() => {
    if (mediaStream && cameraState === CAMERA_STATES.CAMERA_CONNECTED) {
      bindVideoFeed(mediaStream);
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = mediaStream;
      }
    }
  }, [mediaStream, cameraState, bindVideoFeed]);

  // Continuously execute MediaPipe face landmarks detection loop (every 500ms)
  useEffect(() => {
    if (cameraState !== CAMERA_STATES.CAMERA_CONNECTED || !mediaStream || !aiLoaded) {
      // Clear canvas overlay when disconnected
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

  // Determine indicator badges text and styles
  const getCameraStatusStyle = () => {
    if (cameraState === CAMERA_STATES.CAMERA_CONNECTING) {
      return { bg: 'bg-amber-500/80 text-white', label: 'Connecting...' };
    }
    if (cameraState === CAMERA_STATES.CAMERA_PERMISSION_DENIED) {
      return { bg: 'bg-red-650 text-white', label: 'Permission Denied' };
    }
    if (cameraState === CAMERA_STATES.CAMERA_DISCONNECTED) {
      return { bg: 'bg-red-600 text-white', label: 'Camera Disconnected' };
    }
    
    // Camera is connected -> Status displays active face state
    switch (faceState) {
      case FACE_STATES.FACE_DETECTED:
        return { bg: 'bg-emerald-500/80 text-white', label: '🟢 Face Detected' };
      case FACE_STATES.NO_FACE:
        return { bg: 'bg-amber-500/80 text-white', label: '🟡 No Face Detected' };
      case FACE_STATES.MULTIPLE_FACES:
        return { bg: 'bg-red-500/80 text-white', label: '🔴 Multiple Faces' };
      case FACE_STATES.LOOKING_AWAY:
        return { bg: 'bg-amber-500/80 text-white', label: '🟡 Looking Away' };
      case FACE_STATES.HEAD_TURNED:
        return { bg: 'bg-amber-500/80 text-white', label: '🟡 Head Turned' };
      default:
        return { bg: 'bg-slate-500/80 text-white', label: 'Processing' };
    }
  };

  const style = getCameraStatusStyle();
  const isLive = cameraState === CAMERA_STATES.CAMERA_CONNECTED;

  return (
    <div className="fixed bottom-6 right-6 z-40 bg-white border border-slate-100 rounded-2xl shadow-premium p-2 flex flex-col gap-1.5 w-40 backdrop-blur-md select-none pointer-events-auto">
      <div className="relative rounded-xl overflow-hidden aspect-video bg-slate-950 border border-slate-100/50 flex items-center justify-center">
        
        {isLive ? (
          <>
            <video
              ref={previewVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover scale-x-[-1]"
            />
            {/* Overlay Bounding Box Canvas */}
            <canvas
              ref={overlayCanvasRef}
              width={158}
              height={118}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />
          </>
        ) : (
          /* Gray Placeholder for disconnected state */
          <div className="flex flex-col items-center justify-center gap-1.5 w-full h-full bg-slate-100 text-slate-400">
            <Camera size={18} className="stroke-[1.5]" />
            <span className="text-[7px] font-black uppercase tracking-widest leading-none">No Stream</span>
          </div>
        )}

        <div className={`absolute top-1 left-1 px-1.5 py-0.5 rounded-md text-[7px] font-black uppercase tracking-wider leading-none ${style.bg}`}>
          {style.label}
        </div>
      </div>
      <div className="flex items-center justify-between px-1 text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">
        <span>Candidate Feed</span>
        <span className={`w-1 h-1 rounded-full ${!isLive ? 'bg-red-500' : 'bg-emerald-500 animate-pulse'}`} />
      </div>
    </div>
  );
}
