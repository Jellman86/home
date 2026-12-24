<script lang="ts">
	import { base } from '$app/paths';
	import Bench from '$lib/optimisarr/Bench.svelte';
	import Seo from '$lib/Seo.svelte';
	import { repositories } from '$lib/site';
	import { application } from '$lib/structured';

	const media = `${base}/media/optimisarr`;
	const description =
		'Optimisarr re-encodes your Plex, Jellyfin or plain folder media libraries to save space, checks every copy, and keeps originals until you’re happy.';

	const screens = [
		{
			file: 'dashboard',
			name: 'Dashboard',
			about: 'What you’ve saved so far, what’s running now and anything waiting for you.',
			alt: 'Optimisarr’s dashboard showing 171 GB saved, one film encoding and three machines'
		},
		{
			file: 'queue',
			name: 'Queue',
			about: 'Every file on its way through, and why one failed.',
			alt: 'Optimisarr’s queue with one film encoding, two waiting, two passed and one failed'
		},
		{
			file: 'checked',
			name: 'A finished file',
			about: 'All the checks passed, and the original hasn’t been touched yet.',
			alt: 'A finished job with every check passed, including length, audio tracks and picture quality'
		},
		{
			file: 'quarantine',
			name: 'Quarantine',
			about: 'Play the two side by side before you let the original go.',
			alt: 'A replaced film in quarantine, with the original and the smaller copy side by side'
		}
	];
	let shown = $state.raw(screens[0]);
</script>

<Seo
	title="Optimisarr | Shrink your Plex or Jellyfin library safely"
	{description}
	theme="#17171a"
	icon="optimisarr"
	card="optimisarr"
	cardAlt="A picture split down the middle, original on one side and smaller copy on the other"
	structured={[
		application('optimisarr', {
			name: 'Optimisarr',
			description,
			category: 'MultimediaApplication',
			licence: 'https://www.gnu.org/licenses/gpl-3.0.html'
		})
	]}
/>

<h1>Squeeze it. Then prove it still looks right.</h1>
<p class="lead">
	Optimisarr makes the files in your media library smaller, and only swaps one when the new copy passes its
	checks. Here’s the idea on a single picture.
</p>
<Bench />

<section class="block three" aria-label="How it stays safe">
	<div>
		<h2>Nothing changes by surprise</h2>
		<p>
			It starts in dry-run mode. After that, a file is only replaced when you press Replace, unless you choose
			otherwise.
		</p>
	</div>
	<div>
		<h2>The original waits in quarantine</h2>
		<p>Compare the two, then approve the swap or roll it back.</p>
	</div>
	<div>
		<h2>It steps aside for film night</h2>
		<p>Processing can pause while someone is watching Plex, Jellyfin or Emby.</p>
	</div>
</section>

<section class="block">
	<h2>The real thing does this for a whole library</h2>
	<p class="lead">Video, music and pictures, with every saving counted. The titles here are made up.</p>
	<div class="pick" role="group" aria-label="Choose a screen">
		{#each screens as screen (screen.file)}
			<button type="button" aria-pressed={screen === shown} onclick={() => (shown = screen)}>
				{screen.name}
			</button>
		{/each}
	</div>
	<figure>
		<a class="shot" href="{media}/{shown.file}.webp">
			<img src="{media}/{shown.file}.webp" width="1158" height="820" loading="lazy" alt={shown.alt} />
		</a>
		<figcaption aria-live="polite">{shown.about}</figcaption>
	</figure>
	<div class="row">
		<a class="btn" href="{base}/optimisarr/setup/">Set it up</a>
		<a class="btn quiet" href="{repositories.optimisarr}/blob/main/docs/index.md">Read the docs</a>
		<a class="btn quiet" href={repositories.optimisarr}>See the code on GitHub</a>
	</div>
</section>

<style>
	.three {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(20px, 3vw, 44px);
	}
	.three h2 {
		font-size: 18px;
		font-weight: 600;
		letter-spacing: 0;
	}
	.three p {
		margin-top: 6px;
		color: var(--muted);
	}
	figure {
		max-width: 1158px;
		margin-block: 18px 24px;
	}
	figcaption {
		margin-top: 12px;
		color: var(--muted);
	}
	img {
		width: 100%;
		border: 1px solid var(--line);
		border-radius: 14px;
	}

	@media (max-width: 800px) {
		.three {
			grid-template-columns: 1fr;
		}
	}
</style>
