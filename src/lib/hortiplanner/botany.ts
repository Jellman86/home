/**
 * Pure deterministic layout, growth and wind-sway model for the Hortiplanner
 * glasshouse backdrop. Kept free of DOM/Canvas APIs so it can be regression
 * tested directly in Node.
 */

export type Species = 'rosemary' | 'sweet-pea' | 'salvia' | 'fern';

export type PaletteTone = 'spruce' | 'sage' | 'moss' | 'olive';
export type BloomTone = 'terracotta' | 'cream' | 'lilac' | 'amber';

export interface Vec2 {
	x: number;
	y: number;
}

export interface CubicCurve {
	p0: Vec2;
	p1: Vec2;
	p2: Vec2;
	p3: Vec2;
}

export interface LeafNode {
	/** Normalized parameter along parent stem (0 = base, 1 = tip). */
	t: number;
	/** Side of stem: -1 or 1. */
	side: -1 | 1;
	/** Angle offset from stem tangent (radians). */
	angle: number;
	/** Mature length in CSS pixels. */
	length: number;
	/** Mature half-width in CSS pixels. */
	width: number;
	/** Pointiness / blade shape. */
	kind: 'needle' | 'ovate' | 'pinna' | 'bract';
}

export interface TendrilNode {
	t: number;
	side: -1 | 1;
	length: number;
	turns: number;
}

export interface BloomNode {
	t: number;
	offsetAngle: number;
	radius: number;
	petals: number;
	tone: BloomTone;
}

export interface Specimen {
	id: number;
	species: Species;
	tone: PaletteTone;
	/** Root-to-tip cubic curve in viewport CSS pixels. */
	curve: CubicCurve;
	/** Base and tip stroke widths in CSS pixels. */
	baseWidth: number;
	tipWidth: number;
	/** Growth delay (seconds) and duration (seconds) after hover begins. */
	delay: number;
	duration: number;
	/** Wind sway characteristics (radians & phase). */
	swayAmp: number;
	swaySpeed: number;
	swayPhase: number;
	/** Opacity weight (depth layering: foreground vs deep glasshouse). */
	depth: number;
	leaves: LeafNode[];
	tendrils: TendrilNode[];
	blooms: BloomNode[];
}

export interface PollenMote {
	/** Normalized position in [0, 1]. */
	x: number;
	y: number;
	radius: number;
	speedY: number;
	driftX: number;
	phase: number;
	alpha: number;
	warm: boolean;
}

export interface LedgerNote {
	x: number;
	y: number;
	align: 'left' | 'right';
	label: string;
	detail: string;
}

export interface ConservatoryScene {
	width: number;
	height: number;
	specimens: Specimen[];
	motes: PollenMote[];
	notes: LedgerNote[];
}

export function createRng(seed = 1864): () => number {
	let s = seed >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = Math.imul(s ^ (s >>> 15), 1 | s);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function clamp01(v: number): number {
	return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
	if (edge1 === edge0) return x < edge0 ? 0 : 1;
	const t = clamp01((x - edge0) / (edge1 - edge0));
	return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number): number {
	const u = 1 - clamp01(t);
	return 1 - u * u * u;
}

/** Evaluates a point along a cubic Bézier curve at u ∈ [0, 1]. */
export function sampleCubic(c: CubicCurve, u: number): Vec2 {
	const t = clamp01(u);
	const inv = 1 - t;
	const inv2 = inv * inv;
	const t2 = t * t;
	return {
		x: inv2 * inv * c.p0.x + 3 * inv2 * t * c.p1.x + 3 * inv * t2 * c.p2.x + t2 * t * c.p3.x,
		y: inv2 * inv * c.p0.y + 3 * inv2 * t * c.p1.y + 3 * inv * t2 * c.p2.y + t2 * t * c.p3.y
	};
}

/** Evaluates the first derivative (tangent vector) of a cubic Bézier curve at u ∈ [0, 1]. */
export function cubicTangent(c: CubicCurve, u: number): Vec2 {
	const t = clamp01(u);
	const inv = 1 - t;
	return {
		x:
			3 * inv * inv * (c.p1.x - c.p0.x) +
			6 * inv * t * (c.p2.x - c.p1.x) +
			3 * t * t * (c.p3.x - c.p2.x),
		y:
			3 * inv * inv * (c.p1.y - c.p0.y) +
			6 * inv * t * (c.p2.y - c.p1.y) +
			3 * t * t * (c.p3.y - c.p2.y)
	};
}

/**
 * Applies gentle wind sway to a specimen curve without moving its rooted base
 * (`p0`). Control points and tip deflect proportionally to distance from root.
 */
export function swayedCurve(specimen: Specimen, timeSec: number, reduceMotion: boolean): CubicCurve {
	const { curve, swayAmp, swaySpeed, swayPhase } = specimen;
	if (reduceMotion || swayAmp === 0) return curve;

	const gust =
		Math.sin(timeSec * swaySpeed + swayPhase) * 0.72 +
		Math.sin(timeSec * (swaySpeed * 0.47) + swayPhase * 1.9) * 0.28;
	const dx = curve.p3.x - curve.p0.x;
	const dy = curve.p3.y - curve.p0.y;
	const span = Math.hypot(dx, dy);
	// Normal vector perpendicular to the stem chord so sway arcs cleanly.
	const nx = span > 1 ? -dy / span : 1;
	const ny = span > 1 ? dx / span : 0;
	const shift = gust * swayAmp * span;

	return {
		p0: curve.p0,
		p1: { x: curve.p1.x + nx * shift * 0.16, y: curve.p1.y + ny * shift * 0.16 },
		p2: { x: curve.p2.x + nx * shift * 0.56, y: curve.p2.y + ny * shift * 0.56 },
		p3: { x: curve.p3.x + nx * shift, y: curve.p3.y + ny * shift }
	};
}

/** Computes a specimen's stem growth fraction in [0, 1] at elapsed hover time. */
export function specimenGrowth(specimen: Specimen, elapsedSec: number, reduceMotion: boolean): number {
	if (reduceMotion) return 1;
	if (elapsedSec <= specimen.delay) return 0;
	return easeOutCubic((elapsedSec - specimen.delay) / specimen.duration);
}

/** Computes how open an organ (leaf, tendril, bloom) at stem parameter `t` is. */
export function organGrowth(stemProgress: number, nodeT: number, window = 0.22): number {
	if (stemProgress <= nodeT) return 0;
	return smoothstep(nodeT, Math.min(1, nodeT + window), stemProgress);
}

interface AnchorSpec {
	species: Species;
	tone: PaletteTone;
	bloomTone: BloomTone;
	/** Root normalized position. */
	x0: number;
	y0: number;
	/** Tip normalized position. */
	x3: number;
	y3: number;
	/** Lateral S-curve bow in viewport-width fraction. */
	bow1: number;
	bow2: number;
	delay: number;
	duration: number;
	depth: number;
	scale: number;
}

function populateSpecimen(id: number, anchor: AnchorSpec, width: number, height: number, rng: () => number): Specimen {
	const p0 = { x: anchor.x0 * width, y: anchor.y0 * height };
	const p3 = { x: anchor.x3 * width, y: anchor.y3 * height };
	const dx = p3.x - p0.x;
	const dy = p3.y - p0.y;
	const span = Math.hypot(dx, dy);
	const sizeUnit = Math.max(0.7, Math.min(1.25, Math.min(width, height) / 860)) * anchor.scale;

	const p1 = {
		x: p0.x + dx * 0.34 + anchor.bow1 * width,
		y: p0.y + dy * 0.32
	};
	const p2 = {
		x: p0.x + dx * 0.72 + anchor.bow2 * width,
		y: p0.y + dy * 0.68
	};

	const leaves: LeafNode[] = [];
	const tendrils: TendrilNode[] = [];
	const blooms: BloomNode[] = [];

	if (anchor.species === 'rosemary') {
		const pairs = Math.max(10, Math.round(span / 26));
		for (let i = 1; i <= pairs; i++) {
			const t = 0.14 + (i / (pairs + 1)) * 0.82;
			const taper = 1 - Math.abs(t - 0.5) * 0.75;
			for (const side of [-1, 1] as const) {
				leaves.push({
					t: clamp01(t + (rng() - 0.5) * 0.015),
					side,
					angle: side * (0.42 + rng() * 0.18),
					length: (18 + rng() * 10) * taper * sizeUnit,
					width: (2.6 + rng() * 0.9) * taper * sizeUnit,
					kind: 'needle'
				});
			}
		}
		blooms.push({
			t: 0.96,
			offsetAngle: 0,
			radius: 4.5 * sizeUnit,
			petals: 5,
			tone: anchor.bloomTone
		});
	} else if (anchor.species === 'fern') {
		const pairs = Math.max(11, Math.round(span / 28));
		for (let i = 0; i < pairs; i++) {
			const t = 0.16 + (i / pairs) * 0.8;
			const envelope = Math.sin(clamp01((t - 0.12) / 0.88) * Math.PI);
			const len = (14 + 34 * envelope) * sizeUnit;
			for (const side of [-1, 1] as const) {
				leaves.push({
					t,
					side,
					angle: side * (0.82 - t * 0.28 + (rng() - 0.5) * 0.08),
					length: len * (0.9 + rng() * 0.18),
					width: (4.8 + 2.4 * envelope) * sizeUnit,
					kind: 'pinna'
				});
			}
		}
	} else if (anchor.species === 'sweet-pea') {
		const nodes = Math.max(6, Math.round(span / 58));
		for (let i = 1; i <= nodes; i++) {
			const t = 0.16 + (i / (nodes + 1)) * 0.74;
			const side: -1 | 1 = i % 2 === 0 ? 1 : -1;
			const taper = 0.65 + (1 - t) * 0.45;
			leaves.push({
				t,
				side,
				angle: side * (0.68 + rng() * 0.22),
				length: (26 + rng() * 12) * taper * sizeUnit,
				width: (9.5 + rng() * 3.5) * taper * sizeUnit,
				kind: 'ovate'
			});
			leaves.push({
				t: clamp01(t + 0.02),
				side: (side * -1) as -1 | 1,
				angle: -side * (0.55 + rng() * 0.2),
				length: (20 + rng() * 9) * taper * sizeUnit,
				width: (7.5 + rng() * 2.5) * taper * sizeUnit,
				kind: 'ovate'
			});
			if (i >= 2 && i % 2 === 0) {
				tendrils.push({
					t: clamp01(t + 0.04),
					side,
					length: (24 + rng() * 14) * sizeUnit,
					turns: 1.45 + rng() * 0.65
				});
			}
		}
		for (let b = 0; b < 3; b++) {
			blooms.push({
				t: clamp01(0.84 + b * 0.075),
				offsetAngle: (b - 1) * 0.42,
				radius: (8.5 + (2 - b) * 1.4) * sizeUnit,
				petals: 5,
				tone: anchor.bloomTone
			});
		}
	} else {
		// salvia: broad basal leaves + tiered flowering raceme
		for (let i = 0; i < 4; i++) {
			const t = 0.16 + i * 0.11;
			const taper = 1 - i * 0.14;
			for (const side of [-1, 1] as const) {
				leaves.push({
					t,
					side,
					angle: side * (0.76 - i * 0.06),
					length: (28 + rng() * 8) * taper * sizeUnit,
					width: (10 + rng() * 2.5) * taper * sizeUnit,
					kind: 'ovate'
				});
			}
		}
		const whorls = 6;
		for (let w = 0; w < whorls; w++) {
			const t = 0.58 + (w / (whorls - 1)) * 0.39;
			const r = (7.2 - w * 0.65) * sizeUnit;
			blooms.push({
				t,
				offsetAngle: -0.45,
				radius: r,
				petals: 4,
				tone: anchor.bloomTone
			});
			blooms.push({
				t: clamp01(t + 0.015),
				offsetAngle: 0.45,
				radius: r * 0.92,
				petals: 4,
				tone: anchor.bloomTone
			});
		}
	}

	return {
		id,
		species: anchor.species,
		tone: anchor.tone,
		curve: { p0, p1, p2, p3 },
		baseWidth: (anchor.species === 'fern' ? 2.4 : 3.2) * sizeUnit,
		tipWidth: 0.9 * sizeUnit,
		delay: anchor.delay,
		duration: anchor.duration,
		swayAmp: (0.022 + rng() * 0.018) * (0.75 + anchor.depth * 0.35),
		swaySpeed: 0.55 + rng() * 0.45,
		swayPhase: rng() * Math.PI * 2,
		depth: anchor.depth,
		leaves,
		tendrils,
		blooms
	};
}

export function buildConservatory(width: number, height: number, seed = 1864): ConservatoryScene {
	const safeW = Math.max(320, width);
	const safeH = Math.max(420, height);
	const rng = createRng(seed);
	const narrow = safeW < 900;

	const anchors: AnchorSpec[] = narrow
		? [
				// Narrow / phone: frame the top 270px sky window and outer edges
				{
					species: 'fern',
					tone: 'spruce',
					bloomTone: 'cream',
					x0: -0.02,
					y0: 0.34,
					x3: 0.34,
					y3: 0.06,
					bow1: 0.06,
					bow2: -0.04,
					delay: 0.0,
					duration: 1.35,
					depth: 0.65,
					scale: 0.9
				},
				{
					species: 'sweet-pea',
					tone: 'sage',
					bloomTone: 'terracotta',
					x0: 0.04,
					y0: 0.38,
					x3: 0.24,
					y3: 0.04,
					bow1: -0.03,
					bow2: 0.07,
					delay: 0.14,
					duration: 1.55,
					depth: 0.95,
					scale: 0.92
				},
				{
					species: 'rosemary',
					tone: 'olive',
					bloomTone: 'cream',
					x0: 0.98,
					y0: 0.35,
					x3: 0.68,
					y3: 0.05,
					bow1: -0.05,
					bow2: 0.04,
					delay: 0.08,
					duration: 1.4,
					depth: 0.9,
					scale: 0.92
				},
				{
					species: 'salvia',
					tone: 'moss',
					bloomTone: 'lilac',
					x0: 0.88,
					y0: 0.37,
					x3: 0.82,
					y3: 0.04,
					bow1: 0.04,
					bow2: -0.03,
					delay: 0.26,
					duration: 1.5,
					depth: 0.8,
					scale: 0.88
				},
				{
					species: 'sweet-pea',
					tone: 'sage',
					bloomTone: 'amber',
					x0: 0.48,
					y0: -0.02,
					x3: 0.56,
					y3: 0.22,
					bow1: -0.06,
					bow2: 0.05,
					delay: 0.32,
					duration: 1.45,
					depth: 0.72,
					scale: 0.82
				}
			]
		: [
				// Desktop: lush conservatory framing in the left & right margins and eaves
				// Left conservatory bench
				{
					species: 'fern',
					tone: 'spruce',
					bloomTone: 'cream',
					x0: -0.01,
					y0: 1.03,
					x3: 0.17,
					y3: 0.24,
					bow1: 0.03,
					bow2: -0.03,
					delay: 0.0,
					duration: 1.45,
					depth: 0.55,
					scale: 1.08
				},
				{
					species: 'sweet-pea',
					tone: 'sage',
					bloomTone: 'terracotta',
					x0: 0.05,
					y0: 1.04,
					x3: 0.13,
					y3: 0.14,
					bow1: -0.04,
					bow2: 0.05,
					delay: 0.12,
					duration: 1.75,
					depth: 0.95,
					scale: 1.05
				},
				{
					species: 'rosemary',
					tone: 'olive',
					bloomTone: 'cream',
					x0: 0.11,
					y0: 1.04,
					x3: 0.04,
					y3: 0.42,
					bow1: 0.04,
					bow2: -0.02,
					delay: 0.28,
					duration: 1.5,
					depth: 0.88,
					scale: 0.95
				},
				{
					species: 'salvia',
					tone: 'moss',
					bloomTone: 'lilac',
					x0: 0.17,
					y0: 1.04,
					x3: 0.2,
					y3: 0.52,
					bow1: -0.02,
					bow2: 0.025,
					delay: 0.4,
					duration: 1.4,
					depth: 0.78,
					scale: 0.9
				},
				// Upper-left glasshouse hanging vine
				{
					species: 'sweet-pea',
					tone: 'sage',
					bloomTone: 'amber',
					x0: 0.02,
					y0: -0.03,
					x3: 0.21,
					y3: 0.22,
					bow1: 0.04,
					bow2: -0.03,
					delay: 0.34,
					duration: 1.6,
					depth: 0.72,
					scale: 0.86
				},
				// Right conservatory bench
				{
					species: 'fern',
					tone: 'spruce',
					bloomTone: 'cream',
					x0: 1.01,
					y0: 1.03,
					x3: 0.83,
					y3: 0.22,
					bow1: -0.03,
					bow2: 0.03,
					delay: 0.04,
					duration: 1.5,
					depth: 0.55,
					scale: 1.08
				},
				{
					species: 'salvia',
					tone: 'moss',
					bloomTone: 'terracotta',
					x0: 0.94,
					y0: 1.04,
					x3: 0.87,
					y3: 0.16,
					bow1: 0.04,
					bow2: -0.04,
					delay: 0.16,
					duration: 1.7,
					depth: 0.95,
					scale: 1.04
				},
				{
					species: 'rosemary',
					tone: 'olive',
					bloomTone: 'lilac',
					x0: 0.88,
					y0: 1.04,
					x3: 0.96,
					y3: 0.44,
					bow1: -0.04,
					bow2: 0.02,
					delay: 0.3,
					duration: 1.45,
					depth: 0.86,
					scale: 0.96
				},
				{
					species: 'sweet-pea',
					tone: 'sage',
					bloomTone: 'cream',
					x0: 0.82,
					y0: 1.04,
					x3: 0.79,
					y3: 0.54,
					bow1: 0.02,
					bow2: -0.025,
					delay: 0.44,
					duration: 1.45,
					depth: 0.76,
					scale: 0.88
				},
				// Upper-right glasshouse hanging vine
				{
					species: 'rosemary',
					tone: 'olive',
					bloomTone: 'amber',
					x0: 0.97,
					y0: -0.03,
					x3: 0.79,
					y3: 0.2,
					bow1: -0.03,
					bow2: 0.03,
					delay: 0.38,
					duration: 1.55,
					depth: 0.7,
					scale: 0.84
				}
			];

	const specimens = anchors.map((anchor, index) => populateSpecimen(index, anchor, safeW, safeH, rng));

	const moteCount = narrow ? 20 : 34;
	const motes: PollenMote[] = Array.from({ length: moteCount }, () => ({
		x: rng(),
		y: rng(),
		radius: 1.1 + rng() * 2.2,
		speedY: 0.008 + rng() * 0.016,
		driftX: 0.006 + rng() * 0.014,
		phase: rng() * Math.PI * 2,
		alpha: 0.22 + rng() * 0.45,
		warm: rng() > 0.35
	}));

	const notes: LedgerNote[] = narrow
		? [
				{ x: 18, y: 26, align: 'left', label: 'GLASSHOUSE 01', detail: '21.4°C · 68% RH' },
				{ x: safeW - 18, y: 26, align: 'right', label: 'BENCH A-04', detail: 'SOWN → POTTED' }
			]
		: [
				{ x: 28, y: 34, align: 'left', label: 'GLASSHOUSE 01', detail: '21.4°C · 68% RH' },
				{ x: safeW - 28, y: 34, align: 'right', label: 'BENCH A-04', detail: 'SOWN → POTTED' },
				{ x: 28, y: safeH - 76, align: 'left', label: 'ROSMARINUS · LATHYRUS', detail: 'UK PLANT PASSPORT LOG' }
			];

	return { width: safeW, height: safeH, specimens, motes, notes };
}
