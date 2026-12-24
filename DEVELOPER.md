# Developer Documentation - Pownet Portfolio

This document provides a technical overview of how the Pownet Portfolio site is constructed, the tech stack used, and the architectural patterns to follow.

## 🏗️ Architecture Overview

The site is prerendered with **SvelteKit** and `@sveltejs/adapter-static`, and served by GitHub Pages. It is several sites in one build:

- `src/routes/+page.svelte`, `404` and `privacy` are plain pages with `csr = false`, so they ship no script.
- `src/routes/yawamf`, `optimisarr` and `hortiplanner` are the project sites.
- `src/routes/(deck)` holds the older pages that use Tailwind: the ship at `/ship/` and the Auspex Plex handoff at `/auspex/plex-auth`.

### Core Tech Stack
- **Framework**: Svelte 5 (using Runes: `$state`, `$derived`, `$effect`).
- **3D Engine**: Three.js (using `InstancedMesh` for high-performance agent simulation).
- **Styling**: Plain CSS for the project sites. The ship uses TailwindCSS 4 (with the `@theme` directive and modern CSS variables).
- **Build Tool**: Vite (with custom build-time constants for Git integration).
- **Deployment**: GitHub Actions (CI/CD) deploying to GitHub Pages.

## Project sites

Each site has a layout, a global stylesheet (`src/lib/<project>/site.css`) and a font of its own. **Links between sites need `data-sveltekit-reload`**, otherwise the first site's styles stay on the page. The project icon moves between pages with a cross-document view transition, named `icon-<project>`.

- `src/lib/site.ts` holds the address, repositories, page lists and the saved version numbers. The sitemap and navigation are built from it.
- `src/lib/Seo.svelte` writes the head of every indexed page. `structured.ts` builds the JSON-LD.
- `src/lib/{yawamf,optimisarr,hortiplanner}` hold each site's logic, covered by `tests/projects.test.mjs`.
- `trailingSlash = 'always'` makes each page a folder, so GitHub Pages serves it with or without the slash. `/privacy` and `/auspex/plex-auth` keep their old addresses because other services link to them.

### Live data

YA-WAMF counts come from the public feeder and version numbers from the GitHub API, both in the visitor's browser. If either is out of reach, the page uses a saved copy and says when it was saved. Refresh `savedSpecies` and `savedOn` in `src/lib/feeder.ts`, and `savedVersions` in `src/lib/site.ts`, now and then.

**Do not show the feeder's latest photos on the project site.** Some are the whole camera frame, garden included. The site uses close crops picked by hand, in `static/media/yawamf/birds`.

A new outside host must be added to `/privacy`. The browser tests fail if a page contacts anything else.

### Adding a project

1. Add it to `repositories`, `savedVersions` and `navigation` in `src/lib/site.ts`.
2. Give it a folder in `src/routes` and `src/lib`, and a panel on the home page.
3. Add its share card to `scripts/share-cards.mjs`, build, run the script, and build again.

### Browser checks

Build first, then:

- `npm run test:browser` checks the project sites. Set `BROWSER_CHANNEL=chrome` to use installed Chrome or `BROWSER=webkit` for Safari's engine. Add part of a check's name to run only that one: `npm run test:browser -- tray`.
- `npm run serve` serves the build the way GitHub Pages does, including its folder redirects and not found page.

## 🧩 Component Structure

### Meridian

The ship at `/ship/` lives in `src/lib/meridian`. `Meridian.svelte` owns navigation, live data and the terminal session. `scene.ts` renders the ship, sky and camera moves. `bay.ts` renders the window surround and one room in a second scene measured in metres, using a camera matched to the ship's and a stencil so the room is only drawn through its window. The windows are 0.0532 model units across, approximately 1.32 m on a 500 m ship.

- `aviary.ts`, `lab.ts` and `glasshouse.ts` each return a `Room` (`room.ts`). Rooms are built on first use and share one set of lights, so switching never recompiles shaders.
- `birds.ts` lofts each bird from a body profile and paints plumage from field marks. Add a species by adding a `plumages` entry keyed by scientific name. Species without a model still appear in the list.
- `feeder.ts`, `releases.ts`, `almanac.ts` and `encode.ts` hold the testable logic. `savedSpecies` is the offline list; refresh it and `savedOn` together.
- A new outside host must be added to `/privacy`; a test enforces this for the feeder and release modules.
- Birdsong licences are in `static/audio/CREDITS.txt`.

- `events.ts` decides what can happen outside, how often and in which region. It has no rendering, so `tests/events.test.mjs` covers it directly. Add an event there, then give it a maker in `encounters.ts`.
- `encounters.ts` builds passing objects in the ship's own scene, so they share its light and can cross in front of or behind the hull. Positions are given as a point on the page and a depth, measured from the exterior camera.
- `worlds.ts` draws one main world per region. Each is a single quad whose shader traces rays against spheres, rings or a black hole. Placement differs for wide and narrow pages.
- `art/meridian/traffic.py` models the hauler, wreck, probe, whale and petunias. They load on the first event that needs them. Pass `-- --proof <folder>` to render a still of each. `parts.py` holds the shared modelling helpers.
- Rebuild the ship and supply craft with Blender 5.3 and Node using `sh art/meridian/export.sh`. The Blender script starts from an empty background scene and writes the editable source and an intermediate GLB. The export script packs the runtime asset with Meshopt.
- Regenerate the four original starfield backgrounds with `uv run --with numpy --with pillow art/meridian/regions.py`. These are authored fields of procedural noise, with no external game imagery or runtime image requests to third parties.
- For QA, check the room views from both camera distances, terminal history after a signal jump, a full warp circuit, reduced motion, and the no-WebGL fallback. Check phone portrait and landscape, including keyboard focus. The camera and voyage tests run under Node using the same TypeScript transpilation as the galaxy tests.
- The site before that is at `/ship/?view=blueprint`. Switching views disposes the previous renderer. A terminal session is retained between ship destinations and discarded on leaving Meridian.

### 1. The Background Layer (`BoidBackground.svelte`)
This is the heavy lifter. It manages:
- **WebGL Lifecycle**: Initializing the Scene, Camera, and Renderer.
- **Lighting System**: Uses a global `AmbientLight` for base visibility, a dynamic `PointLight` that acts as a "sentience flashlight," and a `DirectionalLight` following the camera position to ensure no 3D boid is ever in total darkness.
- **Simulation Loop**: Running the Boid flocking and Predator pursuit algorithms.
- **Interactivity**: Responding to mouse movement and "Interaction Points" from the foreground.
- **Optimization**: Uses `InstancedMesh` with `MeshPhongMaterial` to render 300-800 boids with 3D shading and specular highlights in a single draw call.
- **Instanced Colors**: The `instanceColor` attribute must be bound to the geometry for per-boid coloring; normals should be recomputed after geometry rotation to ensure lighting works.
- **Color Space**: Renderer output uses sRGB + tone mapping; boid instance colors are converted to linear space before upload.

### 1b. The Sky (`src/lib/galaxy.ts`)
The galaxy shares the flock's renderer, but renders linear light into its own capped-resolution HDR target. A full-screen composite in the main scene applies ACES tone mapping and sRGB output once. Positions use an isotropic NDC projection with fixed tilt and mild perspective. `BoidBackground` crossfades the layers according to `backgroundMode`; the hidden flock takes ten small standby steps per second and returns to full rate when visible, without catch-up or stale trails.
- **Dynamics**: A `GPUComputationRenderer` ping-pong texture holds position and velocity per star. Each frame integrates gravity from a potential — `0.5·V0²·ln(r²+rc²)` for the soft core and flat rotation curve, plus a Cox & Gómez-style log-spiral term turning at a fixed pattern speed — by central differences. The spiral strength is a few percent: its log-spiral wavenumber multiplies the force, and stronger values torque the whole disc into the core within minutes.
- **Populations**: A second texture holds age and lifetime. Old stars (lifetime 0) are immortal and smooth; young stars are seeded on the arms at the current pattern angle, fade over their lifetime, and are reseeded. The GLSL `seed` and the JS `seedJs` must describe the same distribution.
- **Structure**: One 512×512 byte texture stores irregular gas emission, dust optical depth, HII knots and diffuse clouds in RGBA. The gas and young-star births share bent logarithmic arm ridges. Stars sample optical depth with near/far-side attenuation; the dust is not just a coloured overlay. A warm analytical bulge and diffuse disc sit below the individual stars. This is an illustrative density-wave model, not an N-body simulation.
- **Clock**: `galaxy-model.ts` owns the fixed 1/60-second step policy (maximum four steps per frame). Stars, ages and gas use the same accumulated time. Hidden layers, reduced motion and suspended-tab gaps do not accumulate a catch-up backlog. Young initial stars are approximately sheared by their seeded age to avoid a startup-only thin ribbon.
- **Framing**: The enlarged galaxy uses only viewport dimensions. It never moves or rescales in response to dragging, scrolling or minimising the panel. Phones reserve 270px of sky. Pixel density is capped at 1.25 on phones and 1.5 on desktop for the offscreen pass.
- **Discoveries**: `createEncounterDirector` in `galaxy-model.ts` permits one encounter at a time: the first after 45–110 seconds of visible dark-sky time, then 120–270 seconds of silence between encounters. Ships take 18 seconds; black holes approach slowly from the empty left margin over 72 seconds, with a 4–6 CSS-pixel radius and a growing 48–72px lens region. Hidden layers, light mode, reduced motion and suspended tabs pause the director. `galaxy-encounters.ts` bends the rendered starlight and adds the small silhouettes before tone mapping, never the HTML UI. It also adds three faint stationary distant galaxies. These are visual effects, not new gravitational bodies. No extra render targets, per-frame geometry, timers or dependencies are introduced.
- **Encounter QA**: Local dev URLs `?encounter=ship` and `?encounter=black-hole` bypass the wait and loop a preview. The query is gated by `import.meta.env.DEV` and has no effect in production. The normal schedule and paths have pure regression tests; diagnostics expose the director's current kind, age and next quiet interval.
- **Lifecycle**: Render-target owners and compute materials are explicitly disposed. Missing float render-target support or failed compute initialization uses the seeded still field with a byte compositing target. This fallback still requires WebGL2. Reduced motion draws on theme, layout and mode changes without advancing the simulation.
- **No fake forces**: Curl-noise turbulence and velocity damping were both tried and both heat or drain the disc in a real integrator. Nothing but gravity acts on a star, and nothing reads the pointer.
- **Themes**: `setPalette` switches to ink stars with normal blending and hides the nebula and scrim for the light Blueprint theme.

Run `npm run check` and `npm test` before pushing. The 20 pure regression checks cover cadence independence, bounded catch-up, fixed responsive framing, repeatable random fields, sparse encounter scheduling and slow approach paths; CI runs them before the production build. Browser QA must additionally check shader compilation, light/dark palettes, minimising/restoring, mobile, reduced motion and project crossfades. Diagnostics include the galaxy mode, simulation time, star count, render-target size and encounter status. Renderer draw-call counters describe the final pass, not the aggregate offscreen work.

### 2. The Theme System
Located in `src/lib/components/themes/`, these components define the "personality" of the site:
- **Blueprint**: Uses `spring` motion for parallax effects and complex SVG corner markers.
- **Terminal**: A functional CLI emulator with custom command parsing and decryption logic.

Blueprint minimising must only collapse the card contents, never change its alignment or drag position. A separate layout slot preserves the expanded height through collapse and restoration, then releases it after the intro completes. Browser regression checks: drag the header below the viewport midpoint and minimise/restore; repeat on a narrow viewport after scrolling. In both cases the header must remain at the same screen position with its restore control reachable. Also check rapid toggles during the slide transition.

## 🚀 Key Patterns & Conventions

### Svelte 5 Integration
The project leverages Svelte 5's **Runes** for reactivity:
- **`$state`**: Used for simulation parameters like `recruitmentLevel` and `typingPoint`.
- **`$effect`**: Used to bridge Svelte's reactive state with Three.js (e.g., updating fog color when the theme changes).
- **Binding**: FPS and other stats are bound from the child `BoidBackground` up to the root `+page.svelte`.

### Performance in the Loop
The `animate()` function runs ~60 times per second. To maintain performance:
- **Avoid `new`**: Never instantiate objects like `THREE.Vector3` or `THREE.Color` inside the `for` loop. Use pre-allocated "dummy" objects (prefixed with `_`).
- **Buffer Management**: Only set `needsUpdate = true` once per frame after all instances are updated.

## 🧠 Simulation Algorithms

The background simulation is a custom implementation of several classic and novel steering behaviors.

### 1. Standard Boid Flocking (Prey)
Uses Craig Reynolds' Boids algorithm with a topological neighbor optimization:
- **Separation**: Avoids crowding by steering away from neighbors within `PROTECTED_RANGE`.
- **Alignment**: Steers towards the average heading of neighbors within `VISUAL_RANGE`.
- **Cohesion**: Steers towards the average position (center of mass) of neighbors.
- **Topological Neighbors**: Instead of checking every boid, each agent only considers its nearest `NEIGHBOR_COUNT` (default: 7) neighbors. This mimics real-world starlings and improves performance.

### 2. Predator Pursuit
The predator uses **Reynolds Steering** to hunt the flock:
- **Prediction**: It doesn't aim for where a boid is, but where it will be, using `PREDATOR_PREDICT_T` to calculate a future interception point.
- **Steering**: `Steer = DesiredVelocity - CurrentVelocity`. This creates a natural, physical turn radius instead of instant snapping.
- **Target Switching**: The predator selects a random target and pursues it until it either "kills" it (reaches `PREDATOR_KILL_RADIUS`) or a timer expires.

### 3. The Observer Effect (Looming)
When the user types, boids transition from the "Flock" state to the "Observer" state:
- **Recruitment Logic**: A `recruitmentLevel` variable increases slowly while typing (~25s to full assembly) and decays rapidly when idle (boredom effect), causing boids to rejoin the flock within seconds of inactivity.
- **Fibonacci Stationing**: Observers are distributed around the UI using a **Fibonacci Spiral** pattern. This ensures even spacing and prevents boids from clumping in a single spot.
- **Screen-to-World Mapping**:
    - Target positions are calculated in screen-space (relative to the Terminal window).
    - These are converted to **Normalized Device Coordinates (NDC)**.
    - Finally, they are `unprojected` using the camera to find their absolute 3D position in the WebGL scene.
- **3D Depth Layering**: Observers are assigned to 6 distinct depth planes (`ndcZ`), creating a voluminous surrounding effect rather than a flat ring.
- **Gaze Focus**: Once stationary, boids use `Object3D.lookAt` to point their "heads" (the tip of the cone geometry) at the precise 3D point corresponding to the user's typing cursor.
- **Sentience Flashlight**: A `PointLight` is dynamically positioned at the `typingPoint`. This ensures that as boids loom around the terminal, they are physically illuminated by the "energy" of the user's input, enhancing the sense of scrutiny.

## ⚠️ Things to Avoid

1.  **Direct DOM Manipulation**: Avoid using `document.getElementById`. Use Svelte's `bind:this` for the canvas and container.
2.  **Local Builds for Production**: Never run `npm run build` locally for production. Let the GitHub Action handle it to ensure the `__GIT_HASH__` is injected correctly from the CI environment.
3.  **Heavy Shaders**: The background already runs a GPU galaxy simulation (`GPUComputationRenderer` + HDR compositing) alongside instanced 3D boids. Be mindful of adding further GPU load that might impact the 60FPS target on mobile devices.
4.  **Mixing Syntax**: Stick strictly to Svelte 5 syntax. Avoid using `onMount` for logic that can be handled by `$effect`.

## 🛠️ Tooling
- **`gh` CLI**: Use this to check build statuses (`gh run list`).
- **Vite `define`**: Used to pass server-side or build-time data (like the git hash) to the client-side code.
- **Diagnostics System**: A built-in tool accessible via the UI to debug WebGL state. It logs buffer data and overrides materials to isolate geometry, lighting, and attribute issues.

### Meridian browser checks

Run `npx playwright install chromium` once, then `npm run build` and `npm run serve`. In a second shell run `npm run test:ship`. Set `BROWSER_CHANNEL=chrome` to use installed Chrome or `SITE_URL` to test another address, such as `https://pownet.uk/ship/`. The test uses reduced motion so that it repeats exactly. Also check moving warp trails and the transition into a room by hand.
