<script lang="ts">
	import { base } from '$app/paths';

	const lastUpdated = '22 December 2026';

	$effect(() => {
		document.documentElement.style.backgroundColor = '#0a1026';
		document.body.style.backgroundColor = '#0a1026';
	});
</script>

<svelte:head>
	<title>Privacy Policy | Pownet</title>
	<meta
		name="description"
		content="Privacy policy for pownet.uk and private personal homelab utilities operated under the pownet.uk domain, including Drive Rsync."
	/>
	<link rel="canonical" href="https://pownet.uk/privacy" />
	<meta property="og:url" content="https://pownet.uk/privacy" />
	<meta property="og:title" content="Privacy Policy | Pownet" />
	<meta
		property="og:description"
		content="Privacy policy for pownet.uk and private personal homelab utilities operated under the pownet.uk domain, including Drive Rsync."
	/>
	<meta name="twitter:title" content="Privacy Policy | Pownet" />
	<meta
		name="twitter:description"
		content="Privacy policy for pownet.uk and private personal homelab utilities operated under the pownet.uk domain, including Drive Rsync."
	/>
	<meta name="theme-color" content="#0a1026" />
</svelte:head>

<div class="privacy-shell relative min-h-screen w-full text-blue-100 selection:bg-blue-500/30 selection:text-white">
	<!-- Subtle Blueprint Grid Backdrop -->
	<div class="privacy-grid fixed inset-0 pointer-events-none" aria-hidden="true"></div>
	<div class="privacy-glow fixed inset-0 pointer-events-none" aria-hidden="true"></div>

	<div class="relative z-10 mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
		<article class="relative overflow-hidden rounded-lg border border-blue-500/30 bg-slate-950/85 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.75)] backdrop-blur-md">
			<!-- Inset registration mark matching the Blueprint panel -->
			<svg
				class="pointer-events-none absolute right-2.5 bottom-2.5 z-10 h-5 w-5 rotate-180 text-blue-400 opacity-40"
				viewBox="0 0 32 32"
				aria-hidden="true"
			>
				<path d="M0,0 L12,0 M0,0 L0,12" fill="none" stroke="currentColor" stroke-width="2" />
				<rect x="4" y="4" width="2" height="2" fill="currentColor" />
			</svg>

			<!-- Technical Header Bar -->
			<header class="flex flex-wrap items-center justify-between gap-3 border-b border-blue-500/30 bg-gradient-to-r from-blue-900/25 to-transparent px-4 py-2.5 font-mono">
				<div class="flex items-center gap-3">
					<div class="flex gap-0.5 opacity-70" aria-hidden="true">
						<div class="h-4 w-1 bg-blue-500"></div>
						<div class="h-4 w-1 bg-blue-500 opacity-60"></div>
						<div class="h-4 w-1 bg-blue-500 opacity-30"></div>
					</div>
					<div class="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-300">
						<a href="{base}/" class="text-blue-400 transition-colors hover:text-blue-200 focus:outline-none focus-visible:underline">POWNET</a>
						<span class="opacity-30" aria-hidden="true">//</span>
						<span>Privacy</span>
					</div>
				</div>

				<nav aria-label="Breadcrumb">
					<a
						href="{base}/"
						class="inline-flex items-center gap-1.5 rounded border border-blue-500/30 bg-blue-950/40 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-blue-300 transition-colors hover:border-blue-400/60 hover:bg-blue-900/40 hover:text-blue-100 focus:outline-none focus-visible:ring-1 focus-visible:ring-blue-400"
					>
						<span aria-hidden="true">&larr;</span>
						<span>Back to Home</span>
					</a>
				</nav>
			</header>

			<!-- Document Body -->
			<main class="space-y-10 p-6 sm:p-10 md:p-12">
				<!-- Title & Summary -->
				<div class="space-y-4 border-b border-blue-500/20 pb-8">
					<p class="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-blue-400 opacity-90">
						<span class="h-px w-2 bg-blue-500" aria-hidden="true"></span>
						<span>Policy Document</span>
					</p>
					<h1 class="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
						Privacy Policy
					</h1>
					<p class="max-w-2xl font-display text-base leading-relaxed text-blue-100/85">
						This policy explains what data is (and is not) collected by the public
						<code class="mono-chip">pownet.uk</code> website and by private, personal homelab utilities
						operated under the <code class="mono-chip">pownet.uk</code> domain by Scott Powdrill.
					</p>
					<div class="flex flex-wrap gap-x-6 gap-y-2 pt-1 font-mono text-[11px] text-blue-300/80">
						<span>
							<span class="text-blue-400/80">LAST UPDATED:</span> {lastUpdated}
						</span>
						<span>
							<span class="text-blue-400/80">OPERATOR:</span> Scott Powdrill (jellman86)
						</span>
					</div>
				</div>

				<!-- Section 1: Public Website -->
				<section aria-labelledby="public-site-heading" class="space-y-4">
					<h2 id="public-site-heading" class="section-heading">
						<span class="section-index">01</span>
						<span>The Public Website (pownet.uk)</span>
					</h2>
					<div class="prose-block">
						<p>
							<code class="mono-chip">pownet.uk</code> is a static personal portfolio site. It does
							<strong>not</strong> set cookies, store data in <code class="mono-chip">localStorage</code>
							or <code class="mono-chip">sessionStorage</code>, run analytics or telemetry scripts, serve
							advertisements, use fingerprinting, or sell or share visitor data. Because no cookies or
							tracking storage are used, no cookie consent banner is shown.
						</p>
						<ul class="detail-list">
							<li>
								<strong>Static hosting:</strong> The site is served as static files via GitHub Pages.
								GitHub may process standard HTTP request metadata (such as IP address and user agent)
								for delivery and abuse prevention under the
								<a
									href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"
									target="_blank"
									rel="noopener noreferrer"
									class="policy-link"
								>GitHub Privacy Statement</a>.
							</li>
							<li>
								<strong>External assets:</strong> Site fonts (<code class="mono-chip">Space Grotesk</code>
								and <code class="mono-chip">JetBrains Mono</code>) and project icons are self-hosted with
								the site. The home page asks GitHub
								(<code class="mono-chip">api.github.com</code>) for the latest release of each project.
								Pointing at or opening the YA-WAMF deck asks the owner&rsquo;s own bird feeder
								(<code class="mono-chip">yetanotherwhosatmyfeeder.pownet.uk</code>, served through Cloudflare) for
								recent visitors, and choosing a bird loads its photo from there. The Blueprint view loads a
								portrait from GitHub Avatars (<code class="mono-chip">avatars.githubusercontent.com</code>).
								Each of these receives your IP address and browser details, as any web request does.
								No cookies or identifiers are sent with them.
							</li>
							<li>
								<strong>Client-side features:</strong> The background simulations and interactive
								Terminal theme run locally in your browser. Optional encrypted CV decryption uses your
								browser&rsquo;s Web Crypto API locally; the terminal&rsquo;s message command only sends
								a message if you unlock it with a pre-shared key and submit text yourself.
							</li>
							<li>
								<strong>Auspex OAuth handoff (<code class="mono-chip">/auspex/plex-auth</code>):</strong>
								A static completion screen only. No Plex account data or tokens are transmitted to or
								stored by <code class="mono-chip">pownet.uk</code>; Auspex keeps tokens locally in your
								device Keychain.
							</li>
						</ul>
					</div>
				</section>

				<!-- Section 2: Personal Google OAuth & Homelab Utilities -->
				<section aria-labelledby="homelab-utilities-heading" class="space-y-4">
					<h2 id="homelab-utilities-heading" class="section-heading">
						<span class="section-index">02</span>
						<span>Personal Google OAuth &amp; Homelab Utilities</span>
					</h2>
					<div class="prose-block">
						<p>
							Certain private, self-hosted utilities operate under the <code class="mono-chip">pownet.uk</code>
							domain strictly for the site owner&rsquo;s personal homelab administration. They are not
							public multi-user services and do not accept sign-ups from the general public.
						</p>

						<div class="rounded border border-blue-500/25 bg-blue-950/35 p-4 sm:p-5 space-y-3">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<h3 class="font-mono text-xs font-bold uppercase tracking-[0.2em] text-blue-300">
									Drive Rsync (Encrypted Backup Utility)
								</h3>
								<span class="rounded border border-blue-500/30 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] text-blue-300">
									scope: drive.file
								</span>
							</div>
							<p class="text-sm leading-relaxed text-blue-100/85">
								<strong>Drive Rsync</strong> is a personal encrypted backup tool used solely by the
								owner to mirror encrypted homelab backups to their own Google Drive account.
							</p>
							<ul class="detail-list text-sm">
								<li>
									<strong>Minimal Google Drive access:</strong> Requests only the
									<code class="mono-chip">https://www.googleapis.com/auth/drive.file</code> scope.
									Access is restricted exclusively to the dedicated encrypted backup folder and files
									created by Drive Rsync itself; it cannot view, read, list, or modify any other files
									in Google Drive.
								</li>
								<li>
									<strong>Local encryption &amp; token storage:</strong> Backup payloads are encrypted
									locally before leaving the homelab. OAuth credentials and refresh tokens are stored
									exclusively on the owner&rsquo;s private hardware and are never sent to
									<code class="mono-chip">pownet.uk</code> or external servers.
								</li>
								<li>
									<strong>No third-party sharing or AI training:</strong> Google user data accessed by
									Drive Rsync or any other personal utility under <code class="mono-chip">pownet.uk</code>
									is never shared with, transferred to, or sold to third parties, never used for
									advertising, and never used to train generalized AI or machine-learning models.
								</li>
								<li>
									<strong>Google API Services User Data Policy:</strong> Use of information received
									from Google APIs adheres to the
									<a
										href="https://developers.google.com/terms/api-services-user-data-policy"
										target="_blank"
										rel="noopener noreferrer"
										class="policy-link"
									>Google API Services User Data Policy</a>, including the Limited Use requirements.
								</li>
							</ul>
						</div>

						<p>
							<strong>Retention &amp; revocation:</strong> Encrypted backups remain in the owner&rsquo;s
							Google Drive until deleted by the owner. Google OAuth permissions can be revoked at any
							time in
							<a
								href="https://myaccount.google.com/permissions"
								target="_blank"
								rel="noopener noreferrer"
								class="policy-link"
							>Google Account Permissions</a>, and local tokens can be deleted directly on the homelab host.
						</p>
					</div>
				</section>

				<!-- Section 3: Contact -->
				<section aria-labelledby="contact-heading" class="space-y-4">
					<h2 id="contact-heading" class="section-heading">
						<span class="section-index">03</span>
						<span>Contact</span>
					</h2>
					<div class="prose-block">
						<p>
							If you have questions about this privacy policy, <code class="mono-chip">pownet.uk</code>,
							or any utility associated with this domain, you can reach Scott Powdrill via:
						</p>
						<div class="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
							<a
								href="https://github.com/Jellman86/home/issues"
								target="_blank"
								rel="noopener noreferrer"
								class="contact-card"
							>
								<span class="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">GitHub</span>
								<span class="font-mono text-xs text-blue-100">github.com/Jellman86</span>
							</a>
							<a
								href="https://www.linkedin.com/in/scott-powdrill-3b727b10b/"
								target="_blank"
								rel="noopener noreferrer"
								class="contact-card"
							>
								<span class="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400">LinkedIn</span>
								<span class="font-mono text-xs text-blue-100">Scott Powdrill</span>
							</a>
						</div>
					</div>
				</section>
			</main>

			<!-- Card Footer -->
			<footer class="flex flex-wrap items-center justify-between gap-2 border-t border-blue-500/25 bg-blue-950/25 px-6 py-3.5 font-mono text-[10px] uppercase tracking-[0.18em] text-blue-300/70 sm:px-10">
				<span>pownet.uk &middot; Scott Powdrill</span>
				<a href="{base}/" class="text-blue-400 transition-colors hover:text-blue-200 focus:outline-none focus-visible:underline">
					Return to pownet.uk
				</a>
			</footer>
		</article>
	</div>
</div>

<style>
	.privacy-shell {
		background-color: #0a1026;
	}

	.privacy-grid {
		background-image:
			linear-gradient(rgba(30, 58, 138, 0.14) 1px, transparent 1px),
			linear-gradient(90deg, rgba(30, 58, 138, 0.14) 1px, transparent 1px);
		background-size: 40px 40px;
	}

	.privacy-glow {
		background:
			radial-gradient(circle at 20% 10%, rgba(59, 130, 246, 0.14), transparent 36rem),
			radial-gradient(circle at 85% 85%, rgba(30, 64, 175, 0.16), transparent 34rem);
	}

	.section-heading {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.8rem;
		font-weight: 700;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: #93c5fd;
	}

	.section-index {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: 1px solid rgba(59, 130, 246, 0.35);
		background: rgba(23, 37, 84, 0.55);
		padding: 0.15rem 0.45rem;
		font-size: 0.7rem;
		color: #60a5fa;
	}

	.prose-block {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		border-left: 2px solid rgba(59, 130, 246, 0.25);
		padding-left: 1rem;
		font-family: 'Space Grotesk', system-ui, sans-serif;
		font-size: 0.96rem;
		line-height: 1.7;
		color: rgba(219, 234, 254, 0.88);
	}

	.detail-list {
		margin: 0;
		padding-left: 1.15rem;
		list-style-type: disc;
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
	}

	.detail-list li::marker {
		color: #60a5fa;
	}

	.mono-chip {
		border-radius: 0.25rem;
		border: 1px solid rgba(59, 130, 246, 0.25);
		background: rgba(23, 37, 84, 0.5);
		padding: 0.08rem 0.35rem;
		font-family: 'JetBrains Mono', monospace;
		font-size: 0.84em;
		color: #bfdbfe;
	}

	.policy-link {
		color: #93c5fd;
		text-decoration: underline;
		text-decoration-color: rgba(147, 197, 253, 0.45);
		text-underline-offset: 3px;
		transition: color 150ms ease, text-decoration-color 150ms ease;
	}

	.policy-link:hover {
		color: #ffffff;
		text-decoration-color: #93c5fd;
	}

	.contact-card {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		border: 1px solid rgba(59, 130, 246, 0.3);
		background: rgba(23, 37, 84, 0.35);
		padding: 0.85rem 1rem;
		transition: background-color 150ms ease, border-color 150ms ease;
	}

	.contact-card:hover {
		border-color: rgba(96, 165, 250, 0.6);
		background: rgba(30, 58, 138, 0.4);
	}

	.contact-card:focus-visible {
		outline: 2px solid #60a5fa;
		outline-offset: 2px;
	}
</style>
