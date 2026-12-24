<script lang="ts">
	import { base } from '$app/paths';
	import Bench from '$lib/optimisarr/Bench.svelte';
	import Seo from '$lib/Seo.svelte';
	import { application } from '$lib/structured';

	const media = `${base}/media/optimisarr`;
	const description =
		'Optimisarr re-encodes your video, music and pictures to save space, checks every copy, and keeps the original until you’re happy.';
</script>

<Seo
	title="Optimisarr | Shrink your media library safely"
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
	<img
		src="{media}/dashboard-1440.webp"
		srcset="{media}/dashboard-720.webp 720w, {media}/dashboard-1440.webp 1440w"
		sizes="(max-width: 800px) 100vw, 1100px"
		width="1440"
		height="1158"
		loading="lazy"
		alt="Optimisarr dashboard showing 171 GB saved on a sample library, one encode running and three machines"
	/>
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
	img {
		width: 100%;
		margin-top: 22px;
		border: 1px solid var(--line);
		border-radius: 14px;
	}

	@media (max-width: 800px) {
		.three {
			grid-template-columns: 1fr;
		}
	}
</style>
