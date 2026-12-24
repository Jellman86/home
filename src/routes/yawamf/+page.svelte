<script lang="ts">
	import { tick } from 'svelte';
	import { base } from '$app/paths';
	import { prefersReducedMotion } from 'svelte/motion';
	import Seo from '$lib/Seo.svelte';
	import { repositories } from '$lib/site';
	import { application } from '$lib/structured';
	import { feederNow } from '$lib/yawamf/live.svelte';
	import { summary, totalSightings } from '$lib/yawamf/birds';

	const demo = 'https://yetanotherwhosatmyfeeder.pownet.uk';
	const media = `${base}/media/yawamf`;
	const description =
		'YA-WAMF works with your Frigate cameras to name the birds at your feeder on your own hardware, and keeps a record of every visit.';
	const feeder = feederNow();
	const total = $derived(totalSightings(feeder.visitors).toLocaleString('en-GB'));

	let video = $state<HTMLVideoElement>();
	let paused = $state(true);
	let loadVideo = $state(false);
	let videoReady = $state(false);
	let wantPlay = false;

	async function startVideo() {
		wantPlay = true;
		if (!loadVideo) {
			loadVideo = true;
			await tick();
			if (!wantPlay) return;
			video?.load();
		}
		if (!wantPlay) return;
		video?.play().catch(() => {}); // Low-power mode or autoplay policy may refuse.
	}

	function toggleVideo() {
		if (paused) startVideo();
		else {
			wantPlay = false;
			paused = true;
			video?.pause();
		}
	}

	// Defer fetching robin.mp4 until after load so the poster finishes first on slow phones.
	$effect(() => {
		if (prefersReducedMotion.current) return;
		if (document.readyState === 'complete') {
			startVideo();
			return;
		}
		const onLoad = () => startVideo();
		window.addEventListener('load', onLoad, { once: true });
		return () => window.removeEventListener('load', onLoad);
	});
</script>

<Seo
	title="YA-WAMF | Name the birds at your feeder with Frigate"
	{description}
	theme="#ffd93b"
	icon="yawamf"
	card="yawamf"
	cardAlt="A robin at a garden feeder, boxed and labelled European robin, 99.7%"
	structured={[
		application('yawamf', {
			name: 'YA-WAMF',
			description,
			category: 'MultimediaApplication',
			licence: 'https://opensource.org/license/mit'
		})
	]}
/>
<svelte:head>
	<link
		rel="preload"
		as="image"
		href="{media}/robin-phone.webp"
		media="(max-width: 1020px)"
		fetchpriority="high"
	/>
	<link rel="preload" as="image" href="{media}/robin.webp" media="(min-width: 1021px)" fetchpriority="high" />
</svelte:head>

<div class="scene">
	<div class="frame">
		<picture>
			<source media="(max-width: 1020px)" srcset="{media}/robin-phone.webp" width="960" height="540" />
			<img
				src="{media}/robin.webp"
				alt="A robin eating at the feeder"
				width="1600"
				height="900"
				fetchpriority="high"
			/>
		</picture>
		<video
			bind:this={video}
			bind:paused
			class:ready={videoReady}
			muted
			loop
			playsinline
			preload="none"
			aria-hidden="true"
			onplaying={() => (videoReady = true)}
		>
			{#if loadVideo}<source src="{media}/robin.mp4" type="video/mp4" />{/if}
		</video>
		<span class="box"><b>European robin, 99.7%</b></span>
	</div>
	<button class="pause" type="button" onclick={toggleVideo}>
		{paused ? 'Play' : 'Pause'}<span class="sr-only"> the video</span>
	</button>
	<div class="sign">
		<h1>Who’s at my feeder?</h1>
		<p class="lead">
			Point a Frigate camera at the birds. YA-WAMF names them on your own hardware and keeps a record of every
			visit.
		</p>
		<div class="row">
			<a class="btn" href={demo}>See the live feeder</a>
			<a class="btn outline" href="{base}/yawamf/setup/">Set up your own</a>
		</div>
	</div>
</div>

<section class="navy">
	<div class="wrap count">
		<div>
			<h2><span>{total}</span> sightings here in a month</h2>
			<p class="lead">{summary(feeder.visitors)}</p>
			<p class="when">Counted over {feeder.period}.</p>
			<div class="row"><a class="btn" href="{base}/yawamf/visitors/">Meet the visitors</a></div>
		</div>
		<div class="trio">
			<img
				src="{media}/birds/bluetit.webp"
				srcset="{media}/birds/thumbs/bluetit.webp 224w, {media}/birds/bluetit.webp 700w"
				sizes="(max-width: 1020px) 28vw, 240px"
				alt="Blue tit on a mesh feeder"
				width="700"
				height="700"
				loading="lazy"
				decoding="async"
				fetchpriority="low"
			/>
			<img
				src="{media}/birds/blackbird.webp"
				srcset="{media}/birds/thumbs/blackbird.webp 224w, {media}/birds/blackbird.webp 700w"
				sizes="(max-width: 1020px) 28vw, 240px"
				alt="Blackbird in the bird bath"
				width="700"
				height="700"
				loading="lazy"
				decoding="async"
				fetchpriority="low"
			/>
			<img
				src="{media}/birds/pigeon.webp"
				srcset="{media}/birds/thumbs/pigeon.webp 224w, {media}/birds/pigeon.webp 700w"
				sizes="(max-width: 1020px) 28vw, 240px"
				alt="Wood pigeon on the edge of the bird bath"
				width="700"
				height="700"
				loading="lazy"
				decoding="async"
				fetchpriority="low"
			/>
		</div>
	</div>
</section>

<section class="white">
	<div class="wrap talk">
		<div>
			<h2>A diary you don’t have to write</h2>
			<ul>
				<li>
					<h3>It listens too</h3>
					<p>Add BirdNET-Go and it matches the calls it hears to the birds it sees.</p>
				</li>
				<li>
					<h3>It can tell you</h3>
					<p>Get a message when something turns up, or send it to Home Assistant.</p>
				</li>
				<li>
					<h3>You decide who looks</h3>
					<p>Share a read-only page, and choose which cameras and photos are on it.</p>
				</li>
			</ul>
		</div>
		<a class="shot" href="{media}/review.webp">
			<img
				src="{media}/review.webp"
				width="1024"
				height="746"
				loading="lazy"
				decoding="async"
				fetchpriority="low"
				alt="YA-WAMF asking for a second opinion on a dunnock, with buttons to confirm it, pick another bird or skip it"
			/>
		</a>
	</div>
	<div class="wrap">
		<div class="screens">
			<figure>
				<a class="shot" href="{media}/explorer.webp">
					<img
						src="{media}/explorer.webp"
						width="606"
						height="480"
						loading="lazy"
						decoding="async"
						fetchpriority="low"
						alt="YA-WAMF’s Explorer, with filters beside a dunnock visit and its time, score and clip"
					/>
				</a>
				<figcaption>
					<b>Look back at any visit.</b> Photos, clips and calls, by bird, day or camera.
				</figcaption>
			</figure>
			<figure>
				<a class="shot" href="{media}/leaderboard.webp">
					<img
						src="{media}/leaderboard.webp"
						width="1280"
						height="600"
						loading="lazy"
						decoding="async"
						fetchpriority="low"
						alt="YA-WAMF’s Leaderboard, comparing dunnock and robin visits over 30 days with their recent photos"
					/>
				</a>
				<figcaption><b>See who comes most.</b> And what time they turn up.</figcaption>
			</figure>
		</div>
		<div class="row">
			<a class="btn" href="{repositories.yawamf}/blob/main/docs/index.md">Read the docs</a>
			<a class="btn outline" href={repositories.yawamf}>See the code on GitHub</a>
		</div>
	</div>
</section>

<section>
	<div class="wrap talk quiz-band">
		<div>
			<h2>Think you’d do better?</h2>
			<p class="lead">Eight photos from this feeder. You against the model.</p>
		</div>
		<div class="action"><a class="btn" href="{base}/yawamf/guess/">Play guess the bird</a></div>
	</div>
</section>

<style>
	section {
		padding-block: clamp(40px, 6vw, 88px);
	}
	.navy {
		background: var(--navy);
		color: #fff;
	}
	.navy .btn {
		background: var(--yellow);
		color: var(--navy);
	}
	.white {
		background: #fff;
	}

	.scene {
		position: relative;
		overflow: hidden;
		background: #24412a;
	}
	.frame {
		position: relative;
		aspect-ratio: 16 / 9;
	}
	picture,
	picture img,
	video {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	video {
		opacity: 0;
		transition: opacity 0.25s ease;
	}
	video.ready {
		opacity: 1;
	}
	.box {
		position: absolute;
		top: 25.5%;
		left: 25.6%;
		width: 9.6%;
		height: 14.5%;
		border: 3px solid var(--yellow);
		border-radius: 6px;
		pointer-events: none;
	}
	.box b {
		position: absolute;
		bottom: 100%;
		left: -3px;
		margin-bottom: 5px;
		padding: 2px 10px;
		border-radius: 6px;
		background: var(--yellow);
		font-size: 16px;
		white-space: nowrap;
	}
	.pause {
		position: absolute;
		bottom: 16px;
		left: 16px;
		min-height: 44px;
		padding: 0 18px;
		border-radius: 99px;
		background: #fff;
		font-size: 15px;
		font-weight: 600;
	}
	.sign {
		position: absolute;
		right: 0;
		bottom: 0;
		width: min(52%, 720px);
		padding: clamp(24px, 3.4vw, 52px) clamp(24px, 4vw, 56px) clamp(20px, 2.6vw, 40px);
		border-radius: 28px 0 0;
		background: var(--yellow);
	}

	.count {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
		gap: clamp(28px, 5vw, 80px);
		align-items: center;
	}
	.count h2 span {
		display: block;
		margin-bottom: 22px;
		color: var(--yellow);
		font-size: clamp(88px, 13vw, 200px);
		font-variant-numeric: tabular-nums;
		letter-spacing: -0.05em;
		line-height: 0.85;
	}
	.when {
		margin-top: 8px;
		font-size: 16px;
		opacity: 0.8;
	}
	.trio {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 12px;
	}
	.trio img {
		width: 100%;
		aspect-ratio: 3 / 4;
		border-radius: 16px;
		object-fit: cover;
	}
	.talk {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: clamp(28px, 5vw, 80px);
		align-items: center;
	}
	.talk ul {
		display: grid;
		gap: 22px;
		margin-top: 26px;
	}
	.talk img {
		width: 100%;
		border-radius: 14px;
	}
	.quiz-band .action {
		justify-self: end;
	}
	/* Column widths follow the pictures' shapes, so both come out the same height. */
	.screens {
		display: grid;
		grid-template-columns: minmax(0, 1.26fr) minmax(0, 2.13fr);
		gap: 28px 24px;
		margin-top: clamp(36px, 5vw, 64px);
	}
	.screens img {
		width: 100%;
		border-radius: 14px;
	}
	figcaption {
		margin-top: 12px;
	}

	@media (max-width: 1020px) {
		.frame {
			width: 178%;
			margin-left: -14%;
		}
		.pause {
			top: 12px;
			right: 12px;
			bottom: auto;
			left: auto;
		}
		.sign {
			position: static;
			width: auto;
			padding: 28px 16px 36px;
			border-radius: 0;
		}
		.count,
		.talk,
		.screens {
			grid-template-columns: minmax(0, 1fr);
		}
		.quiz-band .action {
			justify-self: start;
		}
	}
</style>
