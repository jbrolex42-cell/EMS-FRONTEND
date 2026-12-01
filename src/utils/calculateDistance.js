const EARTH_RADIUS_KM = 6371.0088;
const METERS_PER_KM = 1000;
const KM_PER_MILE = 1.609344;

const DEFAULT_SPEEDS = {
  walking: 5,
  cycling: 15,
  driving: 40,
  ambulance: 50
};

export const toRad = (degrees) => {
  return (degrees * Math.PI) / 180;
};

export const toDegrees = (radians) => {
  return (radians * 180) / Math.PI;
};

export const isValidCoordinates = (latitude, longitude) => {
  const lat = Number(latitude);
  const lon = Number(longitude);

  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
};

export const normalizeCoordinates = (latitude, longitude) => {
  if (!isValidCoordinates(latitude, longitude)) {
    throw new Error('Invalid GPS coordinates.');
  }

  return {
    latitude: Number(latitude),
    longitude: Number(longitude)
  };
};

export const getCoordinates = (location) => {
  if (!location || typeof location !== 'object') {
    return null;
  }

  // Support GeoJSON Point coordinates: [longitude, latitude].
  const geoJSON = location.type === 'Point' &&
    Array.isArray(location.coordinates);

  const latitude = geoJSON
    ? location.coordinates[1]
    : location.latitude ?? location.lat;

  const longitude = geoJSON
    ? location.coordinates[0]
    : location.longitude ?? location.lng ?? location.lon;

  if (!isValidCoordinates(latitude, longitude)) {
    return null;
  }

  return {
    latitude: Number(latitude),
    longitude: Number(longitude)
  };
};

export const calculateDistance = (
  lat1,
  lon1,
  lat2,
  lon2
) => {
  if (
    !isValidCoordinates(lat1, lon1) ||
    !isValidCoordinates(lat2, lon2)
  ) {
    throw new Error('Invalid coordinates supplied for distance calculation.');
  }

  const latitude1 = toRad(Number(lat1));
  const latitude2 = toRad(Number(lat2));

  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLon = toRad(Number(lon2) - Number(lon1));

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(latitude1) *
      Math.cos(latitude2) *
      Math.sin(dLon / 2) ** 2;

  // Clamp against floating-point rounding errors.
  const safeA = Math.min(1, Math.max(0, a));

  const c =
    2 * Math.atan2(
      Math.sqrt(safeA),
      Math.sqrt(1 - safeA)
    );

  return EARTH_RADIUS_KM * c;
};

export const calculateDistanceMeters = (
  lat1,
  lon1,
  lat2,
  lon2
) => {
  return calculateDistance(lat1, lon1, lat2, lon2) *
    METERS_PER_KM;
};

export const calculateDistanceMiles = (
  lat1,
  lon1,
  lat2,
  lon2
) => {
  return calculateDistance(lat1, lon1, lat2, lon2) /
    KM_PER_MILE;
};

export const calculateLocationDistance = (location1, location2) => {
  const point1 = getCoordinates(location1);
  const point2 = getCoordinates(location2);

  if (!point1 || !point2) {
    throw new Error('One or both locations have invalid coordinates.');
  }

  return calculateDistance(
    point1.latitude,
    point1.longitude,
    point2.latitude,
    point2.longitude
  );
};

export const formatDistance = (km) => {
  if (!Number.isFinite(km) || km < 0) {
    return 'Unknown distance';
  }

  if (km < 1) {
    return `${Math.round(km * METERS_PER_KM)}m`;
  }

  return `${km.toFixed(1)}km`;
};

export const formatMeters = (meters) => {
  if (!Number.isFinite(meters) || meters < 0) {
    return 'Unknown distance';
  }

  return meters < METERS_PER_KM
    ? `${Math.round(meters)}m`
    : formatDistance(meters / METERS_PER_KM);
};

export const formatMiles = (miles) => {
  if (!Number.isFinite(miles) || miles < 0) {
    return 'Unknown distance';
  }

  return `${miles.toFixed(1)} mi`;
};

export const formatDistanceAuto = (km, unit = 'km') => {
  if (!Number.isFinite(km) || km < 0) {
    return 'Unknown distance';
  }

  if (unit === 'miles' || unit === 'mi') {
    return formatMiles(km / KM_PER_MILE);
  }

  return formatDistance(km);
};

export const estimateTravelTime = (
  distanceKm,
  speedKmh = DEFAULT_SPEEDS.driving
) => {
  if (
    !Number.isFinite(distanceKm) ||
    distanceKm < 0 ||
    !Number.isFinite(speedKmh) ||
    speedKmh <= 0
  ) {
    return null;
  }

  return Math.ceil((distanceKm / speedKmh) * 60);
};

export const estimateAmbulanceETA = (
  distanceKm,
  speedKmh = DEFAULT_SPEEDS.ambulance
) => {
  return estimateTravelTime(distanceKm, speedKmh);
};

export const formatETA = (minutes) => {
  if (!Number.isFinite(minutes) || minutes < 0) {
    return 'Unknown ETA';
  }

  const totalMinutes = Math.ceil(minutes);

  if (totalMinutes < 1) {
    return 'Less than 1 min';
  }

  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;

  if (hours === 0) {
    return `${remainingMinutes} min`;
  }

  if (remainingMinutes === 0) {
    return `${hours} hr`;
  }

  return `${hours} hr ${remainingMinutes} min`;
};

export const getTravelEstimate = (
  distanceKm,
  speedKmh = DEFAULT_SPEEDS.ambulance
) => {
  const eta = estimateTravelTime(distanceKm, speedKmh);

  return {
    distance: distanceKm,
    formattedDistance: formatDistance(distanceKm),
    eta,
    formattedETA: eta === null ? 'Unknown ETA' : formatETA(eta),
    speed: speedKmh
  };
};

export const calculateBearing = (
  lat1,
  lon1,
  lat2,
  lon2
) => {
  if (
    !isValidCoordinates(lat1, lon1) ||
    !isValidCoordinates(lat2, lon2)
  ) {
    throw new Error('Invalid coordinates supplied.');
  }

  const latitude1 = toRad(Number(lat1));
  const latitude2 = toRad(Number(lat2));
  const longitudeDifference = toRad(Number(lon2) - Number(lon1));

  const y = Math.sin(longitudeDifference) * Math.cos(latitude2);

  const x =
    Math.cos(latitude1) * Math.sin(latitude2) -
    Math.sin(latitude1) *
      Math.cos(latitude2) *
      Math.cos(longitudeDifference);

  return (toDegrees(Math.atan2(y, x)) + 360) % 360;
};

export const getCompassDirection = (bearing) => {
  if (!Number.isFinite(bearing)) {
    return 'Unknown';
  }

  const directions = [
    'N', 'NE', 'E', 'SE',
    'S', 'SW', 'W', 'NW'
  ];

  const normalized = ((bearing % 360) + 360) % 360;

  return directions[
    Math.round(normalized / 45) % 8
  ];
};

export const getDirection = (lat1, lon1, lat2, lon2) => {
  const bearing = calculateBearing(lat1, lon1, lat2, lon2);

  return {
    bearing: Number(bearing.toFixed(1)),
    direction: getCompassDirection(bearing)
  };
};

export const findNearestLocation = (
  origin,
  locations = []
) => {
  const originPoint = getCoordinates(origin);

  if (!originPoint || !Array.isArray(locations)) {
    return null;
  }

  let nearest = null;
  let shortestDistance = Infinity;

  locations.forEach((location) => {
    const point = getCoordinates(location);

    if (!point) return;

    const distance = calculateDistance(
      originPoint.latitude,
      originPoint.longitude,
      point.latitude,
      point.longitude
    );

    if (distance < shortestDistance) {
      shortestDistance = distance;

      nearest = {
        ...location,
        distance,
        formattedDistance: formatDistance(distance)
      };
    }
  });

  return nearest;
};

export const sortLocationsByDistance = (
  origin,
  locations = []
) => {
  const originPoint = getCoordinates(origin);

  if (!originPoint || !Array.isArray(locations)) {
    return [];
  }

  return locations
    .map((location) => {
      const point = getCoordinates(location);

      if (!point) return null;

      const distance = calculateDistance(
        originPoint.latitude,
        originPoint.longitude,
        point.latitude,
        point.longitude
      );

      return {
        ...location,
        distance,
        formattedDistance: formatDistance(distance)
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance);
};

export const findLocationsWithinRadius = (
  origin,
  locations = [],
  radiusKm = 10
) => {
  if (!Number.isFinite(radiusKm) || radiusKm < 0) {
    throw new Error('Radius must be a non-negative number.');
  }

  return sortLocationsByDistance(origin, locations)
    .filter((location) => location.distance <= radiusKm);
};

export const formatGPSPosition = (position) => {
  if (!position?.coords) {
    throw new Error('Invalid GPS position.');
  }

  const {
    latitude,
    longitude,
    accuracy,
    altitude,
    heading,
    speed
  } = position.coords;

  if (!isValidCoordinates(latitude, longitude)) {
    throw new Error('Invalid GPS coordinates.');
  }

  return {
    latitude,
    longitude,
    accuracy,
    altitude,
    heading,
    speed,
    timestamp: position.timestamp
  };
};

export const isAccurateLocation = (
  accuracy,
  maximumAccuracy = 100
) => {
  return (
    Number.isFinite(accuracy) &&
    accuracy >= 0 &&
    Number.isFinite(maximumAccuracy) &&
    maximumAccuracy >= 0 &&
    accuracy <= maximumAccuracy
  );
};

export const formatCoordinates = (latitude, longitude) => {
  if (!isValidCoordinates(latitude, longitude)) {
    return 'Invalid coordinates';
  }

  return `${Number(latitude).toFixed(6)}, ${Number(longitude).toFixed(6)}`;
};

export const getGoogleMapsDirectionsUrl = (
  lat1,
  lon1,
  lat2,
  lon2
) => {
  if (
    !isValidCoordinates(lat1, lon1) ||
    !isValidCoordinates(lat2, lon2)
  ) {
    return null;
  }

  return `https://www.google.com/maps/dir/${lat1},${lon1}/${lat2},${lon2}`;
};

export const getGoogleMapsLocationUrl = (latitude, longitude) => {
  if (!isValidCoordinates(latitude, longitude)) {
    return null;
  }

  return `https://www.google.com/maps?q=${latitude},${longitude}`;
};

const gpsHelper = {
  toRad,
  toDegrees,

  isValidCoordinates,
  normalizeCoordinates,
  getCoordinates,

  calculateDistance,
  calculateDistanceMeters,
  calculateDistanceMiles,
  calculateLocationDistance,

  formatDistance,
  formatMeters,
  formatMiles,
  formatDistanceAuto,

  estimateTravelTime,
  estimateAmbulanceETA,
  formatETA,
  getTravelEstimate,

  calculateBearing,
  getCompassDirection,
  getDirection,

  findNearestLocation,
  sortLocationsByDistance,
  findLocationsWithinRadius,

  formatGPSPosition,
  isAccurateLocation,
  formatCoordinates,

  getGoogleMapsDirectionsUrl,
  getGoogleMapsLocationUrl
};

export default gpsHelper;