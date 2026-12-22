/**
 * CameraService.js — Media stream utility helper for standard camera stream checking.
 * Checks video tracks status (active, enabled, muted, and readyState) and manages track listeners.
 */

export const CAMERA_STATES = {
  CAMERA_CONNECTING: 'CAMERA_CONNECTING',
  CAMERA_CONNECTED: 'CAMERA_CONNECTED',
  CAMERA_DISCONNECTED: 'CAMERA_DISCONNECTED',
  CAMERA_PERMISSION_DENIED: 'CAMERA_PERMISSION_DENIED',
  CAMERA_UNAVAILABLE: 'CAMERA_UNAVAILABLE',
};

export const CameraService = {
  /**
   * Enforces 6 strict production-level validation rules for camera connectivity:
   * 1. MediaStream exists.
   * 2. MediaStream.active == true.
   * 3. VideoTrack.readyState == "live".
   * 4. VideoTrack.enabled == true.
   * 5. VideoTrack.muted == false.
   * 6. HTMLVideoElement.readyState >= HAVE_CURRENT_DATA (2).
   */
  isValidAndActive(stream, videoEl) {
    if (!stream || !stream.active) return false;
    
    const track = stream.getVideoTracks()[0];
    if (!track) return false;
    
    // Strict track constraints check
    if (track.readyState !== 'live' || !track.enabled || track.muted) {
      return false;
    }
    
    // Check if the html video player has actual frames buffered
    if (!videoEl || videoEl.readyState < 2) {
      return false;
    }
    
    return true;
  },

  /**
   * Safe track listeners installer with cleanup
   */
  bindTrackListeners(stream, { onEnded, onMute, onUnmute }) {
    if (!stream) return () => {};
    const track = stream.getVideoTracks()[0];
    if (!track) return () => {};

    const endedHandler = () => onEnded?.();
    const muteHandler = () => onMute?.();
    const unmuteHandler = () => onUnmute?.();

    track.addEventListener('ended', endedHandler);
    track.addEventListener('mute', muteHandler);
    track.addEventListener('unmute', unmuteHandler);

    return () => {
      track.removeEventListener('ended', endedHandler);
      track.removeEventListener('mute', muteHandler);
      track.removeEventListener('unmute', unmuteHandler);
    };
  }
};
