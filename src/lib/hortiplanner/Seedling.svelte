<script lang="ts">
	/** A coneflower at one of five stages, drawn in a 40 by 46 cell. */
	let { growth, cell }: { growth: number; cell: number } = $props();

	// No two plants stand quite alike. Fixed per cell, so nothing twitches.
	const lean = $derived((((cell * 37) % 11) - 5) * 0.9);
	const size = $derived(0.92 + ((cell * 23) % 9) / 50);

	const stems = ['', 'M20 46V33', 'M20 46V25', 'M20 46V17', 'M20 46V13'];
	const stemColours = ['', '#a6c46e', '#7ba454', '#5e8a44', '#5e8a44'];
	// x, y, length, turn, colour
	const leaves: [number, number, number, string][][] = [
		[],
		[
			[34, 9, -35, '#a6cf62'],
			[34, 9, 215, '#8fbd52']
		],
		[
			[38, 13, -25, '#6fa34a'],
			[38, 13, 205, '#5f9440'],
			[28, 12, -50, '#8cc05c'],
			[28, 12, 230, '#7ab04e']
		],
		[
			[40, 18, -15, '#4f8a3c'],
			[40, 18, 195, '#457c35'],
			[30, 17, -38, '#6aa84c'],
			[30, 17, 218, '#5c9a42'],
			[20, 13, -62, '#86bf5e'],
			[20, 13, 242, '#78b152']
		],
		[
			[42, 18, -18, '#4f8a3c'],
			[42, 18, 198, '#457c35'],
			[32, 15, -35, '#6aa84c'],
			[32, 15, 215, '#5c9a42']
		]
	];
	const leaf = (l: number) =>
		`M0 0C${l * 0.5} ${-l * 0.42} ${l} ${-l * 0.2} ${l * 1.1} 0C${l} ${l * 0.2} ${l * 0.5} ${l * 0.42} 0 0`;
	const petals = Array.from({ length: 11 }, (_, i) => {
		const angle = (i / 11) * Math.PI * 2;
		return { x: 20 + Math.cos(angle) * 10.5, y: 13 + Math.sin(angle) * 7, turn: (angle * 180) / Math.PI };
	});
</script>

<svg viewBox="0 0 40 46" aria-hidden="true" style:animation-delay="{(cell % 10) * 18}ms">
	{#if growth === 0}
		<circle cx={20 + lean} cy="38" r="2.4" fill="#b99a74" />
	{:else}
		<g transform="translate(20 46) rotate({lean}) scale({size}) translate(-20 -46)">
			<path d={stems[growth]} stroke={stemColours[growth]} stroke-width={growth === 1 ? 2 : 2.7} />
			{#each leaves[growth] as [y, length, turn, colour] (`${y} ${turn}`)}
				<path transform="translate(20 {y}) rotate({turn})" d={leaf(length)} fill={colour} />
			{/each}
			{#if growth === 4}
				{#each petals as petal, i (petal.turn)}
					<ellipse
						cx={petal.x}
						cy={petal.y}
						rx="5.9"
						ry="2.8"
						transform="rotate({petal.turn} {petal.x} {petal.y})"
						fill={i % 2 ? '#e07aa8' : '#c9588c'}
					/>
				{/each}
				<ellipse cx="20" cy="11" rx="5" ry="4.5" fill="#b5562a" />
			{/if}
		</g>
	{/if}
</svg>

<style>
	svg {
		width: 100%;
		height: 100%;
		transform-origin: 50% 100%;
		animation: up 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.2) backwards;
	}

	@keyframes up {
		from {
			transform: scale(0.4);
		}
	}
</style>
