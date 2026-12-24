<script lang="ts">
	import { cubicInOut } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { crossfade, fade } from 'svelte/transition';
	import Seo from '$lib/Seo.svelte';
	import { journeys, type Path, type Place, type Step } from '$lib/optimisarr/journey';
	import { breadcrumb } from '$lib/structured';

	const bays: { place: Place; name: string; about: string }[] = [
		{ place: 'library', name: 'Library', about: 'What Plex or Jellyfin sees' },
		{ place: 'work', name: 'Work', about: 'Copies being made' },
		{ place: 'quarantine', name: 'Quarantine', about: 'Originals you can bring back' }
	];
	let path = $state<Path>('passes');
	let at = $state(0);
	const steps = $derived<Step[]>(journeys[path]);
	const step = $derived(steps[at]);
	const last = $derived(at === steps.length - 1);

	const time = (ms: number) => (prefersReducedMotion.current ? 0 : ms);
	const [send, receive] = crossfade({
		duration: () => time(520),
		easing: cubicInOut,
		fallback: (node) => fade(node, { duration: time(250) })
	});

	function follow(next: Path) {
		path = next;
		at = next === 'fails' ? 2 : 0;
	}
</script>

<Seo
	title="Follow a file through Optimisarr | Encode, check, replace"
	description="Step through what happens to one 19 GB film: encoded, checked, set aside and swapped. See what happens when a check fails."
	theme="#17171a"
	icon="optimisarr"
	card="optimisarr"
	cardAlt="A picture split down the middle, original on one side and smaller copy on the other"
	structured={[breadcrumb('optimisarr', 'Optimisarr', '/optimisarr/journey/')]}
/>

<h1>Follow one film through</h1>
<p class="lead">Three folders, one 19 GB film. Step through and watch where the original goes.</p>
<div class="pick" role="group" aria-label="Choose what happens">
	<button type="button" aria-pressed={path === 'passes'} onclick={() => follow('passes')}>It passes</button>
	<button type="button" aria-pressed={path === 'fails'} onclick={() => follow('fails')}>A check fails</button>
</div>

<ol class="trail">
	{#each steps as item, i (item.name)}
		<li class:done={i <= at}>
			<button type="button" aria-current={i === at ? 'step' : undefined} onclick={() => (at = i)}>
				<span>{item.name}</span>
			</button>
		</li>
	{/each}
</ol>

<div class="stage">
	<div class="bays">
		{#each bays as bay (bay.place)}
			{@const files = step.files.filter((file) => file.in === bay.place)}
			<section>
				<h2>{bay.name}</h2>
				<p>{bay.about}</p>
				<div class="shelf">
					<span class="empty" class:occupied={files.length > 0} aria-hidden={files.length > 0}> Empty </span>
					{#each files as file (file.id)}
						<div
							class="file {file.id}"
							class:bad={file.bad}
							in:receive={{ key: file.id }}
							out:send={{ key: file.id }}
						>
							<i></i>
							{#if file.busy}<u></u>{/if}
							<div><b>Silver Canopy.mkv</b>{file.note}</div>
						</div>
					{/each}
				</div>
			</section>
		{/each}
	</div>
	<div>
		<div class="say" aria-live="polite">
			<p class="step-label">Step {at + 1} of {steps.length}: {step.name}</p>
			<h2>{step.title}</h2>
			<p>{step.text}</p>
		</div>
		<div class="row">
			<button class="btn" type="button" onclick={() => (at = last ? 0 : at + 1)}>
				{last ? 'Start again' : 'Next step'}
			</button>
			<button class="btn quiet" type="button" disabled={at === 0} onclick={() => (at -= 1)}>Back</button>
		</div>
	</div>
</div>

<style>
	.trail {
		display: flex;
		gap: 4px;
		margin-top: 28px;
	}
	.trail li {
		flex: 1;
	}
	.trail button {
		width: 100%;
		min-height: 48px;
		padding: 12px 0 0;
		border-top: 4px solid var(--line);
		color: var(--muted);
		font-size: 14px;
		text-align: left;
		vertical-align: top;
	}
	.trail .done button {
		border-image: var(--glow) 1;
		color: #fff;
	}
	.trail [aria-current] {
		font-weight: 600;
	}

	.bays {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 14px;
		margin-top: 20px;
	}
	section {
		padding: 16px;
		border-radius: 14px;
		background: #111113;
	}
	section h2 {
		font-size: 19px;
	}
	section p {
		color: var(--muted);
		font-size: 14px;
	}
	.shelf {
		display: grid;
		margin-top: 16px;
	}
	.shelf > * {
		grid-area: 1 / 1;
	}
	.empty {
		display: grid;
		place-items: center;
		min-height: 128px;
		border-radius: 10px;
		box-shadow: inset 0 0 0 2px var(--line);
		color: var(--muted);
		font-size: 15px;
		visibility: visible;
		transition:
			opacity 0.18s 0.18s,
			visibility 0s 0.18s;
	}
	.empty.occupied {
		visibility: hidden;
		opacity: 0;
		transition: none;
	}
	.file {
		z-index: 1;
		overflow: hidden;
		border-radius: 10px;
		background: #2b2b31;
	}
	.file i {
		display: block;
		height: 44px;
		background: linear-gradient(#416a80, #17394a);
	}
	.file.copy i {
		background: var(--glow);
	}
	.file.bad i {
		background: repeating-linear-gradient(-45deg, var(--bad) 0 10px, #3c2a10 10px 20px);
	}
	.file div {
		min-height: 84px;
		padding: 12px;
		font-size: 15px;
		line-height: 1.35;
	}
	.file b {
		display: block;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.file.bad div {
		color: var(--bad);
	}
	.file u {
		display: block;
		height: 5px;
		background: linear-gradient(var(--text) 0 0) 0 / 68% 100% no-repeat #17171a;
		animation: fill 1.4s cubic-bezier(0.3, 0, 0.2, 1);
	}
	.say {
		min-height: 118px;
		max-width: 64ch;
		margin-top: 22px;
	}
	.step-label {
		display: none;
	}
	.say p:not(.step-label) {
		margin-top: 6px;
		color: var(--muted);
		font-size: 17px;
	}

	@keyframes fill {
		from {
			background-size: 0 100%;
		}
	}

	@media (max-width: 800px) {
		.stage {
			display: flex;
			flex-direction: column-reverse;
		}

		.trail button {
			min-height: 30px;
		}

		.trail button span {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		.bays {
			grid-template-columns: 1fr;
			gap: 10px;
		}
		section {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
			gap: 0 14px;
			align-items: center;
		}
		section h2 {
			align-self: end;
		}
		section p {
			align-self: start;
		}
		.shelf {
			grid-row: 1 / 3;
			grid-column: 2;
			margin: 0;
		}
		.empty {
			min-height: 90px;
		}
		.file i {
			height: 18px;
		}
		.file div {
			min-height: 72px;
			padding: 10px 12px;
		}
		.say {
			min-height: 168px;
			margin-top: 10px;
		}
		.step-label {
			display: block;
			margin-bottom: 6px;
			color: var(--good);
			font-size: 14px;
			font-weight: 600;
		}
		.say p:not(.step-label) {
			font-size: 16px;
		}
	}
</style>
