<script lang="ts">
	import { onMount } from 'svelte';
	import { base } from '$app/paths';
	import { crops, jobs, months, phaseNames } from '$lib/hortiplanner/year';
	import Seo from '$lib/Seo.svelte';
	import { breadcrumb } from '$lib/structured';

	const media = `${base}/media/hortiplanner`;
	const scenes = [
		{
			file: 'winter',
			caption: 'Early light over the ground while the benches are quiet.',
			alt: 'Pink sunrise light over frosted nursery pasture and timber fencing'
		},
		{
			file: 'bench',
			caption: 'Glasshouse benches filling up with trays of young plants.',
			alt: 'Glasshouse benches lined with trays of young plants growing on under glass'
		},
		{
			file: 'summer',
			caption: 'Full colour outside the glasshouses at the height of the season.',
			alt: 'Golden rudbeckias and pink cosmos flowering outside the nursery glasshouses'
		},
		{
			file: 'autumn',
			caption: 'Late dahlias holding colour while next year’s seed is sorted.',
			alt: 'A bright magenta and gold dahlia in late-season bloom'
		}
	];

	let month = $state(new Date().getMonth());
	onMount(() => (month = new Date().getMonth()));
	const scene = $derived(scenes[Math.floor(((month + 1) % 12) / 3)]);

	let buttons = $state<HTMLElement>();
	function move(event: KeyboardEvent) {
		const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -6, ArrowDown: 6 }[event.key];
		if (!step) return;
		event.preventDefault();
		month = (month + step + 12) % 12;
		(buttons?.children[month] as HTMLElement | undefined)?.focus();
	}
</script>

<Seo
	title="The nursery year, month by month | Hortiplanner"
	description="Pick a month to see what a small UK nursery is sowing, growing on and selling, and which jobs Hortiplanner records."
	theme="#2b4a3a"
	icon="hortiplanner"
	card="hortiplanner"
	cardAlt="A tray of seedlings beside an open ledger"
	structured={[breadcrumb('hortiplanner', 'Hortiplanner', '/hortiplanner/year/')]}
/>

<div class="leaf">
	<h1>What’s on the bench this month?</h1>
	<!-- Arrow keys are a shortcut; every month is also a plain button. -->
	<div class="months" role="toolbar" aria-label="Month" tabindex="-1" bind:this={buttons} onkeydown={move}>
		{#each months as name, i (name)}
			<button type="button" aria-label={name} aria-pressed={i === month} onclick={() => (month = i)}>
				{name.slice(0, 3)}
			</button>
		{/each}
	</div>
	<div aria-live="polite">
		<h2>{months[month]}</h2>
		<ul>
			{#each jobs[month] as job (job.title)}
				<li>
					<h3>{job.title}</h3>
					<p>{job.text}</p>
				</li>
			{/each}
		</ul>
		<figure class="season">
			<img
				src="{media}/{scene.file}.webp"
				width="800"
				height="600"
				decoding="async"
				alt={scene.alt}
			/>
			<figcaption>{scene.caption}</figcaption>
		</figure>
	</div>
</div>

<div class="leaf">
	<h2 class="sr-only">What each crop is doing</h2>
	<div class="key" aria-hidden="true">
		<span><i class="sow"></i>Sow or take cuttings</span>
		<span><i class="grow"></i>Grow on</span>
		<span><i class="sell"></i>Sell</span>
	</div>
	<div class="ticks" aria-hidden="true">
		{#each months as name, i (name)}
			<span class:now={i === month}>{name[0]}</span>
		{/each}
	</div>
	<ul class="crops">
		{#each crops as crop (crop.name)}
			<li>
				<p><b>{crop.name}</b><span>{phaseNames[crop.year[month]]}</span></p>
				<div class="bar" aria-hidden="true">
					{#each crop.year as phase, i (i)}<i class={phase}></i>{/each}
					<u style:left="{(month * 100) / 12}%"></u>
				</div>
			</li>
		{/each}
	</ul>
	<p class="note">Typical timings for a small UK nursery. Yours will depend on heat, weather and variety.</p>
</div>

<style>
	.months {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 6px;
		margin-top: 22px;
	}
	.months button {
		min-height: 54px;
		border-radius: 8px;
		background: #ecebdc;
		font-weight: 600;
	}
	.months button:hover {
		background: #dedecb;
	}
	.months button[aria-pressed='true'] {
		background: var(--ink);
		color: #fff;
	}
	h2 {
		margin-top: 34px;
	}
	ul {
		display: grid;
		gap: 16px;
		margin-top: 16px;
	}
	li {
		padding-bottom: 14px;
		border-bottom: 1px solid var(--line);
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 18px;
		margin-top: 6px;
		font-size: 16px;
	}
	.key i {
		display: inline-block;
		width: 14px;
		height: 14px;
		margin-right: 6px;
		border-radius: 3px;
	}
	.ticks {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		margin-top: 22px;
		color: var(--faded);
		font-size: 13px;
		font-weight: 600;
		text-align: center;
	}
	.ticks .now {
		color: var(--ink);
	}
	.crops {
		gap: 18px;
		margin-top: 8px;
	}
	.crops li {
		padding: 0;
		border: 0;
	}
	.crops p {
		display: flex;
		justify-content: space-between;
		gap: 10px;
	}
	.crops p span {
		color: var(--faded);
	}
	.bar {
		position: relative;
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		height: 34px;
		margin-top: 5px;
		overflow: hidden;
		border-radius: 5px;
		background: #ecebdc;
	}
	.bar u {
		position: absolute;
		top: 0;
		bottom: 0;
		width: calc(100% / 12);
		border-radius: 4px;
		box-shadow: inset 0 0 0 3px var(--ink);
		transition: left 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.sow {
		background: var(--sow);
	}
	.grow {
		background: var(--grow);
	}
	.sell {
		background: var(--sell);
	}
	.season {
		margin-top: 26px;
	}
	.season img {
		width: 100%;
		aspect-ratio: 4 / 3;
		border: 1px solid var(--line);
		border-radius: 10px;
		object-fit: cover;
	}
	.season figcaption {
		margin-top: 8px;
		color: var(--faded);
		font-size: 15px;
	}
</style>
