// The ship keeps UK time: its lamps follow the sun and its glasshouse the season.
export type Season = "winter" | "spring" | "summer" | "autumn";
export const seasons: Season[] = ["winter", "spring", "summer", "autumn"];
const latitude = (53 * Math.PI) / 180;
const longitude = -1.5;

export function seasonOf(date: Date): Season {
  return seasons[Math.floor(((date.getUTCMonth() + 1) % 12) / 3)];
}

/** Degrees above the horizon in central England. Good to about half a degree. */
export function sunElevation(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const day = (date.getTime() - start) / 864e5;
  const year = (2 * Math.PI * day) / 365.24;
  const declination =
    0.006918 -
    0.399912 * Math.cos(year) +
    0.070257 * Math.sin(year) -
    0.006758 * Math.cos(2 * year) +
    0.000907 * Math.sin(2 * year);
  const equationOfTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(year) -
      0.032077 * Math.sin(year) -
      0.014615 * Math.cos(2 * year) -
      0.040849 * Math.sin(2 * year));
  const minutes =
    date.getUTCHours() * 60 +
    date.getUTCMinutes() +
    equationOfTime +
    longitude * 4;
  const hourAngle = ((minutes / 4 - 180) * Math.PI) / 180;
  return (
    (Math.asin(
      Math.sin(latitude) * Math.sin(declination) +
        Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle),
    ) *
      180) /
    Math.PI
  );
}

/** 0 in full darkness, 1 in daylight, easing through twilight. */
export function daylight(date: Date): number {
  const t = Math.min(1, Math.max(0, (sunElevation(date) + 6) / 14));
  return t * t * (3 - 2 * t);
}
