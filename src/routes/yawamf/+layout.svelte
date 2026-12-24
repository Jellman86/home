<script lang="ts">
	import '@fontsource-variable/gabarito';
	import '@fontsource-variable/figtree';
	import '$lib/reset.css';
	import '$lib/yawamf/site.css';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { latestVersion } from '$lib/latest.svelte';
	import { navigation, repositories } from '$lib/site';

	let { children } = $props();
	const version = latestVersion('yawamf');
	const repository = repositories.yawamf;
</script>

<a class="skip" href="#content">Skip to content</a>
<header>
	<a class="name" href="{base}/yawamf/">
		<img
			src="{base}/media/yawamf/icon-96.webp"
			alt=""
			width="44"
			height="44"
			style:view-transition-name="icon-yawamf"
		/>
		YA-WAMF
	</a>
	<nav aria-label="YA-WAMF">
		{#each navigation.yawamf as item (item.path)}
			<a href="{base}{item.path}" aria-current={page.url.pathname === base + item.path ? 'page' : undefined}>
				{item.label}
			</a>
		{/each}
	</nav>
</header>
<main id="content">{@render children()}</main>
<footer>
	<p><b>Yet Another WhosAtMyFeeder</b><br />Version {version.current}. Free and open source.</p>
	<div class="links">
		<a href="https://yetanotherwhosatmyfeeder.pownet.uk">Live feeder</a>
		<a href="{repository}/blob/main/docs/index.md">Docs</a>
		<a href={repository}>Source on GitHub</a>
		<a href="{base}/privacy" data-sveltekit-reload>Privacy</a>
		<a href="{base}/" data-sveltekit-reload>Made by Jellman86</a>
	</div>
</footer>

<style>
	header {
		display: flex;
		align-items: center;
		gap: 10px 24px;
		padding: 14px var(--gutter);
	}
	.name {
		display: flex;
		align-items: center;
		gap: 12px;
		margin-right: auto;
		font: 700 25px var(--round);
		text-decoration: none;
	}
	.name img {
		border-radius: 11px;
	}
	nav {
		display: flex;
		gap: 4px;
	}
	nav a {
		flex: none;
		padding: 10px 15px;
		border-radius: 99px;
		font-size: 16px;
		font-weight: 600;
		text-decoration: none;
	}
	nav a:hover {
		background: var(--pale);
	}
	nav [aria-current] {
		background: var(--navy);
		color: #fff;
	}
	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px 28px;
		padding: 36px var(--gutter) 48px;
		background: var(--navy);
		color: #fff;
	}
	footer p {
		margin-right: auto;
	}
	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 24px;
	}
	footer a {
		padding: 8px 0;
	}

	@media (max-width: 1000px) {
		header {
			flex-wrap: wrap;
		}
		nav {
			flex-basis: 100%;
			flex-wrap: wrap;
			margin-inline: -10px;
		}
		nav a {
			padding: 9px 12px;
		}
	}

	@media (max-width: 920px) {
		footer p {
			flex-basis: 100%;
		}
	}
</style>
