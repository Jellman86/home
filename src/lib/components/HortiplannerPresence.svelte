<script lang="ts">
	import {
		buildConservatory,
		cubicTangent,
		organGrowth,
		sampleCubic,
		specimenGrowth,
		swayedCurve,
		type BloomTone,
		type ConservatoryScene,
		type LeafNode,
		type PaletteTone,
		type Specimen,
		type TendrilNode
	} from '$lib/hortiplanner/botany';

	/**
	 * The glasshouse ledger, opened: what grows behind the panel while the
	 * Hortiplanner tile has focus.
	 *
	 * The night sky steps back for a warm conservatory bay: architectural
	 * glazing mullions, slow shafts of glasshouse light, and procedural
	 * botanical specimens (rosemary, sweet pea, salvia, and fern) growing up
	 * through the margins and eaves with unfurling leaves, spiraling tendrils,
	 * and opening blooms.
	 *
	 * Rendered on a 2D canvas over the WebGL layer. Nothing reads the pointer.
	 * The loop parks completely once the scene has faded back out, and
	 * prefers-reduced-motion renders a still, mature botanical plate.
	 */
	let { active = false, variant = 'dark' }: { active?: boolean; variant?: 'light' | 'dark' } =
		$props();

	let canvas = $state<HTMLCanvasElement | null>(null);
	let reduceMotion = false;
	let frameId = 0;
	let lastFrame = 0;

	let wantsPresence = false;
	let value = 0;
	let since = 0;
	let scene: ConservatoryScene | null = null;
	let sceneW = 0;
	let sceneH = 0;

	interface Palette {
		bgTop: string;
		bgMid: string;
		bgBottom: string;
		mullion: string;
		mullionSubtle: string;
		beamWarm: string;
		beamCool: string;
		noteLabel: string;
		noteDetail: string;
		stems: Record<PaletteTone, string>;
		leaves: Record<PaletteTone, string>;
		vein: string;
		blooms: Record<BloomTone, string>;
		stamen: string;
		moteWarm: string;
		moteCool: string;
	}

	const DARK_PALETTE: Palette = {
		bgTop: '#08120c',
		bgMid: '#0f2016',
		bgBottom: '#152b1d',
		mullion: 'rgba(155, 201, 140, 0.12)',
		mullionSubtle: 'rgba(155, 201, 140, 0.055)',
		beamWarm: 'rgba(239, 184, 110, 0.085)',
		beamCool: 'rgba(130, 200, 209, 0.065)',
		noteLabel: 'rgba(155, 201, 140, 0.56)',
		noteDetail: 'rgba(230, 236, 224, 0.36)',
		stems: {
			spruce: '#3f6d4a',
			sage: '#6fa373',
			moss: '#5a8e62',
			olive: '#7d9b67'
		},
		leaves: {
			spruce: '#4a7f56',
			sage: '#8ec487',
			moss: '#6fa974',
			olive: '#98b47b'
		},
		vein: 'rgba(236, 240, 228, 0.34)',
		blooms: {
			terracotta: '#e18863',
			cream: '#f3efe2',
			lilac: '#d3b2de',
			amber: '#efb86e'
		},
		stamen: '#f6d58e',
		moteWarm: 'rgba(243, 214, 152, 0.85)',
		moteCool: 'rgba(166, 220, 224, 0.72)'
	};

	const LIGHT_PALETTE: Palette = {
		bgTop: '#f5f2e9',
		bgMid: '#efe9da',
		bgBottom: '#e7dfc9',
		mullion: 'rgba(35, 64, 42, 0.13)',
		mullionSubtle: 'rgba(35, 64, 42, 0.06)',
		beamWarm: 'rgba(218, 174, 96, 0.16)',
		beamCool: 'rgba(38, 91, 99, 0.06)',
		noteLabel: 'rgba(35, 64, 42, 0.62)',
		noteDetail: 'rgba(79, 93, 78, 0.52)',
		stems: {
			spruce: '#23402a',
			sage: '#365e3e',
			moss: '#2f5539',
			olive: '#4e633a'
		},
		leaves: {
			spruce: '#2c5335',
			sage: '#44744d',
			moss: '#3a6644',
			olive: '#5d7745'
		},
		vein: 'rgba(245, 242, 233, 0.45)',
		blooms: {
			terracotta: '#be6039',
			cream: '#fffaf0',
			lilac: '#7e4e8e',
			amber: '#c78a32'
		},
		stamen: '#d49a38',
		moteWarm: 'rgba(190, 128, 54, 0.55)',
		moteCool: 'rgba(38, 91, 99, 0.4)'
	};

	function stepFade(dtSec: number) {
		const target = wantsPresence ? 1 : 0;
		if (reduceMotion) {
			value = target;
			return;
		}
		const rate = wantsPresence ? 4.2 : variant === 'light' ? 6.5 : 3.2;
		value += (target - value) * Math.min(1, rate * dtSec);
	}

	function drawGlasshouseFrame(
		ctx: CanvasRenderingContext2D,
		w: number,
		h: number,
		timeSec: number,
		k: number,
		pal: Palette
	) {
		// Conservatory ground wash
		const bg = ctx.createLinearGradient(0, 0, 0, h);
		bg.addColorStop(0, pal.bgTop);
		bg.addColorStop(0.55, pal.bgMid);
		bg.addColorStop(1, pal.bgBottom);
		ctx.globalAlpha = k * 0.94;
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, w, h);

		// Diagonal conservatory light shafts drifting subtly
		const drift = reduceMotion ? 0 : Math.sin(timeSec * 0.28) * w * 0.03;
		ctx.save();
		ctx.globalAlpha = k;

		const warmBeam = ctx.createLinearGradient(w * 0.1 + drift, 0, w * 0.55 + drift, h * 0.85);
		warmBeam.addColorStop(0, pal.beamWarm);
		warmBeam.addColorStop(0.65, 'rgba(0,0,0,0)');
		ctx.fillStyle = warmBeam;
		ctx.beginPath();
		ctx.moveTo(w * 0.04 + drift, 0);
		ctx.lineTo(w * 0.34 + drift, 0);
		ctx.lineTo(w * 0.68 + drift, h);
		ctx.lineTo(w * 0.24 + drift, h);
		ctx.closePath();
		ctx.fill();

		const coolBeam = ctx.createLinearGradient(w * 0.85 - drift, 0, w * 0.45 - drift, h);
		coolBeam.addColorStop(0, pal.beamCool);
		coolBeam.addColorStop(0.7, 'rgba(0,0,0,0)');
		ctx.fillStyle = coolBeam;
		ctx.beginPath();
		ctx.moveTo(w * 0.72 - drift, 0);
		ctx.lineTo(w * 0.98 - drift, 0);
		ctx.lineTo(w * 0.76 - drift, h);
		ctx.lineTo(w * 0.48 - drift, h);
		ctx.closePath();
		ctx.fill();
		ctx.restore();

		// Architectural glasshouse mullions & transom arches
		ctx.save();
		ctx.globalAlpha = k;
		const bays = w < 900 ? 4 : 6;
		const bayW = w / bays;
		const transomY = w < 900 ? Math.min(250, h * 0.3) : h * 0.19;

		// Fine glazing pane horizontals
		ctx.strokeStyle = pal.mullionSubtle;
		ctx.lineWidth = 1;
		for (let row = 1; row <= 4; row++) {
			const y = transomY + ((h - transomY) * row) / 5;
			ctx.beginPath();
			ctx.moveTo(0, y);
			ctx.lineTo(w, y);
			ctx.stroke();
		}

		// Primary vertical mullions and arched conservatory heads
		ctx.strokeStyle = pal.mullion;
		ctx.lineWidth = 1.1;
		ctx.beginPath();
		ctx.moveTo(0, transomY);
		ctx.lineTo(w, transomY);
		for (let i = 1; i < bays; i++) {
			const x = i * bayW;
			ctx.moveTo(x, 0);
			ctx.lineTo(x, h);
		}
		ctx.stroke();

		// Gentle Victorian conservatory arches along the upper bay ridge
		ctx.strokeStyle = pal.mullion;
		ctx.lineWidth = 1;
		const archRise = Math.min(44, bayW * 0.22);
		for (let i = 0; i < bays; i++) {
			const x0 = i * bayW + 10;
			const x1 = (i + 1) * bayW - 10;
			const mid = (x0 + x1) * 0.5;
			ctx.beginPath();
			ctx.moveTo(x0, transomY);
			ctx.quadraticCurveTo(mid, transomY - archRise, x1, transomY);
			ctx.stroke();
		}
		ctx.restore();
	}

	function drawLeaf(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		baseAngle: number,
		leaf: LeafNode,
		open: number,
		fill: string,
		vein: string
	) {
		if (open <= 0.01) return;
		const len = leaf.length * open;
		const wid = leaf.width * open;
		// Leaves unfurl outward from a slightly tucked bud angle
		const angle = baseAngle + leaf.angle * (0.48 + 0.52 * open);

		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(angle);
		ctx.fillStyle = fill;

		ctx.beginPath();
		ctx.moveTo(0, 0);
		if (leaf.kind === 'needle') {
			ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
			ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
		} else if (leaf.kind === 'pinna') {
			ctx.bezierCurveTo(len * 0.22, -wid * 1.1, len * 0.72, -wid * 0.65, len, 0);
			ctx.bezierCurveTo(len * 0.72, wid * 0.65, len * 0.22, wid * 1.1, 0, 0);
		} else {
			// Full botanical ovate blade
			ctx.bezierCurveTo(len * 0.28, -wid * 1.25, len * 0.72, -wid * 0.95, len, 0);
			ctx.bezierCurveTo(len * 0.72, wid * 0.95, len * 0.28, wid * 1.25, 0, 0);
		}
		ctx.closePath();
		ctx.fill();

		// Delicate center midrib vein on broader blades
		if (leaf.kind === 'ovate' && len > 8) {
			ctx.strokeStyle = vein;
			ctx.lineWidth = 0.75;
			ctx.beginPath();
			ctx.moveTo(1.5, 0);
			ctx.lineTo(len * 0.84, 0);
			ctx.stroke();
		}
		ctx.restore();
	}

	function drawTendril(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		baseAngle: number,
		tendril: TendrilNode,
		open: number,
		stroke: string
	) {
		if (open <= 0.02) return;
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(baseAngle + tendril.side * 0.85);
		ctx.strokeStyle = stroke;
		ctx.lineWidth = 1.1;
		ctx.lineCap = 'round';

		const steps = 18;
		const totalTheta = tendril.turns * Math.PI * 2 * open;
		const reach = tendril.length * open;

		ctx.beginPath();
		ctx.moveTo(0, 0);
		for (let i = 1; i <= steps; i++) {
			const f = i / steps;
			const theta = f * totalTheta * tendril.side;
			const spiralR = (1 - f * 0.55) * (reach * 0.24) * f;
			const px = f * reach * 0.72 + Math.cos(theta) * spiralR;
			const py = Math.sin(theta) * spiralR;
			ctx.lineTo(px, py);
		}
		ctx.stroke();
		ctx.restore();
	}

	function drawBloom(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		baseAngle: number,
		offsetAngle: number,
		radius: number,
		petals: number,
		open: number,
		petalColor: string,
		stamenColor: string
	) {
		if (open <= 0.02) return;
		const r = radius * open;
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(baseAngle + offsetAngle);

		ctx.fillStyle = petalColor;
		for (let i = 0; i < petals; i++) {
			const a = (i / petals) * Math.PI * 2;
			ctx.save();
			ctx.rotate(a);
			ctx.beginPath();
			ctx.moveTo(0, 0);
			ctx.bezierCurveTo(r * 0.35, -r * 0.52, r * 0.95, -r * 0.38, r, 0);
			ctx.bezierCurveTo(r * 0.95, r * 0.38, r * 0.35, r * 0.52, 0, 0);
			ctx.closePath();
			ctx.fill();
			ctx.restore();
		}

		// Golden botanical stamen center
		ctx.fillStyle = stamenColor;
		ctx.beginPath();
		ctx.arc(0, 0, Math.max(1.2, r * 0.22), 0, Math.PI * 2);
		ctx.fill();
		ctx.restore();
	}

	function drawSpecimen(
		ctx: CanvasRenderingContext2D,
		specimen: Specimen,
		elapsedSec: number,
		k: number,
		pal: Palette
	) {
		const progress = specimenGrowth(specimen, elapsedSec, reduceMotion);
		if (progress <= 0.005) return;

		const curve = swayedCurve(specimen, elapsedSec, reduceMotion);
		const stemColor = pal.stems[specimen.tone];
		const leafColor = pal.leaves[specimen.tone];

		ctx.save();
		ctx.globalAlpha = k * (0.45 + 0.52 * specimen.depth);

		// Tapered organic stem
		const segs = 22;
		ctx.strokeStyle = stemColor;
		ctx.lineCap = 'round';
		let prev = sampleCubic(curve, 0);
		for (let i = 1; i <= segs; i++) {
			const u = (i / segs) * progress;
			const pt = sampleCubic(curve, u);
			ctx.lineWidth = specimen.baseWidth + (specimen.tipWidth - specimen.baseWidth) * u;
			ctx.beginPath();
			ctx.moveTo(prev.x, prev.y);
			ctx.lineTo(pt.x, pt.y);
			ctx.stroke();
			prev = pt;
		}

		// Leaves along the grown portion of the stem
		for (const leaf of specimen.leaves) {
			const open = organGrowth(progress, leaf.t, 0.22);
			if (open <= 0.01) continue;
			const pt = sampleCubic(curve, leaf.t);
			const tan = cubicTangent(curve, leaf.t);
			const baseAngle = Math.atan2(tan.y, tan.x);
			drawLeaf(ctx, pt.x, pt.y, baseAngle, leaf, open, leafColor, pal.vein);
		}

		// Curled tendrils
		for (const tendril of specimen.tendrils) {
			const open = organGrowth(progress, tendril.t, 0.25);
			if (open <= 0.02) continue;
			const pt = sampleCubic(curve, tendril.t);
			const tan = cubicTangent(curve, tendril.t);
			const baseAngle = Math.atan2(tan.y, tan.x);
			drawTendril(ctx, pt.x, pt.y, baseAngle, tendril, open, stemColor);
		}

		// Opening blooms
		for (const bloom of specimen.blooms) {
			const open = organGrowth(progress, bloom.t - 0.04, 0.2);
			if (open <= 0.02) continue;
			const pt = sampleCubic(curve, bloom.t);
			const tan = cubicTangent(curve, bloom.t);
			const baseAngle = Math.atan2(tan.y, tan.x);
			drawBloom(
				ctx,
				pt.x,
				pt.y,
				baseAngle,
				bloom.offsetAngle,
				bloom.radius,
				bloom.petals,
				open,
				pal.blooms[bloom.tone],
				pal.stamen
			);
		}

		ctx.restore();
	}

	function drawMotes(
		ctx: CanvasRenderingContext2D,
		s: ConservatoryScene,
		elapsedSec: number,
		k: number,
		pal: Palette
	) {
		ctx.save();
		const t = reduceMotion ? 4.5 : elapsedSec;
		for (const m of s.motes) {
			const yNorm = ((m.y - t * m.speedY) % 1 + 1) % 1;
			const xNorm = m.x + Math.sin(t * 0.65 + m.phase) * m.driftX;
			const px = xNorm * s.width;
			const py = yNorm * s.height;
			const twinkle = 0.65 + 0.35 * Math.sin(t * 1.4 + m.phase);
			ctx.globalAlpha = k * m.alpha * twinkle;
			ctx.fillStyle = m.warm ? pal.moteWarm : pal.moteCool;
			ctx.beginPath();
			ctx.arc(px, py, m.radius, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
	}

	function drawLedgerNotes(
		ctx: CanvasRenderingContext2D,
		s: ConservatoryScene,
		elapsedSec: number,
		k: number,
		pal: Palette
	) {
		const reveal = reduceMotion ? 1 : Math.min(1, Math.max(0, (elapsedSec - 0.18) / 0.7));
		if (reveal <= 0.01) return;

		ctx.save();
		ctx.globalAlpha = k * reveal;
		ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
		for (const note of s.notes) {
			ctx.textAlign = note.align;
			ctx.fillStyle = pal.noteLabel;
			ctx.fillText(note.label, note.x, note.y);
			ctx.fillStyle = pal.noteDetail;
			ctx.font = '400 9px "JetBrains Mono", ui-monospace, monospace';
			ctx.fillText(note.detail, note.x, note.y + 13);
			ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
		}
		ctx.restore();
	}

	function draw(now: number) {
		if (!wantsPresence && value <= 0.004) {
			frameId = 0;
			since = 0;
			if (canvas) canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
			return;
		}

		if (!reduceMotion || (wantsPresence && value < 1) || (!wantsPresence && value > 0.004)) {
			frameId = requestAnimationFrame(draw);
		} else {
			frameId = 0;
		}

		if (!canvas) return;
		const dtSec = Math.min(0.08, Math.max(0, (now - lastFrame) * 0.001));
		lastFrame = now;
		stepFade(dtSec);
		if (wantsPresence && !reduceMotion) since += dtSec;

		const dpr = Math.min(window.devicePixelRatio || 1, 2);
		const w = canvas.clientWidth;
		const h = canvas.clientHeight;
		if (w <= 0 || h <= 0) return;
		const pw = Math.round(w * dpr);
		const ph = Math.round(h * dpr);
		if (canvas.width !== pw || canvas.height !== ph) {
			canvas.width = pw;
			canvas.height = ph;
		}
		if (!scene || Math.abs(w - sceneW) > 12 || Math.abs(h - sceneH) > 12) {
			scene = buildConservatory(w, h);
			sceneW = w;
			sceneH = h;
		}

		const ctx = canvas.getContext('2d');
		if (!ctx) return;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, w, h);

		const k = value;
		if (k <= 0.004) return;

		const pal = variant === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
		drawGlasshouseFrame(ctx, w, h, since, k, pal);
		drawMotes(ctx, scene, since, k, pal);
		for (const specimen of scene.specimens) {
			drawSpecimen(ctx, specimen, since, k, pal);
		}
		drawLedgerNotes(ctx, scene, since, k, pal);
		ctx.globalAlpha = 1;
	}

	/**
	 * Restarts the loop when hovered or when theme changes under reduced motion.
	 * The loop itself decides when to park cleanly in `draw`.
	 */
	$effect(() => {
		if (typeof window === 'undefined') return;
		const _variant = variant;
		void _variant;
		wantsPresence = active;
		reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		if (!frameId && (wantsPresence || value > 0.004)) {
			lastFrame = performance.now();
			frameId = requestAnimationFrame(draw);
		}
	});

	$effect(() => () => {
		if (frameId) cancelAnimationFrame(frameId);
		frameId = 0;
	});
</script>

<canvas
	bind:this={canvas}
	class="pointer-events-none fixed inset-0 z-[6] h-full w-full"
	aria-hidden="true"
></canvas>
