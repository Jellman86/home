export const width = 1280;
export const height = 720;

/** Paints an invented coastline with plenty of fine detail, so poor quality is
 *  easy to see. Seeded, so it is the same picture on every visit. */
export function paintCoast(c: CanvasRenderingContext2D): void {
	let seed = 7;
	const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	const horizon = 470;
	const sun = { x: 860, y: 232, r: 56 };
	const fill = (style: string | CanvasGradient, draw: () => void) => {
		c.fillStyle = style;
		c.beginPath();
		draw();
		c.fill();
	};
	const fade = (from: number, to: number, stops: [number, string][]) => {
		const gradient = c.createLinearGradient(0, from, 0, to);
		for (const [at, colour] of stops) gradient.addColorStop(at, colour);
		return gradient;
	};

	c.fillStyle = fade(0, horizon, [
		[0, '#142c4c'],
		[0.55, '#c0627a'],
		[1, '#ffc680']
	]);
	c.fillRect(0, 0, width, height);
	for (let i = 0; i < 190; i++) {
		c.fillStyle = `rgba(255,255,255,${random() * 0.8})`;
		c.fillRect(random() * width, random() * random() * 300, 1.6, 1.6);
	}
	fill('#fff1d2', () => c.arc(sun.x, sun.y, sun.r, 0, 7));

	['#a75c74', '#74496a', '#453a5b'].forEach((colour, k) =>
		fill(colour, () => {
			c.moveTo(0, 480);
			for (let x = 0; x <= width; x += 4) {
				const peak = Math.abs(Math.sin(x * 0.0042 * (k + 1.2) + k * 2)) * (118 - k * 22);
				c.lineTo(x, 395 + k * 24 - peak - Math.sin(x * 0.05 + k) * 5 - random() * 4);
			}
			c.lineTo(width, 480);
		})
	);

	c.fillStyle = fade(horizon, height, [
		[0, '#e59a7d'],
		[0.35, '#6f4d70'],
		[1, '#152540']
	]);
	c.fillRect(0, horizon, width, height - horizon);
	for (let i = 0; i < 2300; i++) {
		const y = 472 + random() * random() * 245;
		const length = 5 + (y - horizon) * 0.17 * random();
		const x = random() * width;
		const glint = Math.exp(-(((x - sun.x) / (50 + (y - horizon) * 0.7)) ** 2));
		c.fillStyle =
			glint > 0.25
				? `rgba(255,226,176,${glint * 0.8})`
				: random() > 0.5
					? 'rgba(20,28,52,.32)'
					: 'rgba(240,160,140,.22)';
		c.fillRect(x - length, y, length * 2, 1.5);
	}

	const near = '#0d1526';
	fill(near, () => {
		c.moveTo(0, height);
		c.lineTo(0, 430);
		for (let x = 0; x <= 470; x += 5) c.lineTo(x, 440 + x * 0.43 + Math.sin(x * 0.06) * 7 + random() * 7);
		c.lineTo(520, height);
	});
	for (let i = 0; i < 46; i++) {
		const x = random() * 400;
		const tree = 50 + random() * 110;
		for (let j = 0; j < tree; j += 3) {
			const branch = (j / tree) * tree * 0.23 * (0.6 + random() * 0.6);
			c.fillRect(x - branch, 462 + x * 0.43 - tree + j, branch * 2, 2);
		}
	}
	c.fillRect(300, 476, 92, 90);
	fill(near, () => {
		c.moveTo(290, 480);
		c.lineTo(346, 434);
		c.lineTo(402, 480);
	});
	c.fillStyle = '#ffd27a';
	for (const x of [314, 352])
		for (const y of [500, 532]) for (const pane of [0, 12]) c.fillRect(x + pane, y, 9, 18);

	// A little grain, as a real photograph would have.
	const pixels = c.getImageData(0, 0, width, height);
	for (let i = 0; i < pixels.data.length; i += 4) {
		const grain = (random() - 0.5) * 7;
		for (let k = 0; k < 3; k++) pixels.data[i + k] += grain;
	}
	c.putImageData(pixels, 0, 0);
}
