export function locationError(message: string, code = 2): GeolocationPositionError {
  return { code, message, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 };
}

export function requestLocation(
  success: PositionCallback,
  failure: PositionErrorCallback,
  options: PositionOptions,
) {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    failure(locationError('Geolocation is not supported by this browser'));
    return;
  }
  try {
    navigator.geolocation.getCurrentPosition(success, failure, options);
  } catch (error) {
    failure(locationError(error instanceof Error ? error.message : 'Unable to access location'));
  }
}
