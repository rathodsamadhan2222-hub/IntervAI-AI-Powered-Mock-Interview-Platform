/**
 * CameraIntegrityService.js — Script loader and mathematical utilities for AI client-side inference.
 * Dynamically injects TensorFlow.js, MediaPipe Face Mesh, and COCO-SSD scripts from CDN.
 */

// Helper to inject a script tag and resolve on load
function loadScript(src) {
  return new Promise((resolve, reject) => {
    // Prevent duplicate injections
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve();
        return;
      }
      existing.addEventListener('load', resolve);
      existing.addEventListener('error', (e) => reject(new Error(`Failed to load script: ${src}. Detail: ${e.message || 'CORS or Network issue'}`)));
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true';
      resolve();
    });
    script.addEventListener('error', (e) => reject(new Error(`Failed to load script: ${src}. Detail: ${e.message || 'CORS or Network issue'}`)));
    document.head.appendChild(script);
  });
}

/**
 * Loads a script with automatic 3-time retries and fallback CDNs on blockages
 */
async function loadScriptWithRetry(primarySrc, fallbacks = [], retries = 3) {
  const sources = [primarySrc, ...fallbacks];
  
  for (const src of sources) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`[AI] Loading script: ${src} (Attempt ${attempt}/${retries})`);
        await loadScript(src);
        return; // Success!
      } catch (err) {
        console.warn(`[AI] Script load failed: ${src} (Attempt ${attempt}/${retries}). Error:`, err);
        if (attempt === retries) {
          if (src === sources[sources.length - 1]) {
            throw err; // Last source, bubble up
          }
          console.log(`[AI] Attempt limit reached for ${src}. Switching to fallback CDN...`);
        } else {
          // Wait 800ms before retry
          await new Promise((r) => setTimeout(r, 800));
        }
      }
    }
  }
}

export async function loadAIScripts() {
  console.log('[AI] Loading MediaPipe...');
  try {
    // 1. Load TensorFlow.js core
    if (!window.tf) {
      await loadScriptWithRetry(
        'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js',
        ['https://unpkg.com/@tensorflow/tfjs@4.20.0/dist/tf.min.js']
      );
    }

    // 2. Load MediaPipe Face Mesh
    if (!window.faceMesh) {
      await loadScriptWithRetry(
        'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4.1633559619/face_mesh.js',
        ['https://unpkg.com/@mediapipe/face_mesh@0.4.1633559619/face_mesh.js']
      );
    }

    // 3. Load TensorFlow Face Landmarks Detection
    if (!window.faceLandmarksDetection) {
      await loadScriptWithRetry(
        'https://cdn.jsdelivr.net/npm/@tensorflow-models/face-landmarks-detection@1.0.5/dist/face-landmarks-detection.min.js',
        ['https://unpkg.com/@tensorflow-models/face-landmarks-detection@1.0.5/dist/face-landmarks-detection.min.js']
      );
    }

    // 4. Load COCO-SSD Object Detection
    if (!window.cocoSsd) {
      await loadScriptWithRetry(
        'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js',
        ['https://unpkg.com/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js']
      );
    }

    console.log('[AI] Scripts Loaded');
    return {
      tf: window.tf,
      faceLandmarksDetection: window.faceLandmarksDetection,
      cocoSsd: window.cocoSsd,
    };
  } catch (err) {
    console.error('[CameraIntegrityService] AI Monitoring scripts initialization failed completely. Error stack:', err);
    throw err;
  }
}

/**
 * Estimations using landmarks:
 * - Looking Away / Head Turned: Nose relative position between ears & eyes.
 * - Eyes Closed: Vertical distance ratio of eyelid landmarks.
 */
export function analyzeFacePose(landmarks) {
  if (!landmarks || landmarks.length < 6) {
    return { lookingAway: false, headTurned: false, eyesClosed: false };
  }
  
  let leftEye = landmarks[1];
  let rightEye = landmarks[0];
  let nose = landmarks[2];

  if (landmarks.length > 30) {
    nose = landmarks[1];
    leftEye = landmarks[33]; // left eye outer corner
    rightEye = landmarks[263]; // right eye outer corner
  }

  if (!leftEye || !rightEye || !nose) {
    return { lookingAway: false, headTurned: false, eyesClosed: false };
  }

  const dLeft = Math.abs(nose.x - leftEye.x);
  const dRight = Math.abs(nose.x - rightEye.x);
  const turnRatio = dLeft / (dRight || 1);

  const headTurned = turnRatio < 0.45 || turnRatio > 2.2;

  const verticalRatio = Math.abs(nose.y - (leftEye.y + rightEye.y) / 2) / (Math.abs(leftEye.x - rightEye.x) || 1);
  const lookingAway = headTurned || verticalRatio < 0.2 || verticalRatio > 1.2;

  let eyesClosed = false;
  if (landmarks.length > 390) {
    const leftTop = landmarks[159];
    const leftBottom = landmarks[145];
    const rightTop = landmarks[386];
    const rightBottom = landmarks[374];

    if (leftTop && leftBottom && rightTop && rightBottom) {
      const leftDist = Math.abs(leftTop.y - leftBottom.y);
      const rightDist = Math.abs(rightTop.y - rightBottom.y);
      const eyeWidth = Math.abs(landmarks[33].x - landmarks[133].x) || 1;

      if (leftDist / eyeWidth < 0.08 && rightDist / eyeWidth < 0.08) {
        eyesClosed = true;
      }
    }
  }

  return { lookingAway, headTurned, eyesClosed };
}
