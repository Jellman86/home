<script lang="ts">
	import '@fontsource-variable/source-serif-4/wght.css';
	import '@fontsource-variable/source-serif-4/wght-italic.css';
	import '@fontsource-variable/source-sans-3';
	import '$lib/reset.css';
	import '$lib/hortiplanner/site.css';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { navigation, repositories } from '$lib/site';

	let { children } = $props();
	const repository = repositories.hortiplanner;
</script>

<a class="skip" href="#content">Skip to content</a>
<div class="desk">
	<header>
		<a class="name" href="{base}/hortiplanner/">
			<img
				src="{base}/media/hortiplanner/icon-96.webp"
				alt=""
				width="44"
				height="44"
				style:view-transition-name="icon-hortiplanner"
			/>
			Hortiplanner
		</a>
		<a href="{repository}/blob/main/docs/index.md">Docs</a>
		<a href={repository}>Source on GitHub</a>
		<a href="{base}/" data-sveltekit-reload>Made by Jellman86</a>
		<a href="{base}/privacy" data-sveltekit-reload>Privacy</a>
	</header>
	<div class="book">
		<nav aria-label="Hortiplanner">
			{#each navigation.hortiplanner as item (item.path)}
				<a
					href="{base}{item.path}"
					aria-current={page.url.pathname === base + item.path ? 'page' : undefined}
				>
					{item.label}
				</a>
			{/each}
		</nav>
		<main id="content">{@render children()}</main>
	</div>
</div>

<style>
	.desk {
		display: flex;
		flex-direction: column;
		min-height: 100svh;
		padding: 0 clamp(12px, 2.4vw, 36px) 32px;
	}
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 26px;
		padding: 12px 6px;
		color: #f6f3ea;
	}
	header a {
		padding: 10px 0;
		font-size: 16px;
		text-decoration: none;
	}
	header a:hover {
		text-decoration: underline;
	}
	header .name {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-right: auto;
		font: 600 23px var(--serif);
	}
	header .name img {
		border-radius: 10px;
	}
	.book {
		display: grid;
		flex: 1;
		grid-template-columns: minmax(0, 1fr) 58px;
		width: 100%;
		max-width: 1480px;
		margin: 0 auto;
	}
	nav {
		display: flex;
		grid-row: 1;
		grid-column: 2;
		flex-direction: column;
		gap: 8px;
		padding-top: 36px;
	}
	nav a {
		display: grid;
		place-items: center;
		width: 48px;
		padding: 22px 0;
		border-radius: 0 12px 12px 0;
		font-weight: 600;
		text-decoration: none;
		transition: width 0.2s;
		writing-mode: vertical-rl;
	}
	nav a:is(:hover, [aria-current]) {
		width: 58px;
	}
	nav a:nth-child(1) {
		--tab: #e6c65c;
		background: var(--tab);
	}
	nav a:nth-child(2) {
		--tab: #e7a08d;
		background: var(--tab);
	}
	nav a:nth-child(3) {
		--tab: #a9c4dd;
		background: var(--tab);
	}
	nav a:nth-child(4) {
		--tab: #c9b8dc;
		background: var(--tab);
	}
	main {
		display: grid;
		grid-row: 1;
		grid-column: 1;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		grid-template-rows: 1fr;
		border-radius: 14px 4px 4px 14px;
		background: var(--paper);
		box-shadow: 0 18px 40px #0f1f1773;
	}

	@media (max-width: 860px) {
		.desk {
			padding: 0 8px 20px;
		}
		header {
			gap: 0 14px;
		}
		header .name {
			flex-basis: 100%;
		}
		header a:not(.name) {
			font-size: 14px;
		}
		.book {
			display: block;
		}
		nav {
			flex-direction: row;
			align-items: end;
			gap: 4px;
			padding: 8px 6px 0;
		}
		nav a,
		nav a:is(:hover, [aria-current]) {
			display: flex;
			flex: 1;
			align-items: center;
			justify-content: center;
			width: auto;
			min-height: 44px;
			padding: 6px 4px;
			border-radius: 10px 10px 0 0;
			font-size: 14px;
			line-height: 1.15;
			text-align: center;
			writing-mode: initial;
		}
		nav a {
			box-shadow: inset 0 -10px 10px -8px #0f1f1780;
		}
		nav a[aria-current] {
			position: relative;
			z-index: 2;
			min-height: 54px;
			margin-bottom: -1px;
			padding: 10px 4px 12px;
			background: var(--paper);
			box-shadow: inset 0 5px 0 var(--tab);
			font-weight: 700;
		}
		main {
			grid-template-rows: none;
			grid-template-columns: minmax(0, 1fr);
			border-radius: 4px;
		}
	}
</style>
