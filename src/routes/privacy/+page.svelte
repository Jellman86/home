<script lang="ts">
	import '@fontsource-variable/familjen-grotesk';
	import '$lib/reset.css';
	import '$lib/plain.css';
	import { base } from '$app/paths';
	import Seo from '$lib/Seo.svelte';
	import { linkedin } from '$lib/site';

	const lastUpdated = '24 December 2026';
</script>

<Seo
	title="Privacy Policy | Pownet"
	description="What pownet.uk does and doesn’t collect, and how private homelab utilities on the domain, including Drive Rsync, use Google data."
	theme="#ffffff"
	card="home"
	cardAlt="The Jellman86 home page with three panels: YA-WAMF in yellow with a blue tit icon, Optimisarr in dark grey with a colourful wave icon, and Hortiplanner in sage green with a ledger icon"
/>

<header><a href="{base}/">Jellman86</a></header>
<main>
	<h1>Privacy policy</h1>
	<p class="summary">
		This policy explains what data is (and is not) collected by the public <b>pownet.uk</b> website and by
		private, personal homelab utilities operated under the <b>pownet.uk</b> domain by Scott Powdrill (Jellman86).
	</p>
	<p class="date">Last updated {lastUpdated}</p>

	<h2>The public website</h2>
	<p>
		<b>pownet.uk</b> is a static personal portfolio site. It does <b>not</b> set cookies, store data in your browser,
		run analytics or telemetry scripts, serve advertisements, use fingerprinting, or sell or share visitor data.
		Because no cookies or tracking storage are used, no cookie consent banner is shown.
	</p>
	<h3>Hosting</h3>
	<p>
		The site is served as static files by GitHub Pages. GitHub may process standard request details, such as
		your IP address and browser, for delivery and abuse prevention under the
		<a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
			GitHub Privacy Statement
		</a>.
	</p>
	<h3>Requests your browser makes elsewhere</h3>
	<p>
		Fonts, pictures and video all come from this site. A few pages ask another service for fresh information.
		Each of these receives your IP address and browser details, as any web request does. No cookies or
		identifiers are sent with them.
	</p>
	<ul>
		<li>
			The YA-WAMF and Optimisarr pages, and Hortiplanner’s setup page, ask GitHub (<code>
				api.github.com
			</code>) for the latest version number.
		</li>
		<li>
			The YA-WAMF front page and visitors page ask the owner’s own bird feeder (<code>
				yetanotherwhosatmyfeeder.pownet.uk
			</code>, served through Cloudflare) how many birds it has seen.
		</li>
		<li>
			The old 3D version of this site at <code>/ship</code> asks GitHub for the latest version of each
			project. Pointing at or opening its YA-WAMF deck asks the bird feeder for recent visitors, and choosing
			a bird loads its photo from there. Its Blueprint view loads a portrait from GitHub Avatars (<code>
				avatars.githubusercontent.com
			</code>).
		</li>
	</ul>
	<h3>Things that stay in your browser</h3>
	<ul>
		<li>A picture you choose on the Optimisarr page is squeezed on your own device. It is never uploaded.</li>
		<li>
			On the old 3D version, the simulations and terminal run locally. Optional encrypted CV decryption uses
			your browser’s Web Crypto API. The terminal’s message command only sends a message if you unlock it with
			a pre-shared key and submit text yourself.
		</li>
		<li>
			The Auspex sign-in page (<code>/auspex/plex-auth</code>) is a static completion screen. No Plex account
			data or tokens are sent to or stored by pownet.uk. Auspex keeps tokens in your device Keychain.
		</li>
	</ul>

	<h2>Personal Google sign-in and homelab utilities</h2>
	<p>
		Certain private, self-hosted utilities operate under the pownet.uk domain strictly for the site owner’s
		personal homelab administration. They are not public multi-user services and do not accept sign-ups from
		the general public.
	</p>
	<h3>Drive Rsync, an encrypted backup utility</h3>
	<p>
		<b>Drive Rsync</b> is a personal encrypted backup tool used solely by the owner to mirror encrypted homelab
		backups to their own Google Drive account.
	</p>
	<ul>
		<li>
			<b>Minimal Google Drive access.</b> It requests only the
			<code>https://www.googleapis.com/auth/drive.file</code> scope. Access is restricted exclusively to the dedicated
			encrypted backup folder and files created by Drive Rsync itself. It cannot view, read, list or modify any
			other files in Google Drive.
		</li>
		<li>
			<b>Local encryption and token storage.</b> Backups are encrypted locally before leaving the homelab. OAuth
			credentials and refresh tokens are stored exclusively on the owner’s private hardware and are never sent to
			pownet.uk or external servers.
		</li>
		<li>
			<b>No third-party sharing or AI training.</b> Google user data accessed by Drive Rsync or any other personal
			utility under pownet.uk is never shared with, transferred to, or sold to third parties, never used for advertising,
			and never used to train generalized AI or machine-learning models.
		</li>
		<li>
			<b>Google API Services User Data Policy.</b> Use of information received from Google APIs adheres to the
			<a href="https://developers.google.com/terms/api-services-user-data-policy">
				Google API Services User Data Policy
			</a>, including the Limited Use requirements.
		</li>
	</ul>
	<h3>Retention and revocation</h3>
	<p>
		Encrypted backups remain in the owner’s Google Drive until deleted by the owner. Google OAuth permissions
		can be revoked at any time in <a href="https://myaccount.google.com/permissions">
			Google Account Permissions
		</a>, and local tokens can be deleted directly on the homelab host.
	</p>

	<h2>Contact</h2>
	<p>
		Questions about this policy, the site or any utility on the domain can go to Scott Powdrill through
		<a href="https://github.com/Jellman86/home/issues">GitHub</a> or <a href={linkedin}>LinkedIn</a>.
	</p>
</main>

<style>
	header,
	main {
		max-width: 760px;
		margin: auto;
		padding-inline: 16px;
	}
	header {
		padding-block: 16px;
		font-size: 26px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}
	header a {
		text-decoration: none;
	}
	main {
		padding-block: 24px 96px;
	}
	h1 {
		font-size: clamp(36px, 5vw, 56px);
		font-weight: 500;
		letter-spacing: -0.03em;
		line-height: 1.05;
	}
	h2 {
		margin-top: 52px;
		padding-top: 18px;
		border-top: 1px solid #d5dadc;
		font-size: 28px;
		font-weight: 500;
		letter-spacing: -0.02em;
	}
	h3 {
		margin-top: 26px;
		font-size: 18px;
		font-weight: 600;
	}
	p,
	ul {
		margin-top: 10px;
	}
	.summary {
		margin-top: 18px;
		font-size: 20px;
	}
	.date {
		color: #525b5f;
	}
	li {
		position: relative;
		padding-left: 20px;
	}
	li + li {
		margin-top: 10px;
	}
	li::before {
		content: '';
		position: absolute;
		top: 0.72em;
		left: 2px;
		width: 7px;
		height: 2px;
		background: currentColor;
	}
	b {
		font-weight: 600;
	}
	code {
		font:
			0.88em ui-monospace,
			Menlo,
			monospace;
		overflow-wrap: anywhere;
	}
</style>
