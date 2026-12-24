<script lang="ts">
	import { base } from '$app/paths';
	import Seo from '$lib/Seo.svelte';
	import { breadcrumb } from '$lib/structured';
	import { day } from '$lib/yawamf/birds';
	import { feederNow } from '$lib/yawamf/live.svelte';

	const feeder = feederNow();
	const most = $derived(feeder.visitors[0]?.month ?? 1);
	let chosen = $state('Erithacus rubecula');
	const bird = $derived(feeder.visitors.find((v) => v.scientific === chosen) ?? feeder.visitors[0]);
	let card = $state<HTMLElement>();

	const photo = (file: string) => `${base}/media/yawamf/birds/${file}.webp`;
	const thumb = (file: string) => `${base}/media/yawamf/birds/thumbs/${file}.webp`;
	function choose(scientific: string) {
		chosen = scientific;
		if (matchMedia('(max-width: 800px)').matches) card?.scrollIntoView({ block: 'nearest' });
	}
</script>

<Seo
	title="The birds at this feeder this month | YA-WAMF"
	description="Every species YA-WAMF has named at one garden feeder in the past month, with photos and live counts."
	theme="#ffd93b"
	icon="yawamf"
	card="yawamf"
	cardAlt="A robin at a garden feeder, boxed and labelled European robin, 99.7%"
	structured={[breadcrumb('yawamf', 'YA-WAMF', '/yawamf/visitors/')]}
/>

<div class="wrap sheet">
	<h1>The regulars</h1>
	<p class="lead">
		Sightings in {feeder.period}. One visit can count more than once. Choose a bird to meet it.
	</p>
	<div class="visitors">
		<div class="card" class:has-photo={Boolean(bird?.photo)} bind:this={card} aria-live="polite">
			{#if bird}
				{#if bird.photo}
					{#key bird.photo}
						<img src={photo(bird.photo)} alt="{bird.name} at the feeder" width="700" height="700" />
					{/key}
				{/if}
				<div>
					<h2>{bird.name}</h2>
					<p><i>{bird.scientific}</i></p>
					{#if bird.note}<p>{bird.note}</p>{/if}
					<p>
						<b>{bird.month.toLocaleString('en-GB')} {bird.month === 1 ? 'sighting' : 'sightings'}</b>, last
						seen {day(bird.lastSeen)}
					</p>
				</div>
			{/if}
		</div>
		<ul>
			{#each feeder.visitors as visitor (visitor.scientific)}
				<li>
					<button type="button" aria-pressed={visitor === bird} onclick={() => choose(visitor.scientific)}>
						{#if visitor.photo}
							<img src={thumb(visitor.photo)} alt="" width="64" height="64" loading="lazy" />
						{:else}
							<span class="blank" aria-hidden="true">?</span>
						{/if}
						<b>{visitor.name}</b>
						<span class="bar" style:width="{(visitor.month / most) * 100}%"></span>
						<span class="number">{visitor.month}<span class="sr-only"> sightings</span></span>
					</button>
				</li>
			{/each}
		</ul>
	</div>
</div>

<style>
	.visitors {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: clamp(24px, 4vw, 64px);
		align-items: start;
		margin-top: 32px;
	}
	.card {
		position: sticky;
		top: 20px;
		overflow: hidden;
		border-radius: 24px;
		background: #fff;
	}
	.card img {
		width: 100%;
		aspect-ratio: 1.15;
		object-fit: cover;
		animation: arrive 0.35s;
	}
	.card div {
		padding: 20px 24px 26px;
	}
	.card p {
		margin-top: 6px;
	}
	li + li {
		margin-top: 4px;
	}
	button {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr) 62px;
		gap: 4px 16px;
		align-items: center;
		width: 100%;
		padding: 8px;
		border-radius: 16px;
		text-align: left;
	}
	button:hover {
		background: var(--pale);
	}
	button[aria-pressed='true'] {
		background: #fff;
	}
	button img,
	.blank {
		grid-row: 1 / 3;
		width: 64px;
		height: 64px;
		border-radius: 12px;
		object-fit: cover;
	}
	.blank {
		display: grid;
		place-items: center;
		background: var(--pale);
		font: 700 28px var(--round);
	}
	button b {
		align-self: end;
	}
	.bar {
		align-self: start;
		min-width: 4px;
		height: 16px;
		border-radius: 4px;
		background: var(--navy);
		transition: width 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.number {
		grid-row: 1 / 3;
		grid-column: 3;
		font: 700 24px var(--round);
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	@keyframes arrive {
		from {
			opacity: 0;
			transform: scale(1.04);
		}
	}

	@media (max-width: 800px) {
		.visitors {
			grid-template-columns: minmax(0, 1fr);
		}
		.card {
			position: static;
		}
		.card.has-photo {
			display: grid;
			grid-template-columns: 42% 1fr;
		}
		.card img {
			height: 100%;
			aspect-ratio: auto;
		}
		.card div {
			padding: 14px 16px;
		}
	}
</style>
