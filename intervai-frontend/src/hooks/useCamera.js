import { useState, useEffect, useRef, useCallback } from 'react';
import { CameraService, CAMERA_STATES } from '../services/CameraService';

export function useCamera() {
  const [mediaStream, setMediaStream] = useState(null);
  const [cameraState, setCameraState] = useState(CAMERA_STATES.CAMERA_CONNECTING);

  const streamRef = useRef(null);
  const videoElementRef = useRef(null);
  const playTriggeredRef = useRef(false);

  // Keep the ref synchronized with React state for async event handlers.
  useEffect(() => {
    streamRef.current = mediaStream;
  }, [mediaStream]);

  const triggerVideoPlay = useCallback(async (video) => {
    if (!video || playTriggeredRef.current) return;
    try {
      playTriggeredRef.current = true;
      video.muted = true;
      video.playsInline = true;
      await video.play();
      console.log('[useCamera] Video element play successfully executed.');
    } catch (error) {
      playTriggeredRef.current = false;
      console.warn('[useCamera] Video element play() promise execution rejected:', error);
    }
  }, []);

  const registerVideo = useCallback((element) => {
    if (!element) return;
    videoElementRef.current = element;
    playTriggeredRef.current = false;

    const activeStream = streamRef.current;
    if (activeStream && element.srcObject !== activeStream) {
      element.srcObject = activeStream;
      void triggerVideoPlay(element);
    }
  }, [triggerVideoPlay]);

  const startCamera = useCallback(async () => {
    console.log('[Camera] Opening Webcam');
    setCameraState(CAMERA_STATES.CAMERA_CONNECTING);
    playTriggeredRef.current = false;

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState(CAMERA_STATES.CAMERA_UNAVAILABLE);
        return { stream: null, cleanupListeners: () => undefined };
      }

      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setMediaStream(stream);

      const video = videoElementRef.current;
      if (video) {
        video.srcObject = stream;
        await triggerVideoPlay(video);
      }
      console.log('[Camera] Webcam Ready');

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
        },
      });

      return { stream, cleanupListeners };
    } catch (error) {
      console.warn('[useCamera] Failed to capture MediaStream:', error);
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        setCameraState(CAMERA_STATES.CAMERA_PERMISSION_DENIED);
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        setCameraState(CAMERA_STATES.CAMERA_UNAVAILABLE);
      } else {
        setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
      }
      return { stream: null, cleanupListeners: () => undefined };
    }
  }, [triggerVideoPlay]);

  const stopCamera = useCallback(() => {
    const activeStream = streamRef.current;
    if (activeStream) {
      activeStream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setMediaStream(null);
    }

    const video = videoElementRef.current;
    if (video) video.srcObject = null;

    playTriggeredRef.current = false;
    setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
  }, []);

  // 1. Double-check camera state every 500ms to keep the UI synchronized.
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

      const isValid = CameraService.isValidAndActive(activeStream, video);
      if (isValid) {
        if (cameraState !== CAMERA_STATES.CAMERA_CONNECTED) {
          setCameraState(CAMERA_STATES.CAMERA_CONNECTED);
        }
      } else if (activeStream.active && (!video || video.readyState < 2)) {
        if (cameraState !== CAMERA_STATES.CAMERA_CONNECTING) {
          setCameraState(CAMERA_STATES.CAMERA_CONNECTING);
        }
        if (video && !playTriggeredRef.current) void triggerVideoPlay(video);
      } else if (cameraState === CAMERA_STATES.CAMERA_CONNECTED) {
        setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
      }
    };

    const interval = setInterval(handleSync, 500);
    return () => clearInterval(interval);
  }, [cameraState, triggerVideoPlay]);

  // 2. Permission-change listener.
  useEffect(() => {
    let permissionStatus = null;
    let handlePermissionChange = null;

    const initPermissions = async () => {
      if (!navigator.permissions?.query) return;
      try {
        const status = await navigator.permissions.query({ name: 'camera' });
        permissionStatus = status;
        handlePermissionChange = () => {
          if (status.state === 'denied') {
            setCameraState(CAMERA_STATES.CAMERA_PERMISSION_DENIED);
            stopCamera();
          } else if (status.state === 'prompt') {
            setCameraState(CAMERA_STATES.CAMERA_DISCONNECTED);
            stopCamera();
          }
        };
        status.addEventListener('change', handlePermissionChange);
      } catch {
        // Some browsers do not expose camera permission queries.
      }
    };

    void initPermissions();
    return () => {
      if (permissionStatus && handlePermissionChange) {
        permissionStatus.removeEventListener('change', handlePermissionChange);
      }
    };
  }, [stopCamera]);

  // 3. Resume the preview when the tab becomes visible again.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && mediaStream) {
        const video = videoElementRef.current;
        if (video) {
          playTriggeredRef.current = false;
          void triggerVideoPlay(video);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [mediaStream, triggerVideoPlay]);

  // 4. Handle webcam device changes.
  useEffect(() => {
    const handleDeviceChange = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasVideo = devices.some((device) => device.kind === 'videoinput');
        if (!hasVideo) {
          stopCamera();
          setCameraState(CAMERA_STATES.CAMERA_UNAVAILABLE);
        } else if (
          cameraState === CAMERA_STATES.CAMERA_DISCONNECTED ||
          cameraState === CAMERA_STATES.CAMERA_UNAVAILABLE
        ) {
          await startCamera();
        }
      } catch {
        // Device enumeration can fail while browser permissions are changing.
      }
    };

    navigator.mediaDevices?.addEventListener('devicechange', handleDeviceChange);
    return () => navigator.mediaDevices?.removeEventListener('devicechange', handleDeviceChange);
  }, [mediaStream, cameraState, startCamera, stopCamera]);

  return {
    mediaStream,
    cameraState,
    startCamera,
    stopCamera,
    registerVideo,
  };
}
