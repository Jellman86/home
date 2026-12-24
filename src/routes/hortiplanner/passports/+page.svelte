<script lang="ts">
	import { base } from '$app/paths';
	import Seo from '$lib/Seo.svelte';
	import { repositories } from '$lib/site';
	import { breadcrumb } from '$lib/structured';

	const guide = `${repositories.hortiplanner}/blob/main/docs/usage/plant-passports.md`;
	const parts = [
		{
			letter: 'A',
			value: 'Echinacea purpurea',
			name: 'The botanical name',
			text: 'It comes from the plant’s page. If you only know the genus you can start with that and make it exact later.'
		},
		{
			letter: 'B',
			value: 'GB-00000',
			name: 'Your registration number',
			text: 'You enter it once in Settings. Hortiplanner warns you when your authorisation is due for renewal.'
		},
		{
			letter: 'C',
			value: 'C000012',
			name: 'The traceability code',
			text: 'This is the tray’s own code, so any plant can be followed back to its seed, supplier or mother plant.'
		},
		{
			letter: 'D',
			value: 'GB',
			name: 'The country of origin',
			text: 'Worked out from where the batch came from and how long it has been growing here.'
		}
	];
	let chosen = $state.raw(parts[2]);
</script>

<Seo
	title="UK plant passport records for small nurseries | Hortiplanner"
	description="What parts A, B, C and D of a UK plant passport mean, and how Hortiplanner fills them in and keeps the records."
	theme="#2b4a3a"
	icon="hortiplanner"
	card="hortiplanner"
	cardAlt="A tray of seedlings beside an open ledger"
	structured={[breadcrumb('hortiplanner', 'Hortiplanner', '/hortiplanner/passports/')]}
/>

<div class="leaf">
	<h1>Plant passports, without the second notebook</h1>
	<p class="lead">Choose a line on the label to see what it is and where Hortiplanner gets it.</p>
	<div class="passport" role="group" aria-label="Specimen plant passport">
		<p><span>UK Plant Passport</span><span>Specimen</span></p>
		{#each parts as part (part.letter)}
			<button type="button" aria-pressed={chosen === part} onclick={() => (chosen = part)}>
				<b>{part.letter}</b><span>{part.value}</span>
			</button>
		{/each}
	</div>
</div>

<div class="leaf">
	<div class="tell" aria-live="polite">
		<h2>{chosen.letter}. {chosen.name}</h2>
		<p>{chosen.text}</p>
	</div>
	<ul>
		<li>
			<b>For good</b>
			<span>Passports that came in with plants and regulated seed, tied to the batch they arrived with.</span>
		</li>
		<li>
			<b>3 years</b>
			<span>At least this long for every passport you issue, ready to print for an inspector.</span>
		</li>
		<li>
			<b>14 days</b>
			<span>A nudge when a tray hasn’t been checked for pests lately.</span>
		</li>
		<li>
			<b>On hold</b>
			<span>
				Suspect something you must report? That tray and its relatives can’t be moved or sold until you clear
				it.
			</span>
		</li>
	</ul>
	<p class="note">
		For nurseries in England and Wales. Scotland has its own plant health authority and hasn’t been checked
		yet.
		<a href={guide}>Read the full guide</a>
	</p>
</div>

<section class="spread">
	<div>
		<h2>Follow a batch in both directions</h2>
		<p>Where it came from, where it went and what was done to it, on one page you can print.</p>
	</div>
	<a class="shot" href="{base}/media/hortiplanner/trace.webp">
		<img
			src="{base}/media/hortiplanner/trace.webp"
			width="1440"
			height="900"
			loading="lazy"
			alt="The Trace a batch screen for a batch of coneflowers, with its supplier, country of origin, cost and work done"
		/>
	</a>
</section>

<style>
	.spread {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		gap: clamp(20px, 3vw, 48px);
		align-items: center;
	}
	.spread p {
		margin-top: 10px;
	}
	.spread img {
		width: 100%;
		border: 1px solid var(--line);
		border-radius: 10px;
	}

	.passport {
		margin-top: 26px;
		padding: 22px 24px;
		border-radius: 4px;
		background: #fff;
		box-shadow: 0 6px 18px #1d352926;
		transform: rotate(-0.8deg);
	}
	.passport > p {
		display: flex;
		justify-content: space-between;
		margin-bottom: 8px;
		padding-bottom: 10px;
		border-bottom: 2px solid;
		font-weight: 600;
	}
	button {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr);
		align-items: baseline;
		width: 100%;
		padding: 11px 8px;
		border-radius: 6px;
		font-size: 21px;
		text-align: left;
	}
	button b {
		font: 600 25px var(--serif);
	}
	button:hover {
		background: #eef3f8;
	}
	button[aria-pressed='true'] {
		background: #a9c4dd;
	}
	.tell {
		min-height: 190px;
		margin-top: 4px;
	}
	.tell p {
		margin-top: 8px;
		font-size: 20px;
	}
	ul {
		margin-top: 26px;
		border-top: 2px solid var(--margin);
	}
	li {
		display: grid;
		grid-template-columns: 118px minmax(0, 1fr);
		gap: 16px;
		padding: 14px 0;
		border-bottom: 1px solid var(--line);
	}
	li b {
		font: 600 24px/1.15 var(--serif);
	}

	@media (max-width: 860px) {
		.tell {
			min-height: 170px;
		}
		ul {
			margin-top: 10px;
		}
		li {
			grid-template-columns: 96px minmax(0, 1fr);
		}
		button {
			font-size: 19px;
		}
	}

	@media (max-width: 860px) {
		.spread {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
