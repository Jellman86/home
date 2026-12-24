<script lang="ts">
	import '@fontsource-variable/familjen-grotesk';
	import '$lib/reset.css';
	import '$lib/plain.css';
	import { base } from '$app/paths';
	import Seo from '$lib/Seo.svelte';
	import { github, linkedin } from '$lib/site';
	import { person, website } from '$lib/structured';

	const projects = [
		{ id: 'yawamf', name: 'YA-WAMF', line: 'Watches the bird feeder and names what turns up.', icon: 512 },
		{
			id: 'optimisarr',
			name: 'Optimisarr',
			line: 'Re-encodes a media library and checks its own work.',
			icon: 288
		},
		{
			id: 'hortiplanner',
			name: 'Hortiplanner',
			line: 'Record keeping for small plant nurseries, built for the bench.',
			icon: 512
		}
	];
</script>

<Seo
	title="Jellman86 | Pownet"
	description="Stuff I’ve made, mostly for my own homelab: a bird feeder that names its visitors, a media library optimiser and record keeping for plant nurseries."
	theme="#ffffff"
	card="home"
	cardAlt="Three coloured panels: YA-WAMF, Optimisarr and Hortiplanner"
	structured={[website, person]}
/>

<div class="page">
	<header>
		<h1>Jellman86</h1>
		<p>Stuff I’ve made, mostly for my own homelab.</p>
		<nav aria-label="Elsewhere">
			<a href={github} rel="me">GitHub</a>
			<a href={linkedin} rel="me">LinkedIn</a>
			<a href="{base}/privacy">Privacy</a>
		</nav>
	</header>
	<main>
		{#each projects as project (project.id)}
			<a class={project.id} href="{base}/{project.id}/">
				<h2>{project.name}</h2>
				<p>{project.line}</p>
				<div>
					<img
						src="{base}/media/{project.id}/icon.webp"
						alt=""
						width={project.icon}
						height={project.icon}
						style:view-transition-name="icon-{project.id}"
					/>
				</div>
			</a>
		{/each}
	</main>
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		min-height: 100svh;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 24px;
		padding: 16px max(clamp(16px, 2.4vw, 36px), env(safe-area-inset-left));
	}

	h1 {
		font-size: 26px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}

	header p {
		margin-right: auto;
		color: #525b5f;
	}

	nav {
		display: flex;
		gap: 24px;
	}

	nav a {
		padding: 10px 0;
		text-decoration: none;
	}

	nav a:hover {
		text-decoration: underline;
	}

	main {
		display: grid;
		flex: 1;
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}

	main a {
		display: flex;
		flex-direction: column;
		min-height: 480px;
		padding: clamp(20px, 2.4vw, 36px);
		overflow: hidden;
		text-decoration: none;
	}

	main a:focus-visible {
		outline-offset: -8px;
	}

	h2 {
		font-size: clamp(32px, 3.6vw, 54px);
		font-weight: 500;
		letter-spacing: -0.03em;
		line-height: 1.05;
	}

	main p {
		max-width: 25ch;
		margin-top: 10px;
		font-size: 20px;
		line-height: 1.35;
	}

	main div {
		display: grid;
		flex: 1;
		place-items: center;
		padding: 20px 0;
	}

	main img {
		width: min(82%, 360px);
		transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	main a:is(:hover, :focus-visible) img {
		transform: translateY(-10px) rotate(-1.5deg);
	}

	.yawamf {
		background: #ffd93b;
		color: #0c2340;
	}

	.yawamf img {
		border-radius: 22%;
	}

	.optimisarr {
		background: #17171a;
		color: #fff;
	}

	.optimisarr img {
		width: min(76%, 288px);
	}

	.hortiplanner {
		background: #dfe5d3;
		color: #1d3529;
	}

	.hortiplanner img {
		border-radius: 22%;
		box-shadow: 0 18px 36px -14px #1d35294d;
	}

	@media (max-width: 760px) {
		header p {
			flex-basis: 100%;
			order: 3;
			padding-bottom: 8px;
		}

		h1 {
			margin-right: auto;
		}

		nav {
			gap: 18px;
		}

		main {
			grid-auto-rows: 1fr;
			grid-template-columns: 1fr;
		}

		main a {
			display: grid;
			grid-template-columns: 1fr 124px;
			gap: 0 16px;
			align-content: center;
			min-height: 0;
			padding: 24px 16px;
		}

		main div {
			grid-row: 1 / 3;
			grid-column: 2;
			padding: 0;
		}

		main img,
		.optimisarr img {
			width: 124px;
		}

		h2 {
			align-self: end;
			font-size: 34px;
		}

		main p {
			align-self: start;
			font-size: 18px;
		}
	}
</style>
