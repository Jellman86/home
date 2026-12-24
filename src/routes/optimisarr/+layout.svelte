<script lang="ts">
	import '@fontsource-variable/onest';
	import '$lib/reset.css';
	import '$lib/optimisarr/site.css';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { latestVersion } from '$lib/latest.svelte';
	import { navigation, repositories } from '$lib/site';

	let { children } = $props();
	const version = latestVersion('optimisarr');
	const repository = repositories.optimisarr;
	const icons = [
		'M12 3v18M4 7h5v10H4zM15 7h5v10h-5z',
		'M7 6h7a4 4 0 0 1 0 8h-4a2 2 0 0 0 0 4h7M3 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
		'M8 6h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4',
		'M12 3v12m0 0 5-5m-5 5-5-5M4 20h16'
	];
</script>

<a class="skip" href="#content">Skip to content</a>
<div class="shell">
	<header>
		<a class="logo" href="{base}/optimisarr/">
			<img
				src="{base}/media/optimisarr/icon-96.webp"
				alt=""
				width="46"
				height="46"
				style:view-transition-name="icon-optimisarr"
			/>
			Optimisarr
		</a>
		<nav aria-label="Optimisarr">
			{#each navigation.optimisarr as item, i (item.path)}
				<a
					href="{base}{item.path}"
					aria-current={page.url.pathname === base + item.path ? 'page' : undefined}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[i]} /></svg>{item.label}
				</a>
			{/each}
		</nav>
	</header>
	<main id="content">{@render children()}</main>
	<footer class="elsewhere">
		<a href="{repository}/blob/main/docs/index.md">Docs</a>
		<a href={repository}>Source on GitHub</a>
		<a href="{repository}/releases/latest">Version {version.current}</a>
		<a class="home" href="{base}/" data-sveltekit-reload>Made by Jellman86</a>
		<a href="{base}/privacy" data-sveltekit-reload>Privacy</a>
	</footer>
</div>

<style>
	.shell {
		display: grid;
		grid-template-columns: 232px minmax(0, 1fr);
		grid-template-rows: auto 1fr;
		min-height: 100svh;
		background: linear-gradient(90deg, #1f1f23 232px, transparent 232px);
	}
	header {
		position: sticky;
		top: 0;
		z-index: 2;
		grid-column: 1;
		grid-row: 1;
		display: flex;
		flex-direction: column;
		gap: 22px;
		padding: 20px 14px 12px;
		background: #1f1f23;
	}
	header a,
	footer a {
		text-decoration: none;
	}
	.logo {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 8px;
		font-size: 19px;
		font-weight: 600;
	}
	nav a {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px;
		border-radius: 10px;
		color: var(--muted);
	}
	nav a:hover {
		color: #fff;
	}
	nav [aria-current] {
		background: #3a3447;
		color: #fff;
	}
	svg {
		flex: none;
		width: 20px;
		height: 20px;
		fill: none;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.8;
	}
	.elsewhere {
		grid-column: 1;
		grid-row: 2;
		align-self: end;
		display: grid;
		padding: 12px 14px 20px;
		background: #1f1f23;
	}
	.elsewhere a {
		padding: 8px 12px;
		color: var(--muted);
		font-size: 14px;
	}
	.elsewhere a:hover {
		color: #fff;
		text-decoration: underline;
	}
	main {
		grid-column: 2;
		grid-row: 1 / 3;
		width: 100%;
		max-width: 1360px;
		padding: clamp(20px, 3vw, 44px);
	}

	@media (min-width: 801px) and (min-height: 560px) {
		.elsewhere {
			position: sticky;
			bottom: 0;
		}
	}

	@media (max-width: 800px) {
		:global(html) {
			scroll-padding-bottom: 88px;
		}
		.shell {
			display: flex;
			flex-direction: column;
			background: none;
			padding-bottom: 84px;
		}
		header {
			position: static;
			padding: 0;
			background: none;
			gap: 0;
		}
		.logo {
			padding: 12px 16px 0;
		}
		.elsewhere {
			align-self: stretch;
			grid-template-columns: 1fr 1fr;
			margin: 12px 4px 0;
			padding: 10px 0 0;
			border-top: 1px solid var(--line);
			background: none;
		}
		.elsewhere a {
			padding: 12px;
		}
		nav {
			position: fixed;
			z-index: 9;
			inset: auto 0 0;
			display: grid;
			grid-template-columns: repeat(4, 1fr);
			padding: 6px 6px max(6px, env(safe-area-inset-bottom));
			border-top: 1px solid var(--line);
			background: #1f1f23;
		}
		nav a {
			flex-direction: column;
			gap: 3px;
			padding: 8px 2px;
			font-size: 13px;
			text-align: center;
		}
	}
</style>
