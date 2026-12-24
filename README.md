# pownet.uk

The source for [pownet.uk](https://pownet.uk): a small portfolio, and a site of its own for each of the bigger projects.

| Address | What it is |
| --- | --- |
| [`/`](https://pownet.uk/) | The projects, one panel each |
| [`/yawamf/`](https://pownet.uk/yawamf/) | YA-WAMF: live visitor counts from the feeder, a guessing game against the model, and what happens when it isn't sure |
| [`/optimisarr/`](https://pownet.uk/optimisarr/) | Optimisarr: re-encode a picture in your browser and see it checked, then follow a film through the folders |
| [`/hortiplanner/`](https://pownet.uk/hortiplanner/) | Hortiplanner: work a tray of seedlings and watch the book fill in, a year of jobs, and a plant passport explained |
| [`/privacy`](https://pownet.uk/privacy) | Privacy policy for the site and the private homelab tools |
| [`/ship/`](https://pownet.uk/ship/) | Meridian, the previous homepage |

Each project site has its own look, layout and navigation, and shares no styles with the others. The home, privacy and not found pages ship no JavaScript.

## Running it

```bash
npm install
npm run dev          # development server
npm run check        # types and Svelte
npm test             # logic
npm run build
npm run check:build  # headings, links, images and search details in the built pages
npm run test:browser # every page in a real browser
```

[DEVELOPER.md](DEVELOPER.md) covers how it fits together, and how to add a project.

## The ship

`/ship/` opens aboard **Meridian**, an original Blender-built ship that runs on real data. Choose a project, or a light on the hull, to look into its room. Move the pointer over the window to look around inside.

Each region outside has a world of its own, from a backlit Saturn to a black hole that bends the nebula behind it. Comets, convoys, wrecks and stranger things pass at random. Select one to hear about it, use the button beside **Warp** to bring on the next, or type `events` in the terminal.

*   **Aviary (YA-WAMF)**: life-size models of the species seen at the real feeder in the past week, shared out by number of visits. Choose one to bring it forward and see its latest photo. A saved list is used, and labelled, when the feeder cannot be reached.
*   **Media lab (Optimisarr)**: your browser re-encodes a frame, measures it and keeps or rejects the result.
*   **Glasshouse (Hortiplanner)**: plants for the current UK season with sample nursery records.
*   **Supply craft** dock when a project has had a release in the past 30 days. Room light follows the sun in the UK.

**Closer** and **Wider** change the exterior view, **Warp** travels to another region, and sound is off until asked for. Reduced motion starts paused and keeps navigation instant.

**Terminal** opens the ship’s service console. Try `help`, `scan`, `time 21` or `season summer`. The previous **Blueprint** view remains at `/ship/?view=blueprint`, including both colour schemes and the original terminal with its flock.

### Blueprint mode

*   **GPU Galaxy Sky** is the default backdrop on the Blueprint theme, with dark-sky starlight and an ink-on-paper chart palette in Blueprint light mode.
*   **Link-Driven Backgrounds**: Hovering or focusing **YA-WAMF** swaps to the 3D boid flock, **Optimisarr** quantises the flock into video macroblocks, and **Hortiplanner** opens a living botanical glasshouse with growing rosemary, sweet pea, salvia, and fern specimens.
*   **Terminal Observer Behavior** is deliberately unsettling: observer boids recruit around the terminal perimeter, hold spacing, orient toward interaction focus, and escalate with typing activity.
*   **Static Companion Routes**: Includes `/privacy` (privacy policy covering `pownet.uk` and private homelab utilities) and `/auspex/plex-auth` (Auspex Plex OAuth handoff screen).

## ✨ Blueprint features

*   **Galaxy Simulation**: Stars orbit in a fixed galactic potential on the GPU, with broad blue star-forming arms, pink gas knots, diffuse clouds, a warm bulge and shared dust extinction. The large galaxy stays fixed in the sky as the panel moves. A bounded 60Hz simulation clock keeps ages and the spiral pattern together; HDR light is tone-mapped once. Rare alien craft and slowly approaching black-hole lenses reward a longer look, with minutes of silence between encounters. Reduced motion and a seeded fallback are supported (WebGL2 required).
*   **3D Boid Simulation**: A custom-built Boid flocking simulation using `Three.js` and `InstancedMesh`. It replaces the galaxy while the YA-WAMF link has focus, quantises into macroblocks for Optimisarr, and is the whole background of the Terminal theme.
    *   **Observer Effect**: In terminal mode, observer boids drift into perimeter positions around the terminal and progressively intensify while the user types.
    *   **Creeping Escalation**: Observer groups add controlled shake/flash cues over sustained typing to increase tension.
    *   **Predator Logic**: A predator entity that hunts the flock with smooth steering behaviors (Reynolds Steering).
    *   **Mode-Aware Color Logic**: Predator/prey palettes adapt cleanly between Blueprint dark, Blueprint light (blood-red predator), and Terminal modes.
    *   **Trails System**: Visual trail rendering for boids and the predator to visualize flow dynamics.
    *   **Optimized Performance**: Capable of rendering hundreds of agents at 60FPS.
*   **"Blueprint" Theme**: A technical, CAD-inspired UI with:
    *   **Dark & Light Modes**: Seamless switching between a deep blue/slate aesthetic and a clean technical white style.
    *   **Draggable Interface**: The main "About Me" window is fully interactive, draggable, and minimises in place.
    *   **Visual Diagnostics**: Animated radar dials, scanning lines, focus previews, and FPS/build telemetry.
    *   **Parallax Background**: Dynamic grid and crosshair overlays for Blueprint mode.
*   **"Terminal" Theme**: A retro-style CLI interface with interactive commands.
    *   **Command History**: Navigate previous commands using Up/Down arrow keys.
    *   **Secure Handshake**: AES-256-GCM encrypted payload decryption via file upload.

## ⌨️ Terminal Easter Eggs

Explore the Terminal OS by typing these commands:
*   `help`: View available system commands.
*   `ls` / `ll`: List portfolio projects in a technical data format.
*   `cat bio.txt` / `cat hortiplanner.md` / `cat privacy.txt`: Read system notes.
*   `privacy`: Show privacy policy summary and link to `/privacy`.
*   `whoami`: Display current session user.
*   `neofetch`: Show system specifications with a custom ASCII avatar.
*   `pownet`: Display the UK Infrastructure Engine branding.
*   `cowsay [message]`: Make a cow say something.
*   `sl`: Run the steam locomotive.
*   `date`: Get current system time.
*   `./upload-file.sh`: Initiate the secure decryption handshake for the CV payload.
*   `./send-message.sh [msg]`: Send an encrypted message to the administrator (requires authentication).

## 🛠️ Tech Stack

*   **Framework**: [SvelteKit](https://kit.svelte.dev/) (Static Site Generation)
*   **Language**: TypeScript
*   **Styling**: plain CSS per site; TailwindCSS 4 for the ship
*   **Graphics**: [Three.js](https://threejs.org/) (WebGL)
*   **Security**: Web Crypto API (AES-256-GCM)
*   **Deployment**: GitHub Actions -> GitHub Pages (Custom Domain)

## 🤖 AI Agents & Skills
This project was co-authored with the assistance of AI agents using specialized skills:
*   **Frontend Design**: For crafting the distinctive "Blueprint" aesthetic and avoiding generic templates.
*   **Algorithmic Art**: For tuning the Boid flocking behaviors and simulation logic.

## 📄 License
MIT
