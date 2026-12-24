<script lang="ts">
	import CopyCode from '$lib/CopyCode.svelte';
	import { latestVersion } from '$lib/latest.svelte';
	import Seo from '$lib/Seo.svelte';
	import { repositories } from '$lib/site';
	import { breadcrumb } from '$lib/structured';

	const guide = `${repositories.hortiplanner}/blob/main/docs/setup/getting-started.md`;
	const version = latestVersion('hortiplanner');
	const compose = $derived(`services:
  db:
    image: postgres:18-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: hortiplanner
      POSTGRES_USER: hortiplanner
      POSTGRES_PASSWORD: change-me
    volumes:
      - pgdata:/var/lib/postgresql
    healthcheck:
      test: pg_isready -U hortiplanner -d hortiplanner
      interval: 5s
      retries: 20

  app:
    image: ghcr.io/jellman86/hortiplanner:v${version.current}
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    ports:
      - "127.0.0.1:8080:8080"
    environment:
      ConnectionStrings__Hortiplanner: >-
        Host=db;Database=hortiplanner;
        Username=hortiplanner;Password=change-me
      Passkeys__ServerDomain: localhost
      Passkeys__Origin: http://localhost:8080
      Demo__Enabled: "true"
      TZ: Europe/London

volumes:
  pgdata:`);
</script>

<Seo
	title="Set up Hortiplanner with Docker Compose"
	description="Try the early preview of Hortiplanner on one computer with Docker Compose. Four steps and one file to copy."
	theme="#2b4a3a"
	icon="hortiplanner"
	card="hortiplanner"
	cardAlt="A tray of seedlings beside an open ledger"
	structured={[breadcrumb('hortiplanner', 'Hortiplanner', '/hortiplanner/setup/')]}
/>

<div class="leaf">
	<h1>Set it up</h1>
	<p class="lead">
		It’s an early preview, version {version.current}. Try it alongside your current records and keep backups.
	</p>
	<ol>
		<li>
			<h2>Get Docker running</h2>
			<p>Any small home server will do, or the computer you’re on now.</p>
		</li>
		<li>
			<h2>Save the file and change the password</h2>
			<p>It’s in there twice, and both must match.</p>
		</li>
		<li>
			<h2>Run docker compose up -d</h2>
			<p>Then open <code>localhost:8080</code> on that computer and follow the first-run steps.</p>
		</li>
		<li>
			<h2>Load the example nursery</h2>
			<p>
				Open Settings, then Data and backups to load it and have a poke around. Set
				<code>Demo__Enabled</code> to <code>"false"</code> before adding real records, because records can be cleared
				while it is on.
			</p>
		</li>
	</ol>
	<div class="row"><a class="btn" href={guide}>Full setup guide</a></div>
</div>

<div class="leaf">
	<h2>compose.yaml</h2>
	<CopyCode code={compose} label="Docker Compose file" />
	<p class="note">
		To use phones on the bench you’ll need HTTPS, which the guide covers. Reading scanned invoices needs one
		more small service.
	</p>
</div>

<style>
	ol {
		margin-top: 26px;
		border-top: 2px solid var(--margin);
		counter-reset: step;
	}
	li {
		display: grid;
		grid-template-columns: 40px minmax(0, 1fr);
		padding: 16px 0;
		border-bottom: 1px solid var(--line);
		counter-increment: step;
	}
	li::before {
		content: counter(step);
		grid-row: span 2;
		color: var(--margin);
		font: 600 27px/1 var(--serif);
	}
	li h2 {
		font:
			600 19px/1.4 'Source Sans 3 Variable',
			system-ui,
			sans-serif;
		letter-spacing: 0;
	}
	code {
		font:
			0.88em ui-monospace,
			Menlo,
			monospace;
	}
</style>
