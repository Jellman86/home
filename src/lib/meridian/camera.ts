// One world unit is 24.73 m. The camera stays outside the 0.0532-unit
// opening (1.32 m on a 500 m ship), even on a portrait display.
export const portWidth = 0.0532;
export function approach(
  active: number,
  progress: number,
  target: number,
  seconds: number,
  reduced: boolean,
): [number, number] {
  if (reduced) return [target, target ? 1 : 0];
  if (!progress) active = target;
  const step = seconds * (active === target ? 0.57 : -0.94);
  return [active, active ? Math.min(1, Math.max(0, progress + step)) : 0];
}
export function framing(width: number, height: number, terminal: boolean) {
  const narrow = width < 760 || width / height < 1.05;
  const range = terminal
    ? Math.max(
        0.242,
        0.132 / (((0.573 * width) / height) * (narrow ? 0.82 : 0.64)),
      )
    : Math.max(
        0.135,
        portWidth / (((0.573 * width) / height) * (narrow ? 0.73 : 0.46)),
      );
  return { narrow, range };
}
