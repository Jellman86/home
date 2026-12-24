<script lang="ts">
	import { base } from '$app/paths';
	import CopyCode from '$lib/CopyCode.svelte';
	import Seo from '$lib/Seo.svelte';
	import { repositories } from '$lib/site';
	import { breadcrumb } from '$lib/structured';

	const files = `${repositories.optimisarr}/blob/main`;
	const renderDevice = `devices:
  - /dev/dri:/dev/dri
group_add:
  - "\${RENDER_GID}"   # stat -c '%g' /dev/dri/renderD128`;
	const options = [
		{
			name: 'NVIDIA graphics',
			file: 'compose.nvidia.example.yml',
			encoder: 'NVENC',
			about: 'You’ll need the NVIDIA container runtime on the host.',
			settings: `environment:
  NVIDIA_VISIBLE_DEVICES: "all"
  NVIDIA_DRIVER_CAPABILITIES: "compute,video,utility"
deploy:
  resources:
    reservations:
      devices:
        - driver: nvidia
          count: 1
          capabilities: [gpu]`
		},
		{
			name: 'Intel graphics',
			file: 'compose.intel-qsv.example.yml',
			encoder: 'Quick Sync',
			about: 'The graphics built into many Intel processors will do.',
			settings: renderDevice
		},
		{
			name: 'AMD graphics',
			file: 'compose.vaapi.example.yml',
			encoder: 'VA-API',
			about: 'This one works for Intel too, if Quick Sync gives you trouble.',
			settings: renderDevice
		},
		{
			name: 'Just a processor',
			file: 'compose.cpu.example.yml',
			encoder: 'x264, x265 and SVT-AV1',
			about: 'Slower, but it runs anywhere and needs nothing extra.',
			settings: null
		}
	];
	let chosen = $state.raw(options[1]);
</script>

<Seo
	title="Optimisarr hardware: NVIDIA, Intel, AMD or CPU"
	description="Pick the graphics in your server and get the right Docker Compose file for NVENC, Quick Sync, VA-API or CPU encoding."
	theme="#17171a"
	icon="optimisarr"
	card="optimisarr"
	cardAlt="A picture split down the middle, original on one side and smaller copy on the other"
	structured={[breadcrumb('optimisarr', 'Optimisarr', '/optimisarr/hardware/')]}
/>

<h1>What’s in your server?</h1>
<p class="lead">
	Pick one and you’ll get the right starting file. Optimisarr proves each encoder with a real test encode
	before it relies on it.
</p>
<div class="pick" role="group" aria-label="Hardware">
	{#each options as option (option.name)}
		<button type="button" aria-pressed={chosen === option} onclick={() => (chosen = option)}>
			{option.name}
		</button>
	{/each}
</div>
<div class="panel choice">
	<div aria-live="polite">
		<h2>{chosen.encoder}</h2>
		<p>{chosen.about}</p>
		<div class="row"><a class="btn" href="{files}/{chosen.file}">Get the compose file</a></div>
	</div>
	{#if chosen.settings}
		<CopyCode code={chosen.settings} label="Settings for {chosen.name}" />
	{:else}
		<p class="none">No extra settings. The file works as it is.</p>
	{/if}
</div>

<section class="block helpers">
	<div>
		<h2>Borrow the faster machine in the other room</h2>
		<p class="lead">
			Pair a Mac, a Windows PC or another Linux box and it takes on the encoding. It works on its own copy and
			can’t touch your originals.
		</p>
		<ol class="numbered">
			<li>
				<h3>Get a code</h3>
				<p>Open Settings, then Remote workers. It lasts five minutes.</p>
			</li>
			<li>
				<h3>Install the helper</h3>
				<p>Enter your server’s address and the code.</p>
			</li>
			<li>
				<h3>Choose where work goes</h3>
				<p>Each library can use the server, prefer a helper or wait for one.</p>
			</li>
		</ol>
	</div>
	<div class="pair">
		<a class="shot" href="{base}/media/optimisarr/mac.webp">
			<img
				src="{base}/media/optimisarr/mac.webp"
				width="640"
				height="1034"
				loading="lazy"
				alt="The Mac menu bar app part way through an encode, using sample media"
			/>
		</a>
		<a class="shot" href="{base}/media/optimisarr/windows.webp">
			<img
				src="{base}/media/optimisarr/windows.webp"
				width="640"
				height="1106"
				loading="lazy"
				alt="The Windows tray app part way through an encode, using sample media"
			/>
		</a>
	</div>
</section>

<style>
	.choice {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
		gap: 24px;
		min-height: 300px;
		margin-top: 16px;
	}
	.choice p {
		margin-top: 8px;
		color: var(--muted);
	}
	.choice .row {
		margin-top: 20px;
	}
	.none {
		align-self: center;
		justify-self: center;
	}
	.helpers {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.3fr);
		gap: clamp(24px, 4vw, 56px);
		align-items: center;
	}
	.pair {
		display: flex;
		align-items: flex-start;
		gap: 16px;
	}
	.pair a {
		width: calc(50% - 8px);
	}
	.pair img {
		width: 100%;
		border-radius: 14px;
	}

	@media (max-width: 1080px) {
		.choice,
		.helpers {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (max-width: 600px) {
		.pair {
			flex-direction: column;
			align-items: center;
		}
		.pair a {
			width: min(100%, 340px);
		}
	}
</style>
