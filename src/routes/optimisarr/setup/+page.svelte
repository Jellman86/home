<script lang="ts">
	import { base } from '$app/paths';
	import CopyCode from '$lib/CopyCode.svelte';
	import Seo from '$lib/Seo.svelte';
	import { repositories } from '$lib/site';
	import { breadcrumb } from '$lib/structured';

	const docs = `${repositories.optimisarr}/blob/main/docs/setup`;
	const folders = `mkdir -p ./optimisarr-config \\
  /path/to/storage/{media,.optimisarr/work,.optimisarr/trash}
sudo chown -R 1000:1000 ./optimisarr-config /path/to/storage`;
	const run = `docker run -d --name optimisarr \\
  -p 8787:8787 \\
  -e PUID=1000 -e PGID=1000 -e TZ=Europe/London \\
  -e OPTIMISARR_ADMIN_TOKEN='change-this-long-random-token' \\
  -e OPTIMISARR_WORK_DIR=/data/.optimisarr/work \\
  -e OPTIMISARR_TRASH_DIR=/data/.optimisarr/trash \\
  -v ./optimisarr-config:/config \\
  -v /path/to/storage:/data \\
  ghcr.io/jellman86/optimisarr:latest`;
</script>

<Seo
	title="Set up Optimisarr with Docker"
	description="Install Optimisarr with Docker in four steps, with commands to copy and a link to the Unraid guide."
	theme="#17171a"
	icon="optimisarr"
	card="optimisarr"
	cardAlt="A picture split down the middle, original on one side and smaller copy on the other"
	structured={[breadcrumb('optimisarr', 'Optimisarr', '/optimisarr/setup/')]}
/>

<h1>Set it up</h1>
<p class="lead">
	You’ll need Docker and one storage folder that holds your media. Keep a separate backup of anything you
	can’t replace.
</p>
<ol class="numbered steps">
	<li>
		<h2>Make the folders</h2>
		<p>Keeping work and quarantine next to your media lets files move instantly.</p>
		<CopyCode code={folders} label="Folder commands" />
	</li>
	<li>
		<h2>Start it</h2>
		<p>
			Change the token first. For a graphics card, use the file from the
			<a href="{base}/optimisarr/hardware/">hardware page</a>.
		</p>
		<CopyCode code={run} label="Start command" />
	</li>
	<li>
		<h2>Open port 8787</h2>
		<p>
			Setup checks your folders, space and tools. If something’s wrong it tells you how to fix it, and you can
			test again.
		</p>
	</li>
	<li>
		<h2>Try one file</h2>
		<p>Pick a suggestion and see what would happen to it. Finishing setup never starts a job.</p>
	</li>
</ol>
<div class="row">
	<a class="btn" href="{docs}/getting-started.md">Full setup guide</a>
	<a class="btn quiet" href="{docs}/unraid.md">Using Unraid</a>
</div>

<style>
	.steps {
		gap: 32px;
		max-width: 860px;
		margin-top: 34px;
	}
	.steps h2 {
		font-size: 20px;
		font-weight: 600;
		letter-spacing: 0;
		line-height: 34px;
	}
	.row {
		margin-top: 36px;
	}
</style>
