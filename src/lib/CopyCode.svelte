<script lang="ts">
	let { code, label }: { code: string; label: string } = $props();
	let block = $state<HTMLPreElement>();
	let phase = $state<'idle' | 'done' | 'manual'>('idle');
	let timer: ReturnType<typeof setTimeout>;
	const words = { idle: 'Copy', done: 'Copied', manual: 'Press copy' };

	async function copy() {
		try {
			await navigator.clipboard.writeText(code);
			phase = 'done';
		} catch {
			// Clipboard refused: select the text so the visitor's own copy works.
			if (block) getSelection()?.selectAllChildren(block);
			phase = 'manual';
		}
		clearTimeout(timer);
		timer = setTimeout(() => (phase = 'idle'), 2500);
	}
</script>

<div class="code">
	<button type="button" onclick={copy} aria-label="{words[phase]}: {label}">{words[phase]}</button>
	<!-- Scrolls sideways on phones, so it has to take keyboard focus. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<pre bind:this={block} tabindex="0" aria-label={label}>{code}</pre>
	<span class="sr-only" role="status">{phase === 'done' ? 'Copied' : ''}</span>
</div>
