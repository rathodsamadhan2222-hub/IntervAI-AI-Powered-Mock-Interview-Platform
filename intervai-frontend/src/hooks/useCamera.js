import { useState, useEffect, useRef } from 'react';
import { CameraService, CAMERA_STATES } from '../services/CameraService';

export function useCamera() {
  const [mediaStream, setMediaStream] = useState(null);
  const [cameraState, setCameraState] = useState(CAMERA_STATES.CAMERA_CONNECTING);
  
  const streamRef = useRef(null);
  const videoElementRef = useRef(null);
  const playTriggeredRef = useRef(false);

  // Keep references updated
  useEffect(() => {
    streamRef.current = mediaStream;
  }, [mediaStream]);

  /**
   * Registers on-screen video elements to bind the mediaStream feed
   */
  const registerVideo = (el) => {
    if (!el) return;
    videoElementRef.current = el;
    playTriggeredRef.current = false;
    
    // If stream already exists, bind it instantly
    const activeStream = streamRef.current;
    if (activeStream && el.srcObject !== activeStream) {
      el.srcObject = activeStream;
      triggerVideoPlay(el);
    }
  };

  /**
   * Helper that executes play() promise constraints cleanly
   */
  const triggerVideoPlay = async (video) => {
    if (!video || playTriggeredRef.current) return;
    try {
      playTriggeredRef.current = true;
      video.muted = true;
      video.playsInline = true;
      await video.play();
      console.log('[useCamera] Video element play successfully executed.');
    } catch (err) {
      playTriggeredRef.current = false;
      console.warn('[useCamera] Video element play() promise execution rejected:', err);
    }
  };

  const startCamera = async () => {
    console.log('[Camera] Opening Webcam');
    setCameraState(CAMERA_STATES.CAMERA_CONNECTING);
    playTriggeredRef.current = false;

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setMediaStream(stream);

        // Bind preview video if registered
        const video = videoElementRef.current;
        if (video) {
          video.srcObject = stream;
          await triggerVideoPlay(video);
        }
        console.log('[Camera] Webcam Ready');

        // Setup immediate track status triggers
        const cleanupListeners = CameraService.bindTrackListeners(stream, {
          onEnded: () => {
            console.log('[useCamera] Track ended event received');
            setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
          },
          onMute: () => {
            console.log('[useCamera] Track mute event received');
            setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
          },
          onUnmute: () => {
            console.log('[useCamera] Track unmute event received');
            setCameraState(CAMERA_STATES.CAMERA_CONNECTED);
          }
        });

        return { stream, cleanupListeners };
      } else {
        setCameraState(CAMERA_STATES.CAMERA_UNAVAILABLE);
        return { stream: null, cleanupListeners: () => {} };
      }
    } catch (err) {
      console.warn('[useCamera] Failed to capture MediaStream:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraState(CAMERA_STATES.CAMERA_PERMISSION_DENIED);
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraState(CAMERA_STATES.CAMERA_UNAVAILABLE);
      } else {
        setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
      }
      return { stream: null, cleanupListeners: () => {} };
    }
  };

  const stopCamera = () => {
    if (mediaStream) {
      mediaStream.getTracks().forEach((track) => track.stop());
      setMediaStream(null);
    }
    const video = videoElementRef.current;
    if (video) {
      video.srcObject = null;
    }
    playTriggeredRef.current = false;
    setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
  };

  // 1. Double check all 6 validation rules every 500ms to guarantee state consistency
  useEffect(() => {
    const handleSync = () => {
      const activeStream = streamRef.current;
      const video = videoElementRef.current;

      if (!activeStream) {
        if (
          cameraState !== CAMERA_STATES.CAMERA_PERMISSION_DENIED &&
          cameraState !== CAMERA_STATES.CAMERA_UNAVAILABLE &&
          cameraState !== CAMERA_STATES.CAMERA_CONNECTING
        ) {
          setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
        }
        return;
      }

      // Check track constraints and readyState
      const isValid = CameraService.isValidAndActive(activeStream, video);
      
      if (isValid) {
        if (cameraState !== CAMERA_STATES.CAMERA_CONNECTED) {
          setCameraState(CAMERA_STATES.CAMERA_CONNECTED);
        }
      } else {
        // If stream is active but readyState is not HAVE_CURRENT_DATA yet, keep as connecting
        if (activeStream.active && (!video || video.readyState < 2)) {
          if (cameraState !== CAMERA_STATES.CAMERA_CONNECTING) {
            setCameraState(CAMERA_STATES.CAMERA_CONNECTING);
          }
          // Try to execute play again if it was skipped or stalled
          if (video && !playTriggeredRef.current) {
            triggerVideoPlay(video);
          }
        } else {
          if (cameraState === CAMERA_STATES.CAMERA_CONNECTED) {
            setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
          }
        }
      }
    };

    const interval = setInterval(handleSync, 500); // 500ms constraints polling check
    return () => clearInterval(interval);
  }, [cameraState]);

  // 2. Permission Change listeners
  useEffect(() => {
    let permissionStatus = null;
    
    const initPermissions = async () => {
      if (navigator.permissions && navigator.permissions.query) {
        try {
          const status = await navigator.permissions.query({ name: 'camera' });
          permissionStatus = status;
          
          const handlePermissionChange = () => {
            if (status.state === 'denied') {
              setCameraState(CAMERA_STATES.CAMERA_PERMISSION_DENIED);
              stopCamera();
            } else if (status.state === 'prompt') {
              setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
              stopCamera();
            }
          };

          status.addEventListener('change', handlePermissionChange);
          permissionStatus._listener = handlePermissionChange;
        } catch (e) {
          // ignore unsupported browsers
        }
      }
    };

    initPermissions();

    return () => {
      if (permissionStatus && permissionStatus._listener) {
        permissionStatus.removeEventListener('change', permissionStatus._listener);
      }
    };
  }, []);

  // 3. Document visibility change listeners (if tab is hidden, stop/restart stream to sync browser state)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && mediaStream) {
        const video = videoElementRef.current;
        if (video) {
          playTriggeredRef.current = false;
          triggerVideoPlay(video);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [mediaStream]);

  // 4. Handle webcam device changes
  useEffect(() => {
    const handleDeviceChange = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasVideo = devices.some((d) => d.kind === 'videoinput');
        if (!hasVideo) {
          stopCamera();
          setCameraState(CAMERA_STATES.CAMERA_UNAVAILABLE);
        } else if (cameraState === CAMERA_STATES.CAMERA_DISCONNECTED || cameraState === CAMERA_STATES.CAMERA_UNAVAILABLE) {
          startCamera();
        }
      } catch (e) {
        // ignore
      }
    };

    navigator.mediaDevices?.addEventListener('devicechange', handleDeviceChange);
    return () => {
      navigator.mediaDevices?.removeEventListener('devicechange', handleDeviceChange);
    };
  }, [mediaStream, cameraState]);

  return {
    mediaStream,
    cameraState,
    startCamera,
    stopCamera,
    registerVideo,
  };
}
