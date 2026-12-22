// A small, real version of what Optimisarr does: re-encode, measure, then decide.
export const passMark = 36;
export type Encode = {
  quality: number;
  before: number;
  after: number;
  psnr: number;
  kept: boolean;
};

/** Peak signal-to-noise ratio in dB over RGB. Higher is closer to the original. */
export function psnr(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let sum = 0;
  for (let i = 0; i < a.length; i += 4)
    for (let k = 0; k < 3; k++) sum += (a[i + k] - b[i + k]) ** 2;
  return sum
    ? 10 * Math.log10((255 * 255) / (sum / ((a.length / 4) * 3)))
    : Infinity;
}

/** Keep a re-encode only when it is both smaller and close enough. */
export function verdict(
  before: number,
  after: number,
  score: number,
): { kept: boolean } {
  return { kept: after < before && score >= passMark };
}

function jpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Encode failed"))),
      "image/jpeg",
      quality,
    ),
  );
}

/** Encodes `source` for real and paints the decoded result into `output`. */
export async function encode(
  source: HTMLCanvasElement,
  output: HTMLCanvasElement,
  quality: number,
): Promise<Encode> {
  const [original, small] = await Promise.all([
    jpeg(source, 0.95),
    jpeg(source, quality / 100),
  ]);
  const decoded = await createImageBitmap(small);
  const { width, height } = source;
  const target = output.getContext("2d", { willReadFrequently: true })!;
  target.drawImage(decoded, 0, 0);
  decoded.close();
  const score = psnr(
    source.getContext("2d")!.getImageData(0, 0, width, height).data,
    target.getImageData(0, 0, width, height).data,
  );
  return {
    quality,
    before: original.size,
    after: small.size,
    psnr: score,
    ...verdict(original.size, small.size, score),
  };
}
