export function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLon * sinLon;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDuration(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(rem)}` : `${pad(mins)}:${pad(rem)}`;
}

export class GpsTracker {
  constructor({ onUpdate, onError }) {
    this.onUpdate = onUpdate;
    this.onError = onError;
    this.watchId = null;
    this.lastPoint = null;
    this.isRunning = false;
  }

  start() {
    if (!('geolocation' in navigator)) {
      this.onError('GPS geolocation is not supported by this browser.');
      return false;
    }
    if (this.isRunning) return true;
    this.isRunning = true;
    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        const point = { lat: latitude, lon: longitude, accuracy };
        let deltaKm = 0;

        if (this.lastPoint && accuracy <= 50) {
          const dist = haversineKm(this.lastPoint, point);
          // Filter tiny GPS drift (< 8m) and huge teleport spikes (> 0.5km between ticks)
          if (dist >= 0.008 && dist <= 0.5) {
            deltaKm = dist;
            this.lastPoint = point;
          }
        } else if (accuracy <= 65) {
          this.lastPoint = point;
        }

        this.onUpdate({ point, deltaKm, accuracy });
      },
      (err) => {
        this.stop();
        this.onError(err.message || 'Unable to access GPS signal.');
      },
      {
        enableHighAccuracy: true,
        maximumAge: 4000,
        timeout: 15000
      }
    );
    return true;
  }

  stop() {
    if (this.watchId !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(this.watchId);
    }
    this.watchId = null;
    this.isRunning = false;
  }

  static getSingleFix() {
    return new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        reject(new Error('GPS not supported'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: Number(pos.coords.latitude.toFixed(5)),
            lon: Number(pos.coords.longitude.toFixed(5)),
            accuracy: Math.round(pos.coords.accuracy)
          }),
        (err) => reject(err),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  }
}
