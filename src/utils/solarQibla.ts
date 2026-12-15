export interface SolarPosition {
  azimuthDeg: number;
  elevationDeg: number;
  isDaylight: boolean;
}

/**
 * Pure offline astronomical calculation of Solar Azimuth (clockwise from True North)
 * and Elevation angle from UTC timestamp & geographic coordinates.
 * Used as a no-compass outdoor backup reference for Qibla alignment.
 */
export function calculateSolarPosition(date: Date, latDeg: number, lonDeg: number): SolarPosition {
  const rad = Math.PI / 180;
  const deg = 180 / Math.PI;

  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 1);
  const utcDayOfYear = Math.floor((date.getTime() - startOfYear) / 86_400_000) + 1;
  const utcHours =
    date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;

  // Fractional year (radians)
  const gamma = ((2 * Math.PI) / 365) * (utcDayOfYear - 1 + (utcHours - 12) / 24);

  // Equation of time (minutes) & solar declination (radians)
  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const trueSolarTimeMin = ((utcHours * 60 + eqTime + 4 * lonDeg) % 1440 + 1440) % 1440;
  const hourAngleDeg = trueSolarTimeMin / 4 - 180;
  const haRad = hourAngleDeg * rad;
  const latRad = latDeg * rad;

  const cosZenith = Math.min(
    1,
    Math.max(-1, Math.sin(latRad) * Math.sin(decl) + Math.cos(latRad) * Math.cos(decl) * Math.cos(haRad))
  );
  const zenithRad = Math.acos(cosZenith);
  const elevationDeg = 90 - zenithRad * deg;

  const sinZenith = Math.sin(zenithRad);
  let azimuthDeg = 0;
  if (Math.abs(sinZenith) > 1e-6) {
    const cosAz = Math.min(
      1,
      Math.max(
        -1,
        (Math.sin(latRad) * cosZenith - Math.sin(decl)) / (Math.cos(latRad) * sinZenith)
      )
    );
    const baseAz = Math.acos(cosAz) * deg;
    azimuthDeg = hourAngleDeg > 0 ? (baseAz + 180) % 360 : (540 - baseAz) % 360;
  }

  return {
    azimuthDeg: (azimuthDeg + 360) % 360,
    elevationDeg,
    isDaylight: elevationDeg > -0.833,
  };
}
