import { useState, useEffect, useRef, useCallback } from 'react';

export default function useOverallTimer({
  sessionId,
  startedAt, // ISO string or Datetime from backend
  totalDurationSec = 3600,
  onTimeUp,
  onWarning,
}) {
  const [timeLeft, setTimeLeft] = useState(totalDurationSec);
  const [elapsed, setElapsed] = useState(0);
  const [showScreenGlow, setShowScreenGlow] = useState(false);

  const warnedMinsRef = useRef(new Set());
  const timerRef = useRef(null);
  const timeoutTriggered = useRef(false);

  // Sync / Calculate remaining time dynamically
  const updateTimer = useCallback(() => {
    if (!startedAt) {
      console.log("[useOverallTimer] No startedAt timestamp provided yet. Skipping tick.");
      return;
    }

    // Retrieve or set interview start time in sessionStorage to ensure HMR or refresh parity
    const storageKey = `interv_start_${sessionId}`;
    let startTimeMs = sessionStorage.getItem(storageKey);
    if (!startTimeMs) {
      let cleanStartedAt = startedAt;
      if (typeof startedAt === 'string' && !startedAt.endsWith('Z') && !startedAt.includes('+')) {
        // Convert to standard UTC format if ISO doesn't specify timezone
        cleanStartedAt = startedAt.includes('T') ? startedAt + 'Z' : startedAt.replace(' ', 'T') + 'Z';
      }
      startTimeMs = new Date(cleanStartedAt).getTime();
      sessionStorage.setItem(storageKey, String(startTimeMs));
      console.log(`[useOverallTimer] Initialized start time from startedAt: ${startedAt} -> Parsed UTC ms: ${startTimeMs}`);
    } else {
      startTimeMs = Number(startTimeMs);
    }

    const now = Date.now();
    const computedElapsed = Math.max(0, Math.floor((now - startTimeMs) / 1000));
    const computedRemaining = Math.max(0, totalDurationSec - computedElapsed);

    console.log(`[useOverallTimer] Tick - elapsed: ${computedElapsed}s, remaining: ${computedRemaining}s, totalDurationSec: ${totalDurationSec}s`);

    setElapsed(computedElapsed);
    setTimeLeft(computedRemaining);

    // Dynamic screen border glow for final 30 seconds
    if (computedRemaining <= 30 && computedRemaining > 0) {
      setShowScreenGlow(true);
    } else {
      setShowScreenGlow(false);
    }

    // Trigger Warning callbacks exactly at:
    // 10 minutes (600s), 5 minutes (300s), 1 minute (60s)
    if (onWarning) {
      [600, 300, 60].forEach((threshold) => {
        if (computedRemaining <= threshold && computedRemaining > threshold - 5 && !warnedMinsRef.current.has(threshold)) {
          warnedMinsRef.current.add(threshold);
          console.log(`[useOverallTimer] Warning threshold reached: ${threshold}s`);
          onWarning(threshold / 60); // warning in minutes
        }
      });
    }

    // On Timeout
    if (computedRemaining <= 0) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (!timeoutTriggered.current) {
        timeoutTriggered.current = true;
        console.warn("[useOverallTimer] Timeout reached. Triggering onTimeUp callback.");
        if (onTimeUp) {
          onTimeUp();
        }
      }
    }
  }, [sessionId, startedAt, totalDurationSec, onTimeUp, onWarning]);

  useEffect(() => {
    if (startedAt) {
      console.log(`[useOverallTimer] startedAt changed to ${startedAt}. Starting timer interval...`);
      const initialTick = setTimeout(updateTimer, 0);
      timerRef.current = setInterval(updateTimer, 500);
      return () => {
        clearTimeout(initialTick);
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };
    } else {
      console.log("[useOverallTimer] startedAt is falsy. Interval not started.");
    }

    return () => {
      if (timerRef.current) {
        console.log("[useOverallTimer] Cleaning up timer interval.");
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [startedAt, updateTimer]);

  const progress = timeLeft / totalDurationSec;
  let tier = 'green';
  if (progress < 0.2) {
    tier = 'red';
  } else if (progress <= 0.5) {
    tier = 'orange';
  }

  const formatTime = () => {
    const mins = Math.floor(timeLeft / 60);
    const secs = timeLeft % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return {
    timeLeft,
    elapsed,
    progress,
    tier,
    showScreenGlow,
    formattedTime: formatTime(),
  };
}
