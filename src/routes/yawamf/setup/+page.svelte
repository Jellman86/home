<script lang="ts">
	import CopyCode from '$lib/CopyCode.svelte';
	import Seo from '$lib/Seo.svelte';
	import { repositories } from '$lib/site';
	import { breadcrumb } from '$lib/structured';

	const guide = `${repositories.yawamf}/blob/main/docs/setup/getting-started.md`;
	const hardware = [
		{ name: 'Not sure yet', tag: 'latest', hint: 'This works with everything. It’s a bigger download.' },
		{ name: 'Just a processor', tag: 'latest-cpu', hint: 'The smallest download. Fine for most feeders.' },
		{
			name: 'Intel graphics or NPU',
			tag: 'latest-intel',
			hint: 'You’ll also need to pass the Intel device through. The guide shows how.'
		},
		{
			name: 'NVIDIA graphics',
			tag: 'latest-cuda',
			hint: 'You’ll also need to pass the graphics card through. The guide shows how.'
		}
	];
	let chosen = $state.raw(hardware[0]);

	const download = `mkdir ya-wamf && cd ya-wamf
B=https://raw.githubusercontent.com/Jellman86/YetAnother-WhosAtMyFeeder/main
curl -fLO $B/docker-compose.monolith.yml
curl -fLO $B/.env.example
cp .env.example .env`;
	// The variable really is spelled this way in the project.
	const settings = $derived(`YAWAMF_MONALITHIC_TAG=${chosen.tag}
DOCKER_NETWORK=frigate
FRIGATE_URL=http://frigate:5000
MQTT_SERVER=mosquitto
MQTT_PORT=1883
TZ=Europe/London
PUID=1000
PGID=1000`);
	const start = `mkdir -p config data
sudo chown -R "$(id -u):$(id -g)" config data
docker compose -f docker-compose.monolith.yml up -d`;
</script>

<Seo
	title="Set up YA-WAMF with Frigate and Docker"
	description="Pick your hardware and copy the commands to run YA-WAMF next to Frigate. Four steps, with settings for CPU, Intel and NVIDIA."
	theme="#ffd93b"
	icon="yawamf"
	card="yawamf"
	cardAlt="A robin at a garden feeder, boxed and labelled European robin, 99.7%"
	structured={[breadcrumb('yawamf', 'YA-WAMF', '/yawamf/setup/')]}
/>

<div class="wrap sheet">
	<h1>Set up your own</h1>
	<p class="lead">You’ll need a camera in Frigate with bird detection on, an MQTT broker and Docker.</p>
	<h2 id="hardware">What will it run on?</h2>
	<div class="pick" role="group" aria-labelledby="hardware">
		{#each hardware as option (option.tag)}
			<button type="button" aria-pressed={chosen === option} onclick={() => (chosen = option)}>
				{option.name}
			</button>
		{/each}
	</div>
	<ol>
		<li>
			<div>
				<h3>Download two files</h3>
				<p>One describes the app, the other holds your settings.</p>
			</div>
			<CopyCode code={download} label="Download commands" />
		</li>
		<li>
			<div>
				<h3>Fill in your settings</h3>
				<p>
					Open <code>.env</code> and change these to match your network.
					<code>DOCKER_NETWORK</code> must be the existing Docker network Frigate and your MQTT broker are on,
					and <code>PUID</code>/<code>PGID</code> should match the numbers from <code>id -u</code> and
					<code>id -g</code>.
					<span aria-live="polite">{chosen.hint}</span>
				</p>
			</div>
			<CopyCode code={settings} label="Settings" />
		</li>
		<li>
			<div>
				<h3>Start it</h3>
				<p>The first lines give it somewhere to keep your photos and history.</p>
			</div>
			<CopyCode code={start} label="Start commands" />
		</li>
		<li>
			<div>
				<h3>Open port 9852</h3>
				<p>Choose a password, test the camera connection and pick a model.</p>
			</div>
			<div><a class="btn" href={guide}>Full setup guide</a></div>
		</li>
	</ol>
</div>

<style>
	h2 {
		margin-top: 34px;
		font-size: 24px;
		letter-spacing: -0.01em;
	}
	.pick {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 10px;
		margin-top: 16px;
	}
	.pick button {
		min-height: 74px;
		padding: 8px;
		border-radius: 18px;
		background: #fff;
		font-weight: 700;
	}
	.pick button:hover {
		background: var(--pale);
	}
	.pick button[aria-pressed='true'] {
		background: var(--navy);
		color: #fff;
	}
	ol {
		display: grid;
		gap: clamp(30px, 4vw, 52px);
		margin-top: 44px;
	}
	li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr);
		gap: 10px clamp(24px, 4vw, 64px);
		padding-top: 18px;
		border-top: 3px solid var(--navy);
	}
	li p {
		margin-top: 6px;
	}
	code {
		font:
			0.9em ui-monospace,
			Menlo,
			monospace;
	}

	@media (max-width: 800px) {
		.pick {
			grid-template-columns: 1fr 1fr;
		}
		li {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
