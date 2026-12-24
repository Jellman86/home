<script lang="ts">
	import { base } from '$app/paths';
	import Seedling from '$lib/hortiplanner/Seedling.svelte';
	import {
		advance,
		canLose,
		cells,
		isSold,
		ledger,
		loseSome,
		opening,
		planted,
		stages,
		undo
	} from '$lib/hortiplanner/tray';
	import Seo from '$lib/Seo.svelte';
	import { repositories } from '$lib/site';
	import { application } from '$lib/structured';

	const media = `${base}/media/hortiplanner`;
	const description =
		'Hortiplanner keeps batch, stock and plant passport records for small plant nurseries, from a phone at the bench.';

	let history = $state.raw(opening);
	const current = $derived(history[history.length - 1]);
	const stage = $derived(stages[current.stage]);
	const plants = $derived(planted(history));
	const lines = $derived(ledger(history));
	const blank = $derived(Math.max(0, 8 - lines.length));
</script>

<Seo
	title="Hortiplanner | Record keeping for small plant nurseries"
	{description}
	theme="#2b4a3a"
	icon="hortiplanner"
	card="hortiplanner"
	cardAlt="A tray of seedlings beside an open ledger"
	structured={[
		application('hortiplanner', {
			name: 'Hortiplanner',
			description,
			category: 'BusinessApplication',
			licence: 'https://www.gnu.org/licenses/agpl-3.0.html'
		})
	]}
/>

<div class="leaf bench">
	<h1>You do the plants. The book fills itself in.</h1>
	<p class="lead">
		Open-source record keeping for small plant nurseries, built for a phone at the bench. Press what happened
		to this tray of coneflowers.
	</p>
	<div
		class="tray"
		role="img"
		aria-label={isSold(history)
			? 'The tray is empty. All its plants were sold.'
			: `${current.alive} plants in a ${cells}-cell tray, ${stage.name.toLowerCase()}`}
	>
		{#each plants as alive, cell (cell)}
			<span>
				{#if alive}{#key stage.growth}<Seedling growth={stage.growth} {cell} />{/key}{/if}
			</span>
		{/each}
	</div>
	<div class="label">
		<b>Coneflower ‘Magnus’</b>
		<i>Echinacea purpurea</i>
		<span aria-hidden="true"></span>
	</div>
	<div class="row">
		<button class="btn" type="button" onclick={() => (history = advance(history))}>{stage.next}</button>
		<button
			class="btn quiet"
			type="button"
			disabled={!canLose(history)}
			onclick={() => (history = loseSome(history))}
		>
			Lost a few
		</button>
		<button
			class="btn quiet"
			type="button"
			disabled={history.length < 2}
			onclick={() => (history = undo(history))}
		>
			Undo
		</button>
	</div>
</div>

<div class="leaf">
	<h2>Tray C000012</h2>
	<ol aria-live="polite">
		{#each lines as line, i (i)}
			<li><span>{line.when}</span><b>{line.what}</b><span>{line.count}</span></li>
		{/each}
		{#each { length: blank } as _, i (i)}<li class="blank" aria-hidden="true"></li>{/each}
	</ol>
	<dl>
		<div>
			<dt>Sown</dt>
			<dd>{cells}</dd>
		</div>
		<div>
			<dt>{isSold(history) ? 'Sold' : 'Growing'}</dt>
			<dd>{current.alive}</dd>
		</div>
		<div>
			<dt>Survived</dt>
			<dd>{Math.round((current.alive / cells) * 100)}%</dd>
		</div>
	</dl>
	<p class="note">A made-up tray. In the app you’d scan its label first.</p>
</div>

<section class="spread nursery">
	<div class="intro">
		<h2>Built for a real bench</h2>
		<p class="lead">
			Designed alongside a small working nursery, where every tray, label and bench moves faster than a
			spreadsheet.
		</p>
	</div>
	<figure>
		<a class="shot" href="{media}/bench.webp">
			<img
				src="{media}/bench.webp"
				width="800"
				height="600"
				loading="lazy"
				decoding="async"
				alt="Glasshouse benches lined with trays of young plants growing on under glass"
			/>
		</a>
		<figcaption><b>Under glass.</b> Trays of young plants coming on along the bench.</figcaption>
	</figure>
	<figure>
		<a class="shot" href="{media}/potted.webp">
			<img
				src="{media}/potted.webp"
				width="800"
				height="600"
				loading="lazy"
				decoding="async"
				alt="Potted young plants in black nursery trays with handwritten white plant labels"
			/>
		</a>
		<figcaption><b>Labelled by batch.</b> Every pot tied back to its seed packet and sowing date.</figcaption>
	</figure>
	<figure>
		<a class="shot" href="{media}/summer.webp">
			<img
				src="{media}/summer.webp"
				width="800"
				height="600"
				loading="lazy"
				decoding="async"
				alt="Golden rudbeckias and pink cosmos flowering outside the nursery glasshouses"
			/>
		</a>
		<figcaption><b>Ready for the season.</b> What starts in a cell tray ends up out front in flower.</figcaption>
	</figure>
</section>

<section class="spread">
	<div>
		<h2>On the desk, the whole nursery</h2>
		<p class="lead">
			Jobs due, what’s ready to sell and what needs a look, without anyone typing up notes at the end of the
			day.
		</p>
		<a class="shot" href="{media}/record-work-1600.webp">
			<img
				src="{media}/record-work-1600.webp"
				srcset="{media}/record-work-800.webp 800w, {media}/record-work-1600.webp 1600w"
				sizes="(max-width: 860px) 100vw, 60vw"
				width="1600"
				height="1000"
				loading="lazy"
				alt="Hortiplanner’s Record work screen on a computer, using sample data"
			/>
		</a>
	</div>
	<a class="shot" href="{media}/tray-phone.webp">
		<img
			class="phone"
			src="{media}/tray-phone.webp"
			width="460"
			height="1085"
			loading="lazy"
			alt="A tray open on a phone, with large buttons for the likely next step"
		/>
	</a>
</section>

<section class="spread screens">
	<figure>
		<a class="shot" href="{media}/production.webp">
			<img
				src="{media}/production.webp"
				width="1440"
				height="900"
				loading="lazy"
				alt="The Production screen, listing trays with their plant, stage, place, pot and supplier"
			/>
		</a>
		<figcaption><b>Every tray, and where it is.</b> Filter by stage, place or supplier.</figcaption>
	</figure>
	<figure>
		<a class="shot" href="{media}/seed-stock.webp">
			<img
				src="{media}/seed-stock.webp"
				width="1440"
				height="900"
				loading="lazy"
				alt="The Seed stock screen, showing what is left of three packets and when to sow them by"
			/>
		</a>
		<figcaption><b>What seed is left.</b> And when to sow it by.</figcaption>
	</figure>
	<div class="row">
		<a class="btn" href="{base}/hortiplanner/setup/">Set up Hortiplanner</a>
		<a class="btn quiet" href="{repositories.hortiplanner}/blob/main/docs/index.md">Read the docs</a>
		<a class="btn quiet" href={repositories.hortiplanner}>See the code on GitHub</a>
	</div>
</section>

<style>
	.tray {
		display: grid;
		grid-template-columns: repeat(10, minmax(0, 1fr));
		gap: 4px;
		margin-top: 22px;
		padding: 10px;
		border-radius: 10px;
		background: #8a5a3c;
	}
	.tray span {
		display: grid;
		align-items: end;
		justify-items: center;
		overflow: hidden;
		border-radius: 4px;
		background: #3d2a1f;
		aspect-ratio: 1 / 1.15;
	}
	.label {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 2px 16px;
		margin-top: 10px;
		padding: 12px 16px;
		border-radius: 8px;
		background: #fff;
	}
	.label b {
		font-size: 19px;
	}
	.label i {
		font-family: var(--serif);
	}
	.label span {
		grid-row: 1 / 3;
		grid-column: 2;
		width: 112px;
		height: 46px;
		background: repeating-linear-gradient(
			90deg,
			var(--ink) 0 2px,
			transparent 2px 5px,
			var(--ink) 5px 6px,
			transparent 6px 10px
		);
	}

	ol {
		margin-top: 18px;
		border-top: 2px solid var(--margin);
	}
	li {
		display: grid;
		grid-template-columns: 88px minmax(0, 1fr) auto;
		gap: 14px;
		min-height: 46px;
		padding: 9px 0;
		border-bottom: 1px solid var(--line);
	}

	li:not(.blank) {
		animation: write 0.4s;
	}
	li b {
		font-weight: 600;
	}
	li span:last-child,
	dd {
		font-variant-numeric: tabular-nums;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 16px;
		margin-top: 22px;
	}
	dd {
		font: 600 40px/1 var(--serif);
	}

	.spread {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 1fr);
		gap: clamp(20px, 3vw, 48px);
		align-items: center;
	}
	.screens {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
	}
	.nursery {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: start;
	}
	.nursery .intro {
		grid-column: 1 / -1;
	}
	.nursery img {
		aspect-ratio: 4 / 3;
		object-fit: cover;
	}
	.screens .row {
		grid-column: 1 / -1;
		margin-top: 0;
	}
	figcaption {
		margin-top: 10px;
	}
	.spread div img {
		margin-top: 20px;
	}
	.spread :is(div, figure) img {
		width: 100%;
		border: 1px solid var(--line);
		border-radius: 10px;
	}
	.phone {
		width: 100%;
		max-width: 230px;
		margin-inline: auto;
		border: 6px solid var(--ink);
		border-radius: 22px;
	}

	@keyframes write {
		from {
			opacity: 0;
			transform: translateX(-8px);
		}
	}

	@media (max-width: 860px) {
		.bench {
			padding-bottom: 20px;
		}
		.blank {
			display: none;
		}

		.row .btn {
			padding: 0 16px;
		}
		li {
			grid-template-columns: 78px minmax(0, 1fr) auto;
			gap: 8px;
		}
		.spread {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
