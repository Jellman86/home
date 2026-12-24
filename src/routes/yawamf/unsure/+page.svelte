<script lang="ts">
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { crossfade, scale } from 'svelte/transition';
	import { base } from '$app/paths';
	import Seo from '$lib/Seo.svelte';
	import { breadcrumb } from '$lib/structured';
	import { scored, sortByScore, standardScore, type Scored } from '$lib/yawamf/scores';

	let needed = $state(94);
	const piles = $derived(sortByScore(scored, needed));
	const duration = $derived(prefersReducedMotion.current ? 0 : 380);
	const thumb = (file: string) => `${base}/media/yawamf/birds/thumbs/${file}.webp`;
	let summary = $state('');
	// Wait until the slider pauses so screen readers aren't spammed while dragging.
	$effect(() => {
		const waiting = piles.waiting.length;
		const named = piles.named.length;
		const score = needed;
		const timer = setTimeout(() => {
			summary = `${waiting} waiting, ${named} named at ${score}%.`;
		}, 350);
		return () => clearTimeout(timer);
	});
	// A photo flies from one pile to the other rather than vanishing.
	const [send, receive] = crossfade({
		duration: () => (prefersReducedMotion.current ? 0 : 380),
		easing: cubicOut,
		fallback: (node) => scale(node, { duration: prefersReducedMotion.current ? 0 : 200, start: 0.85 })
	});
</script>

<Seo
	title="When it isn’t sure, it asks | YA-WAMF"
	description="Every guess gets a score. Move the slider and watch real feeder photos go from named to waiting for you."
	theme="#ffd93b"
	icon="yawamf"
	card="yawamf"
	cardAlt="A robin at a garden feeder, boxed and labelled European robin, 99.7%"
	structured={[breadcrumb('yawamf', 'YA-WAMF', '/yawamf/unsure/')]}
/>

{#snippet pile(photos: Scored[], sure: boolean)}
	<ul>
		{#each photos as photo (photo.photo)}
			<li in:receive={{ key: photo.photo }} out:send={{ key: photo.photo }} animate:flip={{ duration }}>
				<img src={thumb(photo.photo)} alt="" width="112" height="112" />
				<span>
					<b>{photo.name}{sure ? '' : '?'}</b>
					{photo.score}% sure
				</span>
			</li>
		{/each}
	</ul>
{/snippet}

<div class="wrap sheet">
	<h1>When it isn’t sure, it asks</h1>
	<p class="lead">Every guess gets a score. You choose how high it must be before a bird gets its name.</p>
	<div class="dial">
		<output for="score">{needed}%</output>
		<label for="score">Only name a bird when the score is at least this</label>
		<div class="track">
			<input id="score" type="range" min="60" max="100" bind:value={needed} aria-valuetext="{needed}%" />
			<button type="button" onclick={() => (needed = standardScore)} disabled={needed === standardScore}>
				Standard, {standardScore}%
			</button>
		</div>
		<span class="sr-only" role="status" aria-live="polite">{summary}</span>
	</div>
	<div class="piles">
		<section class="ask">
			<h2>Needs your call</h2>
			<p>
				{#if piles.waiting.length}
					{piles.waiting.length}
					{piles.waiting.length === 1 ? 'photo is' : 'photos are'} waiting for you to confirm or correct.
				{:else}
					Nothing is waiting for you.
				{/if}
			</p>
			{@render pile(piles.waiting, false)}
		</section>
		<section>
			<h2>Named</h2>
			<p>{piles.named.length} saved under their species.</p>
			{@render pile(piles.named, true)}
		</section>
	</div>
	<p class="lead">
		These are real photos and scores. Set it higher and you’ll check more birds yourself. Set it lower and a
		few more wrong names may slip through.
	</p>
</div>

<style>
	.dial {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		gap: 6px 28px;
		align-items: center;
		margin-top: 28px;
		padding: 22px 28px;
		border-radius: 24px;
		background: var(--navy);
		color: #fff;
	}
	output {
		grid-row: 1 / 3;
		min-width: 2.3ch;
		color: var(--yellow);
		font: 700 58px/1 var(--round);
		font-variant-numeric: tabular-nums;
	}
	label {
		font-weight: 600;
	}
	.track {
		display: flex;
		gap: 20px;
		align-items: center;
	}
	.track button {
		flex: none;
		min-height: 44px;
		padding: 0 16px;
		border-radius: 99px;
		box-shadow: inset 0 0 0 2px #7f91a6;
		font-size: 15px;
		font-weight: 600;
	}
	.track button:disabled {
		cursor: default;
		opacity: 0.55;
	}
	input {
		width: 100%;
		height: 44px;
		margin: 0;
		background: none;
		appearance: none;
	}
	input::-webkit-slider-runnable-track {
		height: 12px;
		border-radius: 9px;
		background: #5b7390;
	}
	input::-moz-range-track {
		height: 12px;
		border-radius: 9px;
		background: #5b7390;
	}
	input::-webkit-slider-thumb {
		width: 32px;
		height: 32px;
		margin-top: -10px;
		border: 0;
		border-radius: 50%;
		background: var(--yellow);
		appearance: none;
	}
	input::-moz-range-thumb {
		width: 32px;
		height: 32px;
		border: 0;
		border-radius: 50%;
		background: var(--yellow);
	}

	.piles {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 18px;
		margin-top: 18px;
	}
	section {
		min-height: 330px;
		padding: 22px;
		border-radius: 24px;
		background: #fff;
	}
	.ask {
		background: #f3b71c;
	}
	section p {
		margin-top: 4px;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
		gap: 12px;
		margin-top: 18px;
	}
	li {
		font-size: 15px;
		line-height: 1.25;
	}
	li img {
		width: 100%;
		margin-bottom: 6px;
		border-radius: 12px;
		aspect-ratio: 1;
		object-fit: cover;
	}
	li b {
		display: block;
	}

	@media (max-width: 800px) {
		.dial {
			gap: 4px 16px;
			padding: 18px;
		}
		output {
			grid-row: auto;
			font-size: 44px;
		}
		.track {
			grid-column: 1 / 3;
		}
		.piles {
			gap: 8px;
		}
		section {
			padding: 14px 10px;
			border-radius: 18px;
		}
		section h2 {
			font-size: 24px;
		}
		section p {
			font-size: 15px;
			line-height: 1.35;
		}
		ul {
			grid-template-columns: 1fr;
			gap: 8px;
			margin-top: 14px;
		}
		li {
			display: grid;
			grid-template-columns: 44px minmax(0, 1fr);
			gap: 0 8px;
			align-items: center;
			font-size: 13px;
			line-height: 1.25;
		}
		li img {
			width: 44px;
			height: 44px;
			margin-bottom: 0;
			border-radius: 9px;
		}
		li b {
			font-size: 14px;
		}
	}
</style>
