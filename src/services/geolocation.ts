import { AttendanceEventType, GpsCaptureResult, LocationVerificationStatus } from '../types';

export class GeolocationCaptureError extends Error {
  readonly code: 'UNSUPPORTED' | 'INSECURE_CONTEXT' | 'PERMISSION_DENIED' | 'POSITION_UNAVAILABLE' | 'TIMEOUT' | 'INVALID_COORDINATES';

  constructor(
    code: GeolocationCaptureError['code'],
    message: string
  ) {
    super(message);
    this.name = 'GeolocationCaptureError';
    this.code = code;
  }
}

export function classifyLocationVerification(accuracyMeters: number): LocationVerificationStatus {
  if (!Number.isFinite(accuracyMeters) || accuracyMeters <= 0) {
    return 'Unverified';
  }
  if (accuracyMeters <= 35) {
    return 'High Accuracy GPS';
  }
  if (accuracyMeters <= 250) {
    return 'Verified GPS';
  }
  return 'Low Accuracy GPS';
}

export async function captureGpsLocation(eventType: AttendanceEventType): Promise<GpsCaptureResult> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    throw new GeolocationCaptureError(
      'UNSUPPORTED',
      'GPS hardware / browser geolocation is not supported on this device. Please use an Android/mobile browser with GPS enabled.'
    );
  }

  if (typeof window.isSecureContext === 'boolean' && !window.isSecureContext) {
    throw new GeolocationCaptureError(
      'INSECURE_CONTEXT',
      'GPS location capture requires a secure HTTPS connection.'
    );
  }

  return new Promise<GpsCaptureResult>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        if (
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude) ||
          latitude < -90 ||
          latitude > 90 ||
          longitude < -180 ||
          longitude > 180 ||
          !Number.isFinite(accuracy) ||
          accuracy <= 0
        ) {
          reject(
            new GeolocationCaptureError(
              'INVALID_COORDINATES',
              'Device returned invalid GPS coordinates or accuracy reading. Attendance was not recorded.'
            )
          );
          return;
        }

        const timestampMs = Number.isFinite(position.timestamp) ? position.timestamp : Date.now();

        resolve({
          latitude: Number(latitude.toFixed(7)),
          longitude: Number(longitude.toFixed(7)),
          accuracy: Math.round(accuracy * 10) / 10,
          locationTimestamp: new Date(timestampMs).toISOString(),
          eventType
        });
      },
      (err) => {
        switch (err.code) {
          case err.PERMISSION_DENIED:
            reject(
              new GeolocationCaptureError(
                'PERMISSION_DENIED',
                'Location permission was denied. Enable GPS location access in your browser/Android settings to punch attendance. No attendance record was created.'
              )
            );
            break;
          case err.POSITION_UNAVAILABLE:
            reject(
              new GeolocationCaptureError(
                'POSITION_UNAVAILABLE',
                'GPS signal is currently unavailable. Please move to an open area or turn on device Location/GPS and try again.'
              )
            );
            break;
          case err.TIMEOUT:
            reject(
              new GeolocationCaptureError(
                'TIMEOUT',
                'Timed out waiting for a high-accuracy GPS fix. Please retry with Location/GPS enabled.'
              )
            );
            break;
          default:
            reject(
              new GeolocationCaptureError(
                'POSITION_UNAVAILABLE',
                err.message || 'Unable to acquire verified GPS coordinates. Attendance was not recorded.'
              )
            );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  });
}

export function formatCoordinates(lat?: number, lng?: number): string {
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return '—';
  }
  return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
}

export function buildGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
}

export function buildGoogleMapsPinUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}
