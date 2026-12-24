<script lang="ts">
	import '@fontsource-variable/familjen-grotesk';
	import '$lib/reset.css';
	import '$lib/plain.css';
	import { base } from '$app/paths';

	const places = [
		{ path: '/', name: 'Home' },
		{ path: '/yawamf/', name: 'YA-WAMF' },
		{ path: '/optimisarr/', name: 'Optimisarr' },
		{ path: '/hortiplanner/', name: 'Hortiplanner' }
	];
</script>

<svelte:head>
	<title>Page not found | Jellman86</title>
	<meta name="robots" content="noindex" />
	<meta name="theme-color" content="#ffffff" />
	<link rel="icon" href="{base}/favicon.svg" type="image/svg+xml" />
</svelte:head>

<main>
	<h1>There’s nothing at this address.</h1>
	<p>It may have moved when I rebuilt the site. Try one of these.</p>
	<ul>
		{#each places as place (place.path)}
			<li><a href="{base}{place.path}">{place.name}</a></li>
		{/each}
	</ul>
	<p class="ship">Looking for the spaceship? <a href="{base}/ship/">It’s docked over here.</a></p>
</main>

<style>
	main {
		max-width: 720px;
		padding: clamp(40px, 12vh, 140px) clamp(16px, 6vw, 96px);
	}

	h1 {
		font-size: clamp(36px, 5vw, 60px);
		font-weight: 500;
		letter-spacing: -0.03em;
		line-height: 1.05;
	}

	p {
		margin-top: 16px;
		font-size: 20px;
	}

	ul {
		margin-top: 28px;
		border-top: 1px solid #d5dadc;
	}

	li a {
		display: block;
		padding: 14px 0;
		border-bottom: 1px solid #d5dadc;
		font-size: 22px;
		text-decoration: none;
	}

	li a:hover {
		text-decoration: underline;
	}

	.ship {
		color: #525b5f;
		font-size: 17px;
	}
</style>
