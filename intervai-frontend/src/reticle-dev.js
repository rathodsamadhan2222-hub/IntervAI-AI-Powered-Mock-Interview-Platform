import { registerCapabilities, reticle, install } from '@reticlehq/core';

if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_RETICLE === 'true') {
  // 1. Register test capabilities for testing/perception
  if (!window.__reticle_registered__) {
    window.__reticle_registered__ = true;
    try {
      registerCapabilities({
        testids: [
          'email-input',
          'password-input',
          'login-button',
          'register-button',
          'name-input',
          'confirm-password-input',
          'setup-next-button',
          'start-recording-button',
          'stop-recording-button',
          'submit-answer-button',
          'next-question-button',
          'logout-button',
        ],
        signals: [
          'auth:login',
          'auth:logout',
          'interview:start',
          'interview:answer-submitted',
          'interview:completed',
        ],
        stores: [],
      });
    } catch (err) {
      // Gracefully handle any capability registration errors so they never block rendering/app execution
      console.error('Failed to register Reticle capabilities:', err);
    }
  }

  // 2. Persistent Connection Manager with Exponential Backoff
  let warningShown = false;
  let connected = false;

  let retryCount = 0;
  const MAX_RETRIES = 3;

  const tryConnect = (backoffMs = 1000) => {
    if (connected) return;
    if (retryCount >= MAX_RETRIES) {
      if (!warningShown) {
        console.warn(`Reticle server unavailable after ${MAX_RETRIES} attempts. Disabling Reticle for this session.`);
        warningShown = true;
      }
      return;
    }

    retryCount++;
    const ws = new WebSocket('ws://localhost:4400/reticle');

    ws.onopen = () => {
      ws.close();
      if (!connected) {
        connected = true;
        try {
          install();
          reticle.connect({ url: 'ws://localhost:4400/reticle' });
        } catch (err) {
          console.error('Gracefully caught Reticle SDK setup error:', err);
        }
      }
    };

    ws.onerror = () => {
      const nextBackoff = Math.min(backoffMs * 2, 10000);
      setTimeout(() => tryConnect(nextBackoff), backoffMs);
    };
  };

  // Run connection manager out-of-band so it cannot block login, routing, or requests
  tryConnect();
}
