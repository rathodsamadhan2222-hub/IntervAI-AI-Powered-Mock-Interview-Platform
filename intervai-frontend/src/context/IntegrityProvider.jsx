import { createContext, useContext, useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { useCamera } from '../hooks/useCamera';

const IntegrityContext = createContext(null);

const PENALTIES = {
  // Minor
  COPY: { penalty: 2, severity: 'Minor', description: 'User copied text from playground.' },
  PASTE: { penalty: 2, severity: 'Minor', description: 'User pasted text into playground.' },
  RIGHT_CLICK: { penalty: 2, severity: 'Minor', description: 'Right-click context menu triggered.' },
  TEXT_SELECT: { penalty: 2, severity: 'Minor', description: 'User selected text on screen.' },
  // Medium
  TAB_SWITCH: { penalty: 5, severity: 'Medium', description: 'User switched browser tabs.' },
  WINDOW_BLUR: { penalty: 5, severity: 'Medium', description: 'Browser window lost focus.' },
  FULLSCREEN_EXIT: { penalty: 5, severity: 'Medium', description: 'User exited fullscreen workspace.' },
  REFRESH: { penalty: 5, severity: 'Medium', description: 'User attempted page refresh.' },
  LOOKING_AWAY: { penalty: 5, severity: 'Medium', description: 'Candidate looked away from screen.' },
  MIC_DISCONNECTED: { penalty: 5, severity: 'Medium', description: 'Microphone feed disconnected or muted.' },
  // High
  NO_FACE: { penalty: 10, severity: 'High', description: 'No face detected in video stream.' },
  MULTIPLE_FACES: { penalty: 15, severity: 'High', description: 'Multiple faces detected in video stream.' },
  PHONE_DETECTED: { penalty: 10, severity: 'High', description: 'Mobile phone detected in frame.' },
  SECOND_PERSON_DETECTED: { penalty: 15, severity: 'High', description: 'Additional person detected in frame.' },
  HEAD_TURNED: { penalty: 10, severity: 'High', description: 'Head turned for an extended period.' },
  DEV_TOOLS: { penalty: 10, severity: 'High', description: 'Developer Tools usage signature detected.' },
  MULTIPLE_TABS: { penalty: 10, severity: 'High', description: 'Multiple platform tabs detected.' },
  CAMERA_LOST: { penalty: 10, severity: 'High', description: 'Webcam feed disconnected or muted.' },
  MIC_LOST: { penalty: 10, severity: 'High', description: 'Microphone feed disconnected or muted.' },
  BLACK_FRAME: { penalty: 10, severity: 'High', description: 'Poor lighting or camera covered.' },
};

export function IntegrityProvider({ children }) {
  const [sessionId, setSessionId] = useState(null);
  const [integrityScore, setIntegrityScore] = useState(100);
  const [warnings, setWarnings] = useState([]);
  const [activeEvents, setActiveEvents] = useState([]);
  
  // Warning policy states (max 2 warning modals)
  const [warningsCount, setWarningsCount] = useState(0);
  const [warningModal, setWarningModal] = useState(null); // 'warning1' | 'warning2' | null

  // Delegate camera states tracking to independent useCamera hook
  const { mediaStream, cameraState, startCamera, stopCamera, registerVideo } = useCamera();

  const sessionRef = useRef(null);
  const lastLoggedRef = useRef({}); // throttles events
  const warningsCountRef = useRef(0);
  const modalActiveRef = useRef(false); // true while warning modal is visible — blocks new events

  // Sync session reference for use inside callbacks
  useEffect(() => {
    sessionRef.current = sessionId;
  }, [sessionId]);

  // Keep modalActiveRef in sync with warningModal state
  useEffect(() => {
    modalActiveRef.current = warningModal !== null;
  }, [warningModal]);

  // Push event to backend and subtract penalty points locally
  const reportIntegrityEvent = async (type, customDesc = null, confidence = 1.0) => {
    const sessId = sessionRef.current;
    if (!sessId) return;

    // Do not process any new events while warning modal is displayed
    if (modalActiveRef.current) return;

    // Throttle events of the same type within 4 seconds
    const now = Date.now();
    if (lastLoggedRef.current[type] && now - lastLoggedRef.current[type] < 4000) {
      return;
    }
    lastLoggedRef.current[type] = now;

    const rule = PENALTIES[type];
    if (!rule) return;

    // Warning policy popup control
    let warningIssued = false;
    let newWarningCount = warningsCountRef.current;

    if (warningsCountRef.current < 2) {
      warningIssued = true;
      newWarningCount = warningsCountRef.current + 1;
      warningsCountRef.current = newWarningCount;
      setWarningsCount(newWarningCount);
      setWarningModal(newWarningCount === 1 ? 'warning1' : 'warning2');
    }

    const eventPayload = {
      event_type: type,
      severity: rule.severity,
      penalty: rule.penalty,
      confidence: confidence,
      warning_issued: warningIssued,
      description: customDesc || rule.description,
      metadata_json: JSON.stringify({
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        userAgent: navigator.userAgent,
      }),
    };

    setIntegrityScore((prev) => Math.max(0, prev - rule.penalty));

    const newWarning = `${rule.description} (Penalty: -${rule.penalty})`;
    setWarnings((prev) => [newWarning, ...prev.slice(0, 4)]);

    try {
      await api.post(
        `/interviews/${sessId}/integrity/event`,
        eventPayload
      );
    } catch (err) {
      console.error('[IntegrityProvider] Failed to log event:', err);
    }
  };

  // Start monitoring hooks
  const startMonitoring = (targetSessionId) => {
    setSessionId(targetSessionId);
    setIntegrityScore(100);
    setWarnings([]);
    setActiveEvents([]);
    setWarningsCount(0);
    setWarningModal(null);
    warningsCountRef.current = 0;
    lastLoggedRef.current = {};

    // ── Setup Browser Event Listeners ────────────────────────────────────────
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        reportIntegrityEvent('TAB_SWITCH');
      }
    };

    const handleBlur = () => reportIntegrityEvent('WINDOW_BLUR');
    const handleContextMenu = (e) => {
      e.preventDefault();
      reportIntegrityEvent('RIGHT_CLICK');
    };

    const handleCopy = () => reportIntegrityEvent('COPY');
    const handlePaste = () => reportIntegrityEvent('PASTE');
    const handleSelection = () => {
      const selection = window.getSelection()?.toString().trim() || '';
      // Require the selection to be a phrase/sentence (length > 30 and containing spaces)
      // to avoid false positives from double-clicking a single word or single-clicking
      if (selection.length > 30 && selection.includes(' ')) {
        reportIntegrityEvent('TEXT_SELECT');
      }
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        reportIntegrityEvent('FULLSCREEN_EXIT');
      }
    };

    const handleKeyDown = (e) => {
      const isF12 = e.key === 'F12';
      const isDevToolsCombo =
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
        (e.metaKey && e.altKey && e.key === 'I');

      if (isF12 || isDevToolsCombo) {
        reportIntegrityEvent('DEV_TOOLS');
      }
    };

    const handleBeforeUnload = () => {
      reportIntegrityEvent('REFRESH');
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('mouseup', handleSelection);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('beforeunload', handleBeforeUnload);

    sessionRef.current_handlers = {
      visibility: handleVisibility,
      blur: handleBlur,
      contextmenu: handleContextMenu,
      copy: handleCopy,
      paste: handlePaste,
      selection: handleSelection,
      fullscreen: handleFullscreenChange,
      keydown: handleKeyDown,
      beforeunload: handleBeforeUnload,
    };

    // Request camera feed initialization from independent service hook
    startCamera();
  };

  // Stop monitoring and clean up all listeners
  const stopMonitoring = () => {
    setSessionId(null);

    const handlers = sessionRef.current_handlers;
    if (handlers) {
      document.removeEventListener('visibilitychange', handlers.visibility);
      window.removeEventListener('blur', handlers.blur);
      document.removeEventListener('contextmenu', handlers.contextmenu);
      document.removeEventListener('copy', handlers.copy);
      document.removeEventListener('paste', handlers.paste);
      document.removeEventListener('mouseup', handlers.selection);
      document.removeEventListener('fullscreenchange', handlers.fullscreen);
      window.removeEventListener('keydown', handlers.keydown);
      window.removeEventListener('beforeunload', handlers.beforeunload);
    }

    // Stop and release camera tracks
    stopCamera();
  };

  const clearActiveWarning = () => {
    setWarningModal(null);
  };

  return (
    <IntegrityContext.Provider
      value={{
        startMonitoring,
        stopMonitoring,
        integrityScore,
        warnings,
        reportIntegrityEvent,
        warningsCount,
        warningModal,
        setWarningModal,
        clearActiveWarning,
        mediaStream,
        cameraState,
        startCamera,
        registerVideo,
      }}
    >
      {children}
    </IntegrityContext.Provider>
  );
}

export function useIntegrity() {
  const context = useContext(IntegrityContext);
  if (!context) {
    throw new Error('useIntegrity must be used within an IntegrityProvider');
  }
  return context;
}
