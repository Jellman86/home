<script lang="ts">
	import '@fontsource/space-grotesk/300.css';
	import '@fontsource/space-grotesk/400.css';
	import '@fontsource/space-grotesk/500.css';
	import '@fontsource/space-grotesk/600.css';
	import '@fontsource/space-grotesk/700.css';
	import '@fontsource/jetbrains-mono/400.css';
	import '@fontsource/jetbrains-mono/700.css';
	import '../../app.css';

	let { children } = $props();
</script>

<!-- Other parts of the site have their own global styles, so links out of here
     load a fresh page instead of mixing the two. -->
<div class="contents" data-sveltekit-reload>{@render children()}</div>
