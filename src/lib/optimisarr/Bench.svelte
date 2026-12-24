<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { passMark, psnr } from '../encode';
	import { height, paintCoast, width } from './coast';
	import { judge, type Outcome } from './gates';

	let original = $state<HTMLCanvasElement>();
	let copy = $state<HTMLCanvasElement>();
	let view = $state<HTMLElement>();
	let quality = $state(78);
	let split = $state(50);
	let sizes = $state<{ before: number; after: number }>();
	let outcome = $state.raw<Outcome>();
	let problem = $state('');
	let dropping = $state(false);
	let run = 0;
	let timer: ReturnType<typeof setTimeout>;

	const kilobytes = (bytes: number) => `${Math.round(bytes / 1024)} KB`;
	const share = $derived(sizes ? Math.max(24, Math.min(100, (sizes.after / sizes.before) * 100)) : 100);

	const context = (canvas: HTMLCanvasElement) => canvas.getContext('2d', { willReadFrequently: true })!;
	const jpeg = (canvas: HTMLCanvasElement, amount: number) =>
		new Promise<Blob>((resolve, reject) =>
			canvas.toBlob(
				(blob) => (blob ? resolve(blob) : reject(new Error('Encode failed'))),
				'image/jpeg',
				amount
			)
		);

	/** Encodes for real, decodes the result and measures it against the original. */
	async function encode() {
		if (!original || !copy) return;
		const mine = ++run;
		const [before, after] = await Promise.all([jpeg(original, 0.97), jpeg(original, quality / 100)]);
		const decoded = await createImageBitmap(after);
		if (mine !== run) return; // The slider has moved on.
		context(copy).drawImage(decoded, 0, 0);
		decoded.close();
		const pixels = (canvas: HTMLCanvasElement) => context(canvas).getImageData(0, 0, width, height).data;
		sizes = { before: before.size, after: after.size };
		outcome = judge(before.size, after.size, psnr(pixels(original), pixels(copy)), passMark);
	}
	function later() {
		clearTimeout(timer);
		timer = setTimeout(encode, 60);
	}

	async function use(file: File | undefined) {
		if (!file || !original) return;
		problem = '';
		try {
			const picture = await createImageBitmap(file);
			const scale = Math.max(width / picture.width, height / picture.height);
			const w = picture.width * scale;
			const h = picture.height * scale;
			const ctx = context(original);
			ctx.fillStyle = '#0e0e10';
			ctx.fillRect(0, 0, width, height);
			ctx.drawImage(picture, (width - w) / 2, (height - h) / 2, w, h);
			picture.close();
			await encode();
		} catch {
			problem = 'That picture wouldn’t open. Try a JPEG or PNG.';
		}
	}

	const place = (percent: number) => (split = Math.max(2, Math.min(98, percent)));
	function drag(event: PointerEvent) {
		if (!view || (event.type === 'pointermove' && !event.buttons)) return;
		if (event.type === 'pointerdown') view.setPointerCapture(event.pointerId);
		const box = view.getBoundingClientRect();
		place(((event.clientX - box.left) / box.width) * 100);
	}
	function nudge(event: KeyboardEvent) {
		const step = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4, Home: -100, End: 100 }[event.key];
		if (!step) return;
		event.preventDefault();
		place(split + step);
	}

	onMount(() => {
		if (original) paintCoast(context(original));
		encode();
		return () => clearTimeout(timer);
	});
</script>

<svelte:head>
	<!-- Hide the empty interactive bench only when JavaScript is off, with no flash when it is on. -->
	{@html '<noscript><style>.bench,.own{display:none!important}</style></noscript>'}
</svelte:head>

<noscript>
	<figure class="still">
		<img
			src="{base}/media/optimisarr/coast.webp"
			alt="Sunset over a rocky coast with a small lit cottage"
			{width}
			{height}
		/>
		<figcaption class="muted">
			Turn on JavaScript to re-encode a picture right here and watch it pass or fail each check.
		</figcaption>
	</figure>
</noscript>

<div class="bench">
	<!-- The handle inside is the keyboard control. This makes the whole picture draggable. -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="view"
		class:dropping
		bind:this={view}
		style:--split="{split}%"
		onpointerdown={drag}
		onpointermove={drag}
		ondragover={(event) => {
			event.preventDefault();
			dropping = true;
		}}
		ondragleave={() => (dropping = false)}
		ondrop={(event) => {
			event.preventDefault();
			dropping = false;
			use(event.dataTransfer?.files[0]);
		}}
	>
		<canvas bind:this={original} {width} {height} aria-hidden="true"></canvas>
		<canvas class="copy" bind:this={copy} {width} {height} aria-hidden="true"></canvas>
		<div
			class="line"
			role="slider"
			tabindex="0"
			aria-label="Compare the original with the smaller copy"
			aria-valuemin="0"
			aria-valuemax="100"
			aria-valuenow={Math.round(split)}
			aria-valuetext="{Math.round(split)}% original"
			onkeydown={nudge}
		></div>
		<span class="caption">Original</span>
		<span class="caption right">Smaller copy</span>
	</div>
	<div class="panel controls">
		<div>
			<label for="quality"><span>Quality</span><output for="quality">{quality}</output></label>
			<input id="quality" type="range" min="4" max="96" bind:value={quality} oninput={later} />
		</div>
		<div class="bars" aria-hidden="true">
			<div>{sizes ? kilobytes(sizes.before) : '…'}</div>
			<div style:width="{share}%">{sizes ? kilobytes(sizes.after) : '…'}</div>
		</div>
		{#if outcome}
			<ul>
				{#each outcome.gates as gate (gate.name)}
					<li class:no={!gate.pass}>
						<svg viewBox="0 0 24 24" role="img" aria-label={gate.pass ? 'Pass' : 'Fail'}>
							<path d={gate.pass ? 'm5 13 4 4L19 7' : 'M6 6l12 12M18 6 6 18'} />
						</svg>
						<span>{gate.name}</span>
						<span>{gate.value}</span>
					</li>
				{/each}
			</ul>
		{/if}
		<div class="verdict" class:no={outcome && !outcome.pass} aria-live="polite">
			<b>{outcome?.title ?? 'Squeezing…'}</b>
			<span class="muted">{outcome?.reason ?? ''}</span>
		</div>
	</div>
</div>
<div class="own">
	<label class="btn quiet">
		Use your own picture
		<input
			class="sr-only"
			type="file"
			accept="image/*"
			onchange={(event) => {
				use(event.currentTarget.files?.[0]);
				event.currentTarget.value = '';
			}}
		/>
	</label>
	<p class={problem ? 'problem' : 'muted'} role="status">
		{#if problem}
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path
					d="M12 9v4m0 4h.01M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"
				/>
			</svg>
			<span>{problem}</span>
		{:else}
			It stays in your browser. Drag the line to compare.
		{/if}
	</p>
</div>

<style>
	.bench {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 320px;
		gap: 18px;
		margin-top: 26px;
	}
	.view {
		position: relative;
		overflow: hidden;
		border-radius: 16px;
		background: #0e0e10;
		aspect-ratio: 16 / 9;
		cursor: ew-resize;
		touch-action: pan-y;
		user-select: none;
	}
	.view.dropping {
		box-shadow: 0 0 0 4px var(--good);
	}
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	.copy {
		clip-path: inset(0 0 0 var(--split));
	}
	.line {
		position: absolute;
		inset: 0 auto 0 var(--split);
		width: 3px;
		margin-left: -1.5px;
		background: #fff;
	}
	.line:focus-visible {
		outline: 0;
	}
	.line::after {
		content: '';
		position: absolute;
		top: 50%;
		left: 50%;
		width: 44px;
		height: 44px;
		margin: -22px;
		border-radius: 50%;
		background: #fff;
		box-shadow: 0 2px 12px #0008;
	}
	.line:focus-visible::after {
		box-shadow: 0 0 0 4px #7a4bd0;
	}
	.line::before {
		content: '';
		position: absolute;
		z-index: 1;
		top: 50%;
		left: 50%;
		width: 14px;
		height: 14px;
		margin: -7px;
		background: linear-gradient(90deg, #17171a 3px, transparent 3px 11px, #17171a 11px);
	}
	.caption {
		position: absolute;
		bottom: 12px;
		left: 12px;
		padding: 4px 10px;
		border-radius: 6px;
		background: #17171ad9;
		font-size: 14px;
		pointer-events: none;
	}
	.caption.right {
		right: 12px;
		left: auto;
	}

	.controls {
		display: flex;
		flex-direction: column;
		gap: 18px;
	}
	.controls label {
		display: flex;
		justify-content: space-between;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	input[type='range'] {
		width: 100%;
		height: 44px;
		margin: 0;
		background: none;
		appearance: none;
	}
	input[type='range']::-webkit-slider-runnable-track {
		height: 8px;
		border-radius: 9px;
		background: var(--glow);
	}
	input[type='range']::-moz-range-track {
		height: 8px;
		border-radius: 9px;
		background: var(--glow);
	}
	input[type='range']::-webkit-slider-thumb {
		width: 26px;
		height: 26px;
		margin-top: -9px;
		border: 0;
		border-radius: 50%;
		background: #fff;
		appearance: none;
	}
	input[type='range']::-moz-range-thumb {
		width: 26px;
		height: 26px;
		border: 0;
		border-radius: 50%;
		background: #fff;
	}
	.bars {
		display: grid;
		gap: 8px;
	}
	.bars div {
		display: flex;
		align-items: center;
		height: 34px;
		padding-left: 10px;
		border-radius: 7px;
		background: #93909b;
		color: var(--ground);
		font-size: 14px;
		font-weight: 600;
		white-space: nowrap;
		transition: width 0.3s;
	}
	.bars div + div {
		background: var(--glow);
	}
	ul {
		display: grid;
		gap: 8px;
		font-size: 15px;
		font-variant-numeric: tabular-nums;
	}
	li {
		display: grid;
		grid-template-columns: 22px 1fr auto;
		gap: 8px;
		align-items: center;
	}
	svg {
		width: 20px;
		height: 20px;
		fill: none;
		stroke: var(--good);
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 2.6;
	}
	.no svg {
		stroke: var(--bad);
	}
	.verdict {
		min-height: 90px;
		margin-top: auto;
		padding-top: 16px;
		border-top: 1px solid var(--line);
	}
	.verdict b {
		display: block;
		font-size: 21px;
		font-weight: 600;
		line-height: 1.25;
	}
	.verdict.no b {
		color: var(--bad);
	}
	.own {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 10px 14px;
		margin-top: 14px;
	}
	.own label {
		cursor: pointer;
	}
	.own label:focus-within {
		outline: 3px solid currentColor;
		outline-offset: 3px;
	}
	.problem {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 8px 12px;
		border-left: 3px solid var(--bad);
		border-radius: 8px;
		background: #2b2319;
		color: var(--bad);
		font-weight: 600;
	}
	.problem svg {
		flex: none;
		stroke: var(--bad);
	}
	.still {
		margin-top: 26px;
	}
	.still img {
		width: 100%;
		border: 1px solid var(--line);
		border-radius: 16px;
	}
	.still figcaption {
		margin-top: 12px;
	}

	@media (max-width: 1080px) {
		.bench {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
