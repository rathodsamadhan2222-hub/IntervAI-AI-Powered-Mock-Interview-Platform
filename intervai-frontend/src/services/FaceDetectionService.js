/**
 * FaceDetectionService.js — TensorFlow and MediaPipe face landmark detection helpers.
 * Manages face states classification, FSM mapping, and green bounding box overlays.
 */

import { analyzeFacePose } from './CameraIntegrityService';

export const FACE_STATES = {
  FACE_DETECTED: 'FACE_DETECTED',
  SEARCHING: 'SEARCHING',
  NO_FACE: 'NO_FACE',
  MULTIPLE_FACES: 'MULTIPLE_FACES',
  LOOKING_AWAY: 'LOOKING_AWAY',
  HEAD_TURNED: 'HEAD_TURNED',
  PAUSED: 'PAUSED',
};

export const FaceDetectionService = {
  drawFaceBox(ctx, box, canvasWidth, canvasHeight, confidence) {
    if (!ctx || !box) return;
    
    const scaleX = canvasWidth / 320;
    const scaleY = canvasHeight / 240;
    
    // Scale and mirror the x coordinate
    const rectX = canvasWidth - (box.xMax * scaleX);
    const rectW = (box.xMax - box.xMin) * scaleX;
    const rectY = box.yMin * scaleY;
    const rectH = (box.yMax - box.yMin) * scaleY;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    
    // Draw the green bounding box
    ctx.strokeStyle = '#10B981'; // Emerald Green
    ctx.lineWidth = 3;
    ctx.strokeRect(rectX, rectY, rectW, rectH);

  },

  /**
   * Evaluates face pose parameters and classifies FSM state
   */
  classifyFaceState(faces) {
    if (!faces || faces.length === 0) {
      return { state: FACE_STATES.SEARCHING, description: 'Searching for face...' };
    }
    
    if (faces.length > 1) {
      return { state: FACE_STATES.MULTIPLE_FACES, description: 'Multiple faces detected in video stream.' };
    }

    const face = faces[0];
    const box = face.box;

    // Out of frame check
    const isOutOfFrame = 
      box.xMin < 10 || 
      box.yMin < 10 || 
      box.xMax > 310 || 
      box.yMax > 230;

    if (isOutOfFrame) {
      return { state: FACE_STATES.NO_FACE, description: 'Face out of frame boundaries.' };
    }

    // Pose check using keypoints
    const pose = analyzeFacePose(face.keypoints);
    
    if (pose.lookingAway) {
      return { state: FACE_STATES.LOOKING_AWAY, description: 'Candidate looking away from screen.' };
    }

    if (pose.headTurned) {
      return { state: FACE_STATES.HEAD_TURNED, description: 'Head turned for an extended period.' };
    }

    if (pose.eyesClosed) {
      return { state: FACE_STATES.LOOKING_AWAY, description: 'Eyes closed for extended duration.' };
    }

    return { state: FACE_STATES.FACE_DETECTED, description: 'Face detected.' };
  }
};
