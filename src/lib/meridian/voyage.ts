export const destinations = [
  "Sol",
  "Escarpment",
  "Umbra",
  "Veil",
  "Drift",
] as const;
export const crossingTime = 5.6;
function smootherstep(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * t * (t * (t * 6 - 15) + 10);
}
export function crossing(seconds: number) {
  const phase = Math.min(1, Math.max(0, seconds / crossingTime));
  // Align the ship into the warp vector before streaks peak, then swing back to cruise.
  const turn =
    phase === 1
      ? 0
      : smootherstep(0, 0.22, phase) * (1 - smootherstep(0.78, 1, phase));
  const burn = Math.min(1, Math.max(0, (phase - 0.16) / 0.68));
  // Integrate the sinusoidal speed so the streaks slow down without reversing.
  const distance = burn - Math.sin(2 * Math.PI * burn) / (2 * Math.PI);
  const speed = burn === 0 || burn === 1 ? 0 : Math.sin(Math.PI * burn) ** 2;
  return { distance, speed, turn, arrived: phase === 1 };
}
export function voyage(
  base: string,
  notify: (name: string) => void,
  invalidate: () => void,
  makeImage = () => new Image(),
) {
  let sector = 0,
    elapsed = 0,
    idle = 0,
    pending = false,
    delay = 115;
  let requested = false;
  const maps = destinations.map((name, i) => {
    if (!i) return null;
    const image = makeImage();
    image.onload = image.onerror = invalidate;
    image.src = base + "/space/" + name.toLowerCase() + ".webp";
    return image;
  });
  function depart() {
    requested = true;
    idle = 0;
  }
  function step(dt: number, paused: boolean, exterior: boolean) {
    if (!paused && exterior && !pending) idle += dt;
    if (!pending && (requested || idle >= delay) && exterior) {
      requested = false;
      pending = true;
      elapsed = 0;
      notify("In transit");
    }
    if (pending) {
      elapsed += dt;
      if (paused || !exterior || elapsed >= crossingTime) {
        sector = (sector + 1) % destinations.length;
        pending = false;
        elapsed = 0;
        idle = 0;
        delay = 125 + Math.random() * 115;
        notify(destinations[sector]);
      }
    }
    return crossing(elapsed);
  }
  function paint(
    c: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    distance: number,
  ) {
    const id = distance < 0.5 ? sector : (sector + 1) % destinations.length;
    const alpha = Math.abs(2 * distance - 1);
    const image = maps[id];
    c.globalAlpha = alpha;
    if (!image?.naturalWidth) return true;
    const scale =
      Math.max(w / image.naturalWidth, h / image.naturalHeight) * 1.14;
    const dw = scale * image.naturalWidth,
      dh = scale * image.naturalHeight;
    c.drawImage(
      image,
      (w - dw) * (0.72 + 0.06 * Math.sin(time * 0.029)),
      (h - dh) * (0.5 + 0.2 * Math.sin(time * 0.023)),
      dw,
      dh,
    );
    return false;
  }
  return {
    depart,
    step,
    paint,
    sector: () => sector,
    destroy() {
      for (const map of maps) if (map) map.onload = map.onerror = null;
    },
  };
}
