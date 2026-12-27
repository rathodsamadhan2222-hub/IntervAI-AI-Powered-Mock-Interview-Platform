import { useEffect, useRef, useState, useCallback } from 'react';
import { loadAIScripts } from '../services/CameraIntegrityService';
import { FaceDetectionService, FACE_STATES } from '../services/FaceDetectionService';
import { CAMERA_STATES } from '../services/CameraService';

export function useFaceDetection(mediaStream, cameraState, onIntegrityEvent, onClearWarning, overlayCanvasRef) {
  const [aiLoaded, setAiLoaded] = useState(false);
  const [loadingError, setLoadingError] = useState(false);
  const [aiInitError, setAiInitError] = useState(null);
  const [aiLoadingStatus, setAiLoadingStatus] = useState('loading_scripts'); // 'loading_scripts' | 'loading_model' | 'ready' | 'failed'
  
  const [detectedFaceState, setDetectedFaceState] = useState(FACE_STATES.PAUSED);
  const [detectedConfidence, setDetectedConfidence] = useState(0);
  const cameraActive = cameraState === CAMERA_STATES.CAMERA_CONNECTED && Boolean(mediaStream);
  const faceState = cameraActive
    ? (detectedFaceState === FACE_STATES.PAUSED ? FACE_STATES.SEARCHING : detectedFaceState)
    : FACE_STATES.PAUSED;
  const detectionConfidence = cameraActive ? detectedConfidence : 0;
  const [initTrigger, setInitTrigger] = useState(0);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const startDetectionLoggedRef = useRef(false);
  const lastStateLoggedRef = useRef(null);
  
  const faceDetectorRef = useRef(null);
  const objectDetectorRef = useRef(null);

  const lastFaceTimeRef = useRef(0);
  const consecutiveEyesClosedRef = useRef(0);
  const consecutiveHeadTurnedRef = useRef(0);

  const logFaceStateChange = useCallback((newState) => {
    if (lastStateLoggedRef.current === newState) return;
    lastStateLoggedRef.current = newState;

    if (newState === FACE_STATES.FACE_DETECTED) {
      console.log('[Face] 1 Face Found');
    } else if (newState === FACE_STATES.NO_FACE) {
      console.log('[Face] No Face');
    } else if (newState === FACE_STATES.MULTIPLE_FACES) {
      console.log('[Face] Multiple Faces');
    } else if (newState === FACE_STATES.SEARCHING) {
      console.log('[Face] Searching...');
    }
  }, []);

  // Automatic restart on detector crash
  const handleDetectorCrash = useCallback(() => {
    console.warn('[Face] Detector crashed, restarting...');
    setAiLoaded(false);
    faceDetectorRef.current = null;
    setTimeout(() => {
      setInitTrigger((prev) => prev + 1);
    }, 1500);
  }, []);

  // 1. Initialize TFJS & MediaPipe models
  useEffect(() => {
    let active = true;
    startDetectionLoggedRef.current = false;

    async function initAI() {
      // If we already have the detector created, don't recreate it
      if (faceDetectorRef.current) {
        setAiLoaded(true);
        setAiLoadingStatus('ready');
        setDetectedFaceState(FACE_STATES.SEARCHING);
        logFaceStateChange(FACE_STATES.SEARCHING);
        return;
      }

      setLoadingError(false);
      setAiInitError(null);
      setAiLoaded(false);

      console.log('[Face] Loading MediaPipe');

      // A. Load MediaPipe script assets
      try {
        setAiLoadingStatus('loading_scripts');
        await loadAIScripts();
        if (!active) return;
      } catch (err) {
        console.error('[Face] Scripts load failed with stack trace:', err);
        if (active) {
          setAiInitError(err.message || 'MediaPipe scripts failed to load.');
          setLoadingError(true);
          setAiLoadingStatus('failed');
          setDetectedFaceState(FACE_STATES.PAUSED);
        }
        return;
      }

      // B. Download and verify Face Model with 3 retries
      setAiLoadingStatus('loading_model');
      let faceDetector = null;
      let objectDetector = null;
      let lastError = null;

      const faceModel = window.faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh;

      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          console.log(`[Face] Loading Face Model (Attempt ${attempt}/3)...`);
          
          faceDetector = await window.faceLandmarksDetection.createDetector(faceModel, {
            runtime: 'mediapipe',
            solutionPath: attempt === 1 
              ? 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619'
              : 'https://unpkg.com/@mediapipe/face_mesh@0.4.1633559619',
          });

          // Verify model instance downloaded
          if (faceDetector && typeof faceDetector.estimateFaces === 'function') {
            console.log('[Face] Detector Created');
            break;
          } else {
            throw new Error('Downloaded model detector instance validation failed.');
          }
        } catch (err) {
          console.error(`[Face] Detector creation failed on attempt ${attempt}:`, err);
          lastError = err;
          if (attempt < 3) {
            await new Promise((r) => setTimeout(r, 1000));
          }
        }
      }

      // Check if detector loaded successfully
      if (!faceDetector) {
        if (active) {
          setAiInitError(lastError?.message || 'Face model download failed after 3 attempts.');
          setLoadingError(true);
          setAiLoadingStatus('failed');
          setDetectedFaceState(FACE_STATES.PAUSED);
        }
        return;
      }

      // C. Download COCO-SSD Object Detector
      try {
        objectDetector = await window.cocoSsd.load({ base: 'lite_mobilenet_v2' });
      } catch (err) {
        console.warn('[Face] COCO-SSD detector download failed, continuing without object tracking:', err);
      }

      if (active) {
        faceDetectorRef.current = faceDetector;
        objectDetectorRef.current = objectDetector;
        setAiLoaded(true);
        setAiLoadingStatus('ready');
        setDetectedFaceState(FACE_STATES.SEARCHING);
        logFaceStateChange(FACE_STATES.SEARCHING);
      }
    }

    // Only run initAI if trigger is greater than 0
    if (initTrigger > 0) {
      initAI();
    }

    return () => {
      active = false;
    };
  }, [initTrigger, logFaceStateChange]);

  // 2. Track camera transitions without synchronously setting React state in an effect.
  useEffect(() => {
    if (!cameraActive) {
      lastFaceTimeRef.current = 0;
      consecutiveEyesClosedRef.current = 0;
      consecutiveHeadTurnedRef.current = 0;
      return;
    }

    if (lastFaceTimeRef.current === 0) {
      lastFaceTimeRef.current = Date.now();
    }
    if (detectedFaceState === FACE_STATES.PAUSED) {
      logFaceStateChange(FACE_STATES.SEARCHING);
    }
  }, [cameraActive, detectedFaceState, logFaceStateChange]);

  // 4. Inference execution logic
  const runDetection = useCallback(async (overlayCanvas) => {
    // If not fully connected or loaded, skip detection entirely and clear canvas
    if (cameraState !== CAMERA_STATES.CAMERA_CONNECTED || !mediaStream || !aiLoaded) {
      if (overlayCanvas) {
        const overlayCtx = overlayCanvas.getContext('2d');
        if (overlayCtx) overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
      }
      return;
    }

    // Capture standard video references
    if (!videoRef.current || !canvasRef.current) return;
    const vEl = videoRef.current;
    const cEl = canvasRef.current;
    const ctx = cEl.getContext('2d');
    
    if (!ctx) return;

    // Check if the HTML video player has actual frames buffered (readyState >= HAVE_CURRENT_DATA)
    if (vEl.readyState < 2) {
      setDetectedFaceState(FACE_STATES.SEARCHING);
      logFaceStateChange(FACE_STATES.SEARCHING);
      return;
    }

    // Log loop initialization once
    if (!startDetectionLoggedRef.current) {
      console.log('[Face] Detection Started');
      startDetectionLoggedRef.current = true;
    }

    try {
      const overlayCtx = overlayCanvas ? overlayCanvas.getContext('2d') : null;

      ctx.drawImage(vEl, 0, 0, 320, 240);
      let activeStatus = FACE_STATES.FACE_DETECTED;
      let activeConf = 0;

      // A. Run Face Mesh Detection
      if (faceDetectorRef.current) {
        const faces = await faceDetectorRef.current.estimateFaces(cEl);

        if (faces.length === 0) {
          activeConf = 0;
          const elapsed = Date.now() - lastFaceTimeRef.current;
          if (elapsed > 3000) {
            activeStatus = FACE_STATES.NO_FACE;
            onIntegrityEvent?.('NO_FACE');
          } else {
            // Retain previous state during debounce window
            activeStatus = faceState === FACE_STATES.PAUSED ? FACE_STATES.SEARCHING : faceState;
          }
          
          if (overlayCanvas && overlayCtx) {
            overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
          }
        } else if (faces.length > 1) {
          lastFaceTimeRef.current = Date.now();
          activeStatus = FACE_STATES.MULTIPLE_FACES;
          onIntegrityEvent?.('MULTIPLE_FACES');
          onClearWarning?.();
          
          const maxScore = Math.max(...faces.map(f => f.score ?? f.box.score ?? 0.98));
          activeConf = maxScore;

          if (overlayCanvas && overlayCtx) {
            overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
          }
        } else {
          activeStatus = FACE_STATES.FACE_DETECTED;
          onClearWarning?.();

          const face = faces[0];
          const box = face.box;
          activeConf = face.score ?? box.score ?? 0.98;

          // Out of frame check
          const isOutOfFrame =
            box.xMin < 10 ||
            box.yMin < 10 ||
            box.xMax > 310 ||
            box.yMax > 230;

          if (isOutOfFrame) {
            if (lastFaceTimeRef.current === 0) {
              lastFaceTimeRef.current = Date.now();
            }
            const elapsed = Date.now() - lastFaceTimeRef.current;
            if (elapsed > 3000) {
              activeStatus = FACE_STATES.NO_FACE;
              onIntegrityEvent?.('NO_FACE', 'Face out of frame boundaries');
            } else {
              activeStatus = faceState;
            }
            if (overlayCanvas && overlayCtx) {
              overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
            }
          } else {
            lastFaceTimeRef.current = Date.now();
            // Face is centered: Draw bounding box overlay green rectangle and text
            if (overlayCanvas && overlayCtx) {
              FaceDetectionService.drawFaceBox(overlayCtx, box, overlayCanvas.width, overlayCanvas.height);
            }

            // Pose classifications
            const evaluation = FaceDetectionService.classifyFaceState(faces);
            if (evaluation.state === FACE_STATES.LOOKING_AWAY) {
              activeStatus = FACE_STATES.LOOKING_AWAY;
              onIntegrityEvent?.('LOOKING_AWAY');
            } else if (evaluation.state === FACE_STATES.HEAD_TURNED) {
              consecutiveHeadTurnedRef.current += 1;
              if (consecutiveHeadTurnedRef.current >= 3) {
                activeStatus = FACE_STATES.HEAD_TURNED;
                onIntegrityEvent?.('HEAD_TURNED');
              }
            } else {
              consecutiveHeadTurnedRef.current = 0;
            }
          }
        }
      }

      // B. Run COCO-SSD Object Detector
      if (objectDetectorRef.current) {
        const objects = await objectDetectorRef.current.detect(cEl);

        const phone = objects.find((obj) => obj.class === 'cell phone' && obj.score > 0.65);
        if (phone) {
          onIntegrityEvent?.('PHONE_DETECTED', 'Mobile phone detected with high confidence', phone.score);
        }

        const people = objects.filter((obj) => obj.class === 'person' && obj.score > 0.65);
        if (people.length > 1) {
          onIntegrityEvent?.('SECOND_PERSON_DETECTED', 'Multiple people detected in video stream', people[0].score);
          activeStatus = FACE_STATES.MULTIPLE_FACES;
        }
      }

      setDetectedFaceState(activeStatus);
      logFaceStateChange(activeStatus);
      setDetectedConfidence(activeConf);
    } catch (err) {
      console.error('[Face] Detector exception during frame run:', err);
      handleDetectorCrash();
    }
  }, [cameraState, mediaStream, aiLoaded, faceState, onIntegrityEvent, onClearWarning, logFaceStateChange, handleDetectorCrash]);

  // 3. Recursive requestAnimationFrame loop running frame detection
  useEffect(() => {
    let active = true;
    let requestFrameId = null;
    let lastDetectionTime = 0;

    const loop = async () => {
      if (!active) return;

      if (cameraState === CAMERA_STATES.CAMERA_CONNECTED && mediaStream && aiLoaded) {
        const now = Date.now();
        // Run detection every 350ms to throttle expensive inference
        if (now - lastDetectionTime >= 350) {
          lastDetectionTime = now;
          await runDetection(overlayCanvasRef?.current);
        }
      }

      requestFrameId = requestAnimationFrame(loop);
    };

    if (aiLoaded && cameraState === CAMERA_STATES.CAMERA_CONNECTED) {
      startDetectionLoggedRef.current = false;
      requestFrameId = requestAnimationFrame(loop);
    }

    return () => {
      active = false;
      if (requestFrameId) {
        cancelAnimationFrame(requestFrameId);
      }
    };
  }, [aiLoaded, cameraState, mediaStream, overlayCanvasRef, runDetection]);

  const bindVideoFeed = useCallback((streamElement) => {
    if (!streamElement) return;

    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      } catch {
        // The previous video element may already have been detached.
      }
    }

    const video = document.createElement('video');
    // Ensure video only stream (exclude audio track)
    const videoTrackStream = new MediaStream(streamElement.getVideoTracks());
    video.srcObject = videoTrackStream;
    video.muted = true;
    video.playsInline = true;
    
    const handleLoadedData = () => {
      console.log('[Face] Webcam Ready');
      // Automatically Initialize MediaPipe when webcam is ready
      setInitTrigger((prev) => prev + 1);
    };

    video.addEventListener('loadeddata', handleLoadedData);
    video.play().catch((err) => {
      console.error('[Face] Error playing video feed:', err);
    });
    
    videoRef.current = video;

    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    canvasRef.current = canvas;
  }, []);

  const retryInit = () => {
    console.log('[Face] Triggering manual retry of model load...');
    setInitTrigger((prev) => prev + 1);
  };

  // 5. Release MediaPipe resources cleanly on unmount
  useEffect(() => {
    return () => {
      if (faceDetectorRef.current && typeof faceDetectorRef.current.close === 'function') {
        try {
          faceDetectorRef.current.close();
        } catch {
          // The detector may already be disposed by the browser.
        }
      }
      videoRef.current = null;
      canvasRef.current = null;
      faceDetectorRef.current = null;
      objectDetectorRef.current = null;
    };
  }, []);

  return {
    aiLoaded,
    loadingError,
    aiInitError,
    aiLoadingStatus,
    faceState,
    detectionConfidence,
    bindVideoFeed,
    runDetection,
    retryInit,
  };
}
