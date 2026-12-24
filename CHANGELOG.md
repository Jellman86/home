# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added
- **A site for each project**: YA-WAMF, Optimisarr and Hortiplanner each have several pages with their own look and something to try. Guess birds against the model, squeeze a picture of your own, or work a tray of seedlings and watch the book fill in.
- **A plain homepage**: One panel per project and nothing else. It loads without any JavaScript.
- **Sharing and search**: Every page has its own title, description and share picture. There is a sitemap and a proper not found page.
- **Living ship** — The three rooms are rebuilt at true scale with real depth, shadows and window surrounds. The aviary holds the birds seen at the real feeder this week, the media lab re-encodes a frame in your browser, and the glasshouse follows the UK season. Supply craft dock for recent releases. Optional sound adds a drive hum and recorded birdsong. There are more things to find in the terminal, and in the rooms.
- **A livelier sky** — Every region now has its own world: Saturn from the far side, a cooling lava planet, a black hole that bends the nebula, a pulsar and a wandering ice world. Ten kinds of event happen at random, the first within about twenty seconds, including comets, convoys, wrecks, an old probe and supernovae. Drifting dust and a view that leans with the pointer give the exterior real depth. The Nebula button remains, and now works through all the main sights.
- **Quieter controls** — One bar replaces the twelve boxed buttons, and lights on the ship open the rooms directly.
- **Meridian homepage** — Explore a ship with three working rooms, a service terminal and a changing starfield. Project buttons reveal repository and demo links. Warp visits four additional regions, with instant travel when motion is paused. Blueprint remains available at `?view=blueprint`.
- **Hortiplanner Link & Living Glasshouse Backdrop**: Replaced Auspex in the portfolio links with [Hortiplanner](https://github.com/Jellman86/hortiplanner) (bundled icon from Hortiplanner's field ledger mark, `cat hortiplanner.md` in Terminal mode). Hovering or focusing Hortiplanner transitions the sky into an animated conservatory bay (`HortiplannerPresence.svelte` + `src/lib/hortiplanner/botany.ts`) with architectural glasshouse mullions, drifting sunbeams, floating pollen motes, subtle nursery ledger marginalia, and procedural rosemary, sweet pea, salvia, and fern specimens that grow, unfurl leaves/tendrils/blooms, and sway gently in both Blueprint dark and light themes (with a still mature illustration under `prefers-reduced-motion`). Added deterministic regression tests in `tests/hortiplanner.test.mjs`.
- **Privacy Policy Page (`/privacy`)**: Added a dedicated, prerendered `/privacy` route matching the Blueprint dark aesthetic, covering `pownet.uk` (no cookies, analytics, or tracking) and private personal homelab / Google OAuth utilities (including `Drive Rsync` and its narrow `drive.file` scope). Linked unobtrusively from the home page footer and accessible from Terminal mode via `privacy` / `cat privacy.txt`.
- **Route & Metadata Regression Tests**: Added `tests/site.test.mjs` covering single per-route head metadata, `/privacy` disclosures and links, and inline avatar grain hygiene.
- **Galaxy Background**: The page now rests on a simulated spiral galaxy rather than the flock. Tens of thousands of stars are integrated on the GPU every frame under a galactic potential (soft core, flat rotation curve) with a weak rotating spiral perturbation, so the inside turns faster than the rim and the arms are a density wave the stars stream through. Two populations: old stars orbit forever and are smooth; young stars are born on the arms, blue, and fade as they shear away. A baked nebula with dust lanes rotates with the pattern, a scrim pulls the page toward black, and a few spiky foreground stars sit in front. It does not react to the mouse.
- **YA-WAMF Background**: Hovering or keyboard-focusing the YA-WAMF link swaps the galaxy for the flock; leaving brings the galaxy back.
- **Optimisarr Project Link**: Added Optimisarr to the links list.
- **Per-Project Background Modes**: Hovering or keyboard-focusing the Optimisarr link resolves the flock into a macroblock grid, evoking a video encode, and eases back to boids on leave. Implemented as a render-time blend over the existing simulation, so the flock keeps running underneath and no second scene is needed.
- **Reduced-Motion Support**: Added `prefers-reduced-motion` handling so the boid simulation renders a single still frame instead of animating, and responds live when the preference changes.
- **Social Sharing Metadata**: Added Open Graph and Twitter card tags plus a canonical URL, so shared links render a card rather than a bare URL.
- **Blueprint Sky Cycle Toggle**: Added a dedicated Blueprint control to switch between overlay-heavy Blueprint backgrounds and full sky-cycle rendering.
- **Day/Night Sky Shader**: Added a procedural skybox cycle with night-gated stars and atmospheric transitions.
- **Milky Way Band Pass**: Added a diagonal Milky Way lane with clustered density, dust-lane attenuation, and bright/dark side asymmetry for a more natural galactic look.
- **Theme-State Background Remounting**: Added sky-mode-aware boid layer remounting to ensure clean transitions when toggling sky-cycle mode.
- **Terminal Observation Escalation**: Added observer recruitment escalation under typing pressure, including shake/flash behavior ramps.

### Changed
- **The ship has moved to `/ship/`**: Meridian and Blueprint still work there, but they are no longer the first thing you see.
- **Privacy policy**: Rewritten to cover the new pages, in the same words the rest of the site uses.
- **Auspex Background**: Hovering Auspex no longer summons the old tentacled creature. The backdrop becomes the daemon's window: the sky goes out, a dim prompt sits in the left margin, and lines of unreadable output scroll up across the screen. It runs on the mascot's clock, so when the cursor dumps itself as hex the room does too, and during its eclipse the room goes dark and eyes open in the margins. The creature's drawing code is gone; the painter module keeps only the cell painter.
- **Auspex Mascot**: The Auspex tile and its focus panel now show the app's current mascot, a block cursor with eyes after a prompt, ported from the app with its idle behaviour: the metronome blink, the gaze, the hex/memory-map/static dumps, the typed line, the step and backspace, and the rare side-eye, stare, grin and eclipse, all on the app's shared tell clock. Reduce Motion stills it.
- **Default Background**: The flock is no longer the default. It appears for the YA-WAMF link, for Optimisarr (as macroblocks), and throughout the Terminal theme, where the observers are the point. Every hover background replaces the galaxy outright rather than layering over it; the Auspex creature arrives over an empty ground, and the old flock-into-squares morph is gone.
- **Light Theme Sky**: On the light Blueprint theme the galaxy is drawn as dark ink with normal blending and no nebula or scrim: a chart of the same galaxy on paper.
- **Blueprint Window Framing**: Reduced the Blueprint panel from three concentric frames to one. Removed the duplicate `0 0 0 1px` shadow ring, added rounded corners and a real drop shadow to match the Terminal window, and replaced the four protruding corner brackets with a single inset registration mark.

### Fixed
- **Broken Avatar Grain Request**: Replaced the third-party `grainy-gradients.vercel.app/noise.svg` overlay (which returned HTTP 402) with an inline SVG `feTurbulence` data URI.
- **Duplicate Sub-Route Head Metadata**: Moved route-specific `<title>`, `<meta name="description">`, `<link rel="canonical">`, and Open Graph / Twitter tags out of `src/app.html` into each route's `<svelte:head>` so sub-pages emit single, accurate metadata tags.
- **Self-Hosted Fonts & Dependency Hygiene**: Bundled `Space Grotesk` and `JetBrains Mono` locally via Fontsource (removing third-party Google Fonts requests), removed unused legacy `tailwind.config.ts`, updated `caniuse-lite`, applied non-breaking `npm audit fix` updates, deleted unused starter `src/lib/assets/favicon.svg`, added accessible labels to Blueprint/Terminal window controls, and updated stale sky-cycle documentation in `README.md`, `DEVELOPER.md`, and `ISSUES.md`.
- **Minimise in Place**: The Blueprint window now compresses at its existing position instead of dropping to the bottom edge. Its layout footprint stays stable through minimise and restore, keeping the header reachable after dragging and avoiding scroll jumps on mobile.
- **Avatar Hover**: The portrait no longer turns square on hover; the image is rounded itself and its frame is isolated, so the scaled, blended image stays clipped in Safari and Chrome.
- **Panel Centring**: The Blueprint panel is centred in a desktop window again; the sky-reservation padding now applies only below the large breakpoint.
- **Safari Chrome**: The status bar and toolbar on iOS Safari (and any browser honouring `theme-color`) no longer render white. The viewport extends under the safe areas, the document background follows the theme, and a `theme-color` meta tag tracks it.
- **Mobile Toolbar Overlap**: Fixed the fixed diagnostics toolbar covering the portrait on narrow screens by giving the stacked visual column bottom clearance.
- **Sky Toggle Restore Path**: Fixed Blueprint sky toggle state so disabling sky-cycle reliably restores the normal Blueprint background layers.
- **Observer/UI Collision**: Fixed observer boids clipping into or bouncing off terminal UI bounds in terminal mode.
- **Observer Orientation and Depth**: Fixed observer-facing logic so looming boids orient toward the interaction center and hold closer camera-relative depth.
- **Light-Mode Predator Visibility**: Fixed predator color washout in Blueprint light mode by forcing clear blood-red rendering where appropriate.
- **Sky-Cycle Day Coloring**: Fixed sky-cycle day-phase color handling so predator and prey boids shift to dark gray only during daytime while sky-cycle mode is active.

### Improved
- **Larger, Fixed Galaxy**: Increased the desktop galaxy diameter by roughly 63%, widened its luminous arms and added diffuse inter-arm clouds. Its position and scale now depend only on the viewport, never on the panel's position or minimised state; mobile sky clearance is 270px.
- **Rare Sky Discoveries**: Added tiny alien craft, slowly approaching black-hole lenses and three faint distant galaxies. Encounters are isolated by 2–4½ minute quiet gaps and pause when hidden or reduced motion is enabled. Black holes arrive from the margin over 72 seconds with a small silhouette and much wider, gradually strengthening lensing. Added six scheduling/path/fixed-position checks (20 tests total).
- **Galaxy Detail and Framing**: Broadened and broken up the star-forming arms, added gas spurs and restrained HII knots, softened the warm bulge, and shared dust attenuation between gas and near/far-side stars. Linear HDR accumulation now receives one output tone-map. Mobile gets reserved sky space; minimising the panel opens a full-size galaxy view.
- **Galaxy Timing and Lifecycle**: Added a bounded 60Hz clock shared by stars, ages and the pattern, age-aware initial seeding, a static GPU-compute fallback, explicit target/material disposal, reduced-motion layout/theme refreshes, and 14 regression checks enforced before deployment.
- **Hidden Flock Budget**: The invisible flock now runs at 10Hz standby rather than full rate, with trail resets when it reappears. In local development CPU samples, its self-time share fell from 16.5% to 2.8%; this is not a mobile GPU benchmark.
- **Observer Motion Quality**: Smoothed observer drift, separation behavior, and approach pacing for less jitter and more intentional looming.
- **Skybox Composition**: Reduced uniform star-field noise and emphasized diagonal structure to better match real-sky references.
- **Theme Consistency**: Unified predator/prey appearance rules across Blueprint dark/light and sky-cycle day/night phases.
