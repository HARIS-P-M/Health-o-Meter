/**
 * Utility functions for browser feature detection and compatibility
 */

/**
 * Checks if the Web Speech API is supported in the current browser
 */
export function isSpeechRecognitionSupported(): boolean {
  return !!(
    window.SpeechRecognition ||
    window.webkitSpeechRecognition ||
    window.mozSpeechRecognition ||
    window.msSpeechRecognition
  );
}

/**
 * Gets the appropriate SpeechRecognition constructor for the current browser
 */
export function getSpeechRecognitionAPI(): any {
  return (
    window.SpeechRecognition ||
    window.webkitSpeechRecognition ||
    window.mozSpeechRecognition ||
    window.msSpeechRecognition
  );
}

/**
 * Requests microphone permission and returns the permission state
 * @returns Promise resolving to permission state: 'granted', 'denied', or 'prompt'
 */
export async function requestMicrophonePermission(): Promise<'granted' | 'denied' | 'prompt'> {
  try {
    // Check if permissions API is supported
    if (navigator.permissions && navigator.permissions.query) {
      const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      
      // Return the current permission state
      return result.state as 'granted' | 'denied' | 'prompt';
    } else {
      // Fallback for browsers that don't support permissions API
      try {
        // Request microphone access directly
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        // If we got here, permission was granted
        // Stop all tracks to release the microphone
        stream.getTracks().forEach(track => track.stop());
        return 'granted';
      } catch (err) {
        console.error('Error requesting microphone access:', err);
        return 'denied';
      }
    }
  } catch (error) {
    console.error('Error checking microphone permission:', error);
    return 'prompt'; // Default to prompt if we can't determine
  }
}

/**
 * Checks if the browser supports and has permission to use the microphone
 * @deprecated Use requestMicrophonePermission instead for more detailed states
 */
export async function checkMicrophonePermission(): Promise<boolean> {
  try {
    // Request microphone access
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    // If we got here, permission was granted
    // Stop all tracks to release the microphone
    stream.getTracks().forEach(track => track.stop());
    
    return true;
  } catch (err) {
    console.error('Microphone permission check failed:', err);
    return false;
  }
}

/**
 * Gets information about the browser
 */
export function getBrowserInfo(): { name: string; version: string } {
  const userAgent = navigator.userAgent;
  let browser = 'Unknown';
  let version = 'Unknown';
  
  // Check for Edge (Chromium-based)
  if (userAgent.indexOf("Edg") !== -1) {
    browser = 'Edge';
    version = (userAgent.match(/Edg\/([0-9]+\.[0-9]+)/) || ['', 'Unknown'])[1];
  } 
  // Check for Chrome
  else if (userAgent.indexOf("Chrome") !== -1) {
    browser = 'Chrome';
    version = (userAgent.match(/Chrome\/([0-9]+\.[0-9]+)/) || ['', 'Unknown'])[1];
  } 
  // Check for Firefox
  else if (userAgent.indexOf("Firefox") !== -1) {
    browser = 'Firefox';
    version = (userAgent.match(/Firefox\/([0-9]+\.[0-9]+)/) || ['', 'Unknown'])[1];
  } 
  // Check for Safari
  else if (userAgent.indexOf("Safari") !== -1) {
    browser = 'Safari';
    version = (userAgent.match(/Version\/([0-9]+\.[0-9]+)/) || ['', 'Unknown'])[1];
  }
  
  return { name: browser, version };
}

/**
 * Checks if the device is likely a mobile device based on user agent
 */
export function isMobileDevice(): boolean {
  const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
  
  return /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile|mobile safari|samsung browser/i.test(userAgent.toLowerCase());
}

/**
 * Gets a recommended browser for speech recognition
 */
export function getRecommendedBrowser(): string {
  const platform = navigator.platform.toLowerCase();
  
  if (platform.includes('win')) {
    return 'Chrome or Edge';
  } else if (platform.includes('mac')) {
    return 'Chrome or Safari';
  } else if (platform.includes('linux') || platform.includes('android')) {
    return 'Chrome';
  } else {
    return 'Chrome';
  }
}