import { useState, useEffect, useRef, useCallback } from 'react';

export default function useInterviewTimer({
  totalSeconds = 120,
  isRunning = false,
  onTimeUp,
  onWarning,
}) {
  const [timeLeft, setTimeLeft] = useState(totalSeconds);
  const [elapsed, setElapsed] = useState(0);

  // Refs for tracking mutable values across frames without triggering render loop
  const totalSecondsRef = useRef(totalSeconds);
  const elapsedRef = useRef(0);
  const isRunningRef = useRef(isRunning);
  const intervalRef = useRef(null);
  const lastTickRef = useRef(0);
  const warnedSecondsRef = useRef(new Set());

  // Keep configuration refs synchronized
  useEffect(() => {
    totalSecondsRef.current = totalSeconds;
  }, [totalSeconds]);

  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  const tick = useCallback(() => {
    if (!isRunningRef.current) return;

    const now = Date.now();
    const delta = Math.round((now - lastTickRef.current) / 1000);

    if (delta >= 1) {
      elapsedRef.current += delta;
      lastTickRef.current = now;

      const currentElapsed = elapsedRef.current;
      const originalTotal = totalSecondsRef.current;
      const remaining = Math.max(0, originalTotal - currentElapsed);

      setElapsed(currentElapsed);
      setTimeLeft(remaining);

      // Warn at 60s, 30s, 10s remaining
      if (onWarning) {
        [60, 30, 10].forEach((warnSec) => {
          if (remaining === warnSec && !warnedSecondsRef.current.has(warnSec)) {
            warnedSecondsRef.current.add(warnSec);
            onWarning(warnSec);
          }
        });
      }

      // Check timeout trigger
      if (remaining <= 0) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        if (onTimeUp) {
          onTimeUp();
        }
      }
    }
  }, [onTimeUp, onWarning]);

  // Handle play/pause lifecycle
  useEffect(() => {
    if (isRunning) {
      lastTickRef.current = Date.now();
      intervalRef.current = setInterval(tick, 200); // Check frequently to handle background sleep drift
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isRunning, tick]);

  // Reset handler
  const reset = useCallback((newTotal = 120) => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    totalSecondsRef.current = newTotal;
    elapsedRef.current = 0;
    warnedSecondsRef.current.clear();
    setElapsed(0);
    setTimeLeft(newTotal);

    if (isRunningRef.current) {
      lastTickRef.current = Date.now();
      intervalRef.current = setInterval(tick, 200);
    }
  }, [tick]);

  // Visual warning logic
  const progress = timeLeft / totalSeconds;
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
    formattedTime: formatTime(),
    reset,
  };
}
