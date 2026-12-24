<script lang="ts">
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import { origin } from './site';

	type Props = {
		title: string;
		description: string;
		theme: string;
		/** Folder in static/media holding the icon, or none for the site mark. */
		icon?: string;
		/** Share card in static/media/share. */
		card: string;
		cardAlt: string;
		structured?: object[];
	};
	let { title, description, theme, icon, card, cardAlt, structured = [] }: Props = $props();

	const url = $derived(origin + page.url.pathname.slice(base.length));
	const image = $derived(`${origin}/media/share/${card}.jpg`);
	const json = $derived(
		JSON.stringify({ '@context': 'https://schema.org', '@graph': structured }).replaceAll('<', '\\u003c')
	);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta name="theme-color" content={theme} />
	{#if icon}
		<link rel="icon" href="{base}/media/{icon}/touch.png" type="image/png" sizes="180x180" />
		<link rel="apple-touch-icon" href="{base}/media/{icon}/touch.png" />
	{:else}
		<link rel="icon" href="{base}/favicon.svg" type="image/svg+xml" />
	{/if}
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Jellman86" />
	<meta property="og:locale" content="en_GB" />
	<meta property="og:url" content={url} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content={image} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={cardAlt} />
	<meta name="twitter:card" content="summary_large_image" />
	{#if structured.length}
		{@html `<script type="application/ld+json">${json}</` + 'script>'}
	{/if}
</svelte:head>
