<script lang="ts">
  import { onMount, tick } from "svelte";
  import { base } from "$app/paths";
  import type { PortfolioData } from "$lib/types";
  import type { mountScene } from "./scene";
  import Terminal from "$lib/components/themes/Terminal.svelte";
  import { daylight, seasonOf, seasons, type Season } from "./almanac";
  import { encode, passMark, type Encode } from "../encode";
  import { ago, chooseFlock, loadSpecies, loadVisit, savedOn, savedSpecies, type Species, type Visit } from "../feeder";
  import { catalogue, findEvent, kinds, showing } from "./events";
  import { stock } from "./nursery";
  import { isFresh, loadRelease, type Release } from "../releases";
  import { createSound, type Sound } from "./sound";

  let { data }: { data: PortfolioData } = $props();
  let sky: HTMLCanvasElement,
    space: HTMLCanvasElement,
    terminalButton: HTMLButtonElement;
  let jumps = $state(0),
    destination = $state("Sol");
  let engine = $state.raw<ReturnType<typeof mountScene>>();
  let mode = $state(0),
    broad = $state(true),
    paused = $state(false),
    fluid = $state(false),
    passing = $state<string | null>(null),
    shown = $state(0);
  let loaded = $state(false),
    failed = $state(false),
    width = $state(0),
    height = $state(0);
  let projects = $derived(
    ["boids", "macroblocks", "botany"].map((kind) =>
      data.links.find((link) => link.background === kind),
    ),
  );
  let project = $derived(projects[mode - 1]);
  let hasTerminal = $state(false);
  let active = $derived(mode === 4 && (width > 0 || failed));
  let returnButton = $state<HTMLButtonElement>();
  let arrived = $state(0);
  const decks = ["Aviary", "Media lab", "Glasshouse"];

  // Living data. The page works from saved visitors until the feeder answers.
  let species = $state.raw<Species[]>(savedSpecies),
    live = $state(false),
    now = $state(Date.now());
  let selected = $state<string | null>(null),
    visitPhoto = $state.raw<Visit | null>(null);
  let releases = $state.raw<(Release | null)[]>([]);
  let visitors = $derived(
    [...species].filter((s) => s.month).sort((a, b) => b.week - a.week || b.month - a.month).slice(0, 6),
  );
  let busiest = $derived(Math.max(1, ...visitors.map((s) => s.week)));
  let bird = $derived(species.find((s) => s.scientific === selected));

  // Ship time follows the UK unless the terminal says otherwise.
  let hour = $state<number | null>(null),
    sown = $state<Season | null>(null);
  function clock(): Date {
    const date = new Date();
    if (sown) date.setUTCMonth([0, 3, 6, 9][seasons.indexOf(sown)], 15);
    if (hour !== null) date.setUTCHours(Math.floor(hour), (hour % 1) * 60);
    return date;
  }
  let season = $derived(sown ?? seasonOf(new Date(now)));
  let plants = $derived(stock[season]);
  let plant = $derived(plants.find((p) => p.name === selected));

  let quality = $state(60),
    result = $state.raw<Encode | null>(null);
  let sounding = $state(false),
    sound: Sound | undefined;
  let whisper = $state(""),
    whisperTimer = 0;
  let tag = $state<{ text: string; x: number; y: number } | null>(null);
  let tagName = $derived(
    tag && (species.find((s) => s.scientific === tag?.text)?.name ?? tag.text),
  );
  function say(message: string) {
    whisper = message;
    clearTimeout(whisperTimer);
    whisperTimer = window.setTimeout(() => (whisper = ""), 6500);
  }

  function visit(target: number) {
    if (target === mode && !fluid) return;
    if (target === 4) hasTerminal = true;
    const exiting = mode === 4;
    fluid = target === 5;
    mode = fluid ? 0 : target;
    selected = null;
    if (mode === 1) void refreshFeeder();
    if (mode === 2 && !result) void compress();
    soundscape();

    if (exiting)
      tick().then(() => {
        if (fluid) returnButton?.focus();
        else if (mode) document.getElementById("deck-" + mode)?.focus();
        else terminalButton?.focus();
      });
  }
  function anticipate(deck: number) {
    engine?.hover(deck);
    engine?.prepare(deck);
    if (deck === 1) void refreshFeeder();
  }
  function warp() {
    visit(0);
    broad = true;
    jumps++;
    whisper = "";
    sound?.warp();
  }
  let upcoming = $derived(showing[shown % showing.length]);
  function show() {
    visit(0);
    broad = true;
    whisper = "";
    engine?.summon(upcoming.kind);
    shown++;
  }
  function unavailable() {
    failed = true;
    engine?.destroy();
    engine = undefined;
  }

  const perches = () => (innerWidth < 760 ? 7 : 10);
  let modelled: ReadonlySet<string> = new Set(),
    flock = "";
  function settleFlock() {
    const names = chooseFlock(species, perches(), modelled);
    if (names.join() === flock) return;
    flock = names.join();
    engine?.setFlock(names);
  }
  let asked = 0;
  async function refreshFeeder() {
    if (Date.now() - asked < 3e5) return;
    asked = Date.now();
    try {
      species = await loadSpecies(AbortSignal.timeout(9000));
      live = true;
      now = Date.now();
      settleFlock();
    } catch {
      // Keep the last visitors we know about, and say so in the panel.
      live = false;
    }
  }
  async function choose(id: string) {
    selected = selected === id ? null : id;
    visitPhoto = null;
    const chosen = species.find((s) => s.scientific === selected);
    if (!chosen) return;
    const latest = await loadVisit(chosen, AbortSignal.timeout(9000)).catch(() => null);
    if (selected === id) visitPhoto = latest;
  }

  let frame: HTMLCanvasElement | undefined,
    encodes = 0;
  async function compress() {
    const run = ++encodes;
    if (!frame) {
      const image = new Image();
      image.src = base + "/space/escarpment.webp";
      await image.decode();
      frame = Object.assign(document.createElement("canvas"), { width: 960, height: 540 });
      frame.getContext("2d")!.drawImage(image, 0, 0, 960, 540);
    }
    const output = Object.assign(document.createElement("canvas"), { width: 960, height: 540 });
    const next = await encode(frame, output, quality);
    // A newer slider position has already superseded this one.
    if (run !== encodes) return;
    result = next;
    engine?.setEncode(frame, output, next);
  }

  function soundscape() {
    sound?.set({ on: sounding, aviary: mode === 1, night: daylight(clock()) < 0.06 });
  }
  function toggleSound() {
    sounding = !sounding;
    sound ??= createSound(base);
    soundscape();
  }

  /** Commands the ship understands beyond the usual shell. */
  function command(text: string): string | null {
    if (failed) return null;
    const [verb, value] = text.split(/\s+/);
    if (["warp", "engage", "make it so"].includes(text)) {
      warp();
      return "Course laid in.";
    }
    if (text === "events") return "Seen on this route: " + kinds.filter((k) => k !== "improbable").join(", ") + ".\nTry one by name. Some things are too unlikely to list.";
    const wanted = findEvent(text);
    if (wanted) {
      if (wanted === "flare" && destination !== "Sol") return "No sun near enough. Warp back to Sol first.";
      visit(0);
      broad = true;
      engine?.summon(wanted);
      return catalogue[wanted].label + ". Look outside.";
    }
    if (/pod bay|^hal\b|^2001$/.test(text)) {
      visit(0);
      broad = true;
      engine?.monolith();
      return "I'm sorry. I'm afraid I can't do that. Look outside instead.";
    }
    if (/barrel roll/.test(text)) {
      visit(0);
      engine?.roll();
      return "Hold on to your tea.";
    }
    if (verb === "time") {
      const wanted = Number(value);
      if (value !== "live" && !(value && wanted >= 0 && wanted < 24)) return "Usage: time <0-23>, or time live";
      hour = value === "live" ? null : wanted;
      engine?.refresh(season);
      soundscape();
      return value === "live" ? "Ship time follows the UK again." : "Ship time set to " + value + ":00.";
    }
    if (verb === "season") {
      const wanted = seasons.find((s) => s === value);
      if (value !== "live" && !wanted) return "Usage: season " + seasons.join(" | ") + " | live";
      sown = wanted ?? null;
      engine?.refresh(sown ?? seasonOf(new Date()));
      return wanted ? "Deck 3 replanted for " + wanted + "." : "Deck 3 follows the calendar again.";
    }
    if (text === "towel") return "Packed. You are clearly someone to be reckoned with.";
    if (text === "credits")
      return "Robin song by Jonathon Jongsma, CC BY-SA 3.0.\nBlackbird song by Anton, CC BY-SA 2.5.\nDetails: " + location.origin + base + "/audio/CREDITS.txt";
    return null;
  }

  const konami = "ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a";
  let presses: string[] = [];
  function onkeydown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      if (selected) selected = null;
      else visit(fluid ? 4 : 0);
    }
    presses = [...presses, e.key].slice(-10);
    if (presses.join() === konami) {
      visit(0);
      engine?.roll();
      say("Thirty lives granted.");
    }
  }

  onMount(() => {
    paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    const minute = window.setInterval(() => {
      now = Date.now();
      if (mode === 1 && !document.hidden) void refreshFeeder();
    }, 6e4);
    Promise.all([import("./scene"), import("./birds")])
      .then(([{ mountScene }, birds]) => {
        if (disposed) return;
        modelled = birds.modelled;
        engine = mountScene(sky, space, base + "/models/meridian.glb", {
          consoleSize: (w, h) => {
            width = w;
            height = h;
          },
          error: unavailable,
          loaded: () => (loaded = true),
          destination: (name) => (destination = name),
          arrival: (deck) => (arrived = deck),
          event: (label) => (passing = label),
          visit,
          select: choose,
          whisper: say,
          tag: (text, x, y) => (tag = text ? { text, x, y } : null),
          clock,
        });
        settleFlock();
      })
      .catch(() => {
        if (!disposed) unavailable();
      });
    void Promise.all(
      projects.map((p) => (p ? loadRelease(p.url, AbortSignal.timeout(9000)).catch(() => null) : null)),
    ).then((found) => {
      if (!disposed) releases = found;
    });
    return () => {
      disposed = true;
      clearInterval(minute);
      clearTimeout(whisperTimer);
      sound?.destroy();
      engine?.destroy();
    };
  });
  $effect(() => engine?.update({ mode, broad, paused, fluid, jumps, selected }));
  $effect(() => {
    const decksDue = releases.flatMap((r, i) => (r && isFresh(r, Date.now()) ? [i + 1] : []));
    if (engine && decksDue.length) engine.dock(decksDue);
  });
</script>

<svelte:window {onkeydown} />
<div class="flight" class:inside={mode === 4} class:docked={mode > 0 && mode < 4} class:unavailable={failed}>
  <canvas aria-hidden="true" bind:this={sky}></canvas>
  <canvas aria-hidden="true" bind:this={space}></canvas>
  <div class="veil"></div>
  <noscript>
    <div class="plain">
      {#each projects as item}{#if item && !item.status}<a href={item.url}>
            {item.label} ↗
          </a>{/if}{/each}
    </div>
  </noscript>
  {#if tag}
    <div class="tag" aria-hidden="true" style:transform="translate({tag.x}px, {tag.y}px)">
      <span>{tagName}</span>
    </div>
  {/if}

  <main>
    {#if mode !== 4}
      <article>
        <p class="brand"><i></i> pownet.uk</p>
        <h1>Jellman86</h1>
        <nav aria-label="Explore projects">
          {#each projects as item, i}
            {#if item}
              <button
                class="deck"
                id={"deck-" + (i + 1)}
                aria-controls="project-detail"
                aria-expanded={mode === i + 1}
                onclick={() => visit(mode === i + 1 ? 0 : i + 1)}
                onpointerenter={() => anticipate(i + 1)}
                onpointerleave={() => engine?.hover(0)}
                onfocus={() => anticipate(i + 1)}
                onblur={() => engine?.hover(0)}
              >
                {item.label}
                <span aria-hidden="true">{decks[i]}</span>
              </button>
            {/if}
          {/each}
        </nav>
        <div id="project-detail">
          {#if project}
            <div class="details">
              <p class="blurb">{project.blurb}</p>
              {#if project.status}
                <p>{project.statusNote ?? "Coming soon"}</p>
              {:else}
                <div class="actions">
                  {#if project.demoUrl}
                    <a class="primary" href={project.demoUrl} target="_blank" rel="noopener noreferrer">Live demo ↗</a>
                  {/if}
                  <a class:primary={!project.demoUrl} href={project.url} target="_blank" rel="noopener noreferrer">Repository ↗</a>
                </div>
                {#if releases[mode - 1]}
                  {@const release = releases[mode - 1]!}
                  <p class="note">{release.version} released {ago(release.published, now)}</p>
                {/if}
              {/if}

              {#if mode === 1}
                <section aria-labelledby="visitors">
                  <h2 id="visitors">At my feeder this week</h2>
                  <ul class="rows">
                    {#each visitors as s (s.scientific)}
                      <li>
                        <button aria-pressed={selected === s.scientific} onclick={() => choose(s.scientific)}>
                          <span>{s.name}</span>
                          <span class="count">{s.week}</span>
                          <span class="bar" style:width="{(s.week / busiest) * 100}%"></span>
                        </button>
                      </li>
                    {/each}
                  </ul>
                  {#if bird}
                    <div class="record" aria-live="polite">
                      {#if visitPhoto}
                        <img src={visitPhoto.photo} alt="{bird.name} at the feeder" width="72" height="72" referrerpolicy="no-referrer" onerror={() => (visitPhoto = null)} />
                      {/if}
                      <p>
                        <strong>{bird.name}</strong><em>{bird.scientific}</em>
                        Last seen {ago(bird.lastSeen, now)}. {bird.month} visits in 30 days.
                      </p>
                    </div>
                  {:else}
                    <p class="note">
                      {live ? "Live from my garden. Select a bird." : "Saved " + savedOn + ". The feeder is not answering."}
                    </p>
                  {/if}
                </section>
              {:else if mode === 2}
                <section aria-labelledby="encode">
                  <h2 id="encode">Re-encode this frame</h2>
                  <label for="quality">Quality <output>{quality}</output></label>
                  <input id="quality" type="range" min="5" max="95" step="5" bind:value={quality} oninput={compress} />
                  {#if result}
                    <p class="verdict" class:kept={result.kept} aria-live="polite">
                      <strong>{result.kept ? "Passed" : "Original kept"}</strong>
                      {Math.round(result.before / 1024)} KB to {Math.round(result.after / 1024)} KB,
                      {result.psnr.toFixed(1)} dB match.
                      {#if !result.kept}{result.psnr < passMark ? `Needs ${passMark} dB.` : "It came out no smaller."}{/if}
                    </p>
                  {/if}
                  <p class="note">Your browser is doing this now, as JPEG. Optimisarr does it for video.</p>
                </section>
              {:else if mode === 3}
                <section aria-labelledby="stock">
                  <h2 id="stock">On the bench in {season}</h2>
                  <ul class="rows">
                    {#each plants as p (p.name)}
                      <li>
                        <button aria-pressed={selected === p.name} onclick={() => choose(p.name)}>
                          <span>{p.name}</span><span class="count">{p.record.batch}</span>
                        </button>
                      </li>
                    {/each}
                  </ul>
                  {#if plant}
                    <div class="record" aria-live="polite">
                      <p>
                        <strong>{plant.name}</strong><em>{plant.latin}</em>
                        {plant.record.stage}. {plant.record.started}, {plant.record.bench}. Next: {plant.record.next.toLowerCase()}.
                      </p>
                    </div>
                  {:else}
                    <p class="note">Sample records. Select a plant.</p>
                  {/if}
                </section>
              {/if}
            </div>
          {:else if fluid}
            <button bind:this={returnButton} class="primary back" onclick={() => visit(4)}>
              Return to console
            </button>
          {/if}
        </div>
      </article>
    {/if}
    {#if hasTerminal}
      <div
        class="console"
        hidden={!active}
        inert={!active}
        style:width={failed ? "min(92%,700px)" : width + "px"}
        style:height={failed ? "60%" : height + "px"}
      >
        <Terminal {data} onFlight={visit} {active} canJump={!failed} onCommand={command} />
      </div>
    {/if}
  </main>
  <footer>
    <div class="links">
      {#each data.links.filter((link) => !link.background && !link.status) as link}
        <a href={link.url} target="_blank" rel="noopener noreferrer">{link.label}</a>
      {/each}
      <button
        bind:this={terminalButton}
        aria-expanded={mode === 4}
        class="terminal"
        onclick={() => visit(mode === 4 ? 0 : 4)}
      >
        {mode === 4 ? "Exit terminal" : "Terminal"}
      </button>
      <a href="{base}/privacy">Privacy</a>
      <a href="{base}/">Leave the ship</a>
    </div>
    <div class="helm">
      <span class="status" role="status">
        {whisper ||
          (failed
            ? "3D view unavailable"
            : !loaded
              ? "Loading ship…"
              : project
                ? arrived === mode
                  ? decks[mode - 1]
                  : "Approaching " + decks[mode - 1]
                : fluid
                  ? "Signal 8472"
                  : mode === 4
                    ? ""
                    : passing
                      ? destination + " · " + passing
                      : destination)}
      </span>
      {#if !failed}
        {#if mode || fluid}
          <button onclick={() => visit(0)}>Leave</button>
        {:else}
          <button onclick={() => (broad = !broad)}>{broad ? "Closer" : "Wider"}</button>
        {/if}
        <button class="warp" disabled={!loaded || destination === "In transit"} onclick={warp}>Warp</button>
        {#if !mode && !fluid}
          <button disabled={!loaded || destination === "In transit"} title="Bring on the next sight outside" onclick={show}>{upcoming.name}</button>
        {/if}
        <button class="icon" aria-label={sounding ? "Turn sound off" : "Turn sound on"} aria-pressed={sounding} onclick={toggleSound}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={sounding ? "M3 8v4h3l4 3.5v-11L6 8zM13 7.2q2.4 2.8 0 5.6M15.4 5q4.4 5 0 10" : "M3 8v4h3l4 3.5v-11L6 8zM13.5 8l4 4m0-4-4 4"} />
          </svg>
        </button>
        <button class="icon" aria-label={paused ? "Play animation" : "Pause animation"} onclick={() => (paused = !paused)}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d={paused ? "M6 4 16 10 6 16Z" : "M7 4V16M13 4V16"} />
          </svg>
        </button>
      {/if}
    </div>
  </footer>
</div>

<style>
  .flight {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    height: 100dvh;
    background: #05070a;
    color: #f5f4ee;
    font: 15px/1.45 "Space Grotesk", sans-serif;
    --edge: max(clamp(20px, 4.4vw, 88px), env(safe-area-inset-left), env(safe-area-inset-right));
    --gold: #f4c184;
    --quiet: #a9b0b8;
    --line: #ffffff24;
  }
  canvas,
  .veil {
    position: absolute;
    inset: 0;
    height: 100%;
    width: 100%;
    z-index: -2;
  }
  canvas {
    touch-action: none;
  }
  .veil {
    pointer-events: none;
    z-index: -1;
    background:
      linear-gradient(90deg, #040609f2, #04060996 24%, transparent 46%),
      linear-gradient(0deg, #030508e0, transparent 20%);
  }
  .docked .veil {
    background:
      linear-gradient(90deg, #040609fa 14%, #040609d9 27%, transparent 43%),
      linear-gradient(0deg, #030508f0, #03050890 9%, transparent 19%);
  }
  .inside .veil {
    background: linear-gradient(0deg, #030508de, transparent 20%);
  }
  .unavailable {
    background: radial-gradient(ellipse at 80% 70%, #333334, #050709 63%);
  }
  .unavailable canvas {
    display: none;
  }
  article {
    position: absolute;
    left: var(--edge);
    top: max(5vh, env(safe-area-inset-top));
    bottom: 92px;
    width: clamp(250px, 21vw, 316px);
    display: flex;
    flex-direction: column;
    /* Clicks between the controls belong to the ship. */
    pointer-events: none;
  }
  article :is(button, a, input, .details) {
    pointer-events: auto;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    font: 12px "JetBrains Mono", monospace;
    color: var(--quiet);
  }
  i {
    background: var(--gold);
    width: 7px;
    height: 7px;
  }
  h1 {
    font-size: clamp(36px, 3.5vw, 60px);
    letter-spacing: -0.04em;
    line-height: 1.1;
    margin: clamp(10px, 3.6vh, 48px) 0 clamp(10px, 2.2vh, 26px);
    font-weight: 500;
  }
  button,
  a {
    display: inline-flex;
    align-items: center;
    min-height: 40px;
    color: inherit;
    cursor: pointer;
    transition: color 0.2s, background 0.2s, border-color 0.2s;
  }
  button:hover,
  a:hover,
  .helm button[aria-pressed="true"],
  .deck[aria-expanded="true"],
  .rows button[aria-pressed="true"] {
    color: var(--gold);
  }
  button:focus-visible,
  a:focus-visible,
  input:focus-visible {
    outline: 2px solid var(--gold);
    outline-offset: 3px;
    border-radius: 2px;
  }
  nav {
    border-top: 1px solid var(--line);
  }
  .deck {
    width: 100%;
    min-height: 48px;
    justify-content: space-between;
    border-bottom: 1px solid var(--line);
    font-size: 18px;
    font-weight: 500;
  }
  .deck span {
    font-size: 13px;
    font-weight: 400;
    color: var(--quiet);
  }
  .deck[aria-expanded="true"] {
    border-color: var(--gold);
  }
  #project-detail {
    min-height: 0;
    display: flex;
  }
  .details {
    margin-top: 16px;
    width: 100%;
    overflow-y: auto;
    scrollbar-width: none;
    text-wrap: pretty;
  }
  .blurb {
    color: #dcdee0;
  }
  .actions {
    display: flex;
    gap: 18px;
    margin-top: 10px;
    font-size: 14px;
  }
  .primary {
    background: var(--gold);
    color: #18120d;
    font-weight: 600;
    padding: 0 14px;
    border-radius: 3px;
  }
  .primary:hover {
    background: #ffd9a9;
    color: #18120d;
  }
  .note {
    margin-top: 8px;
    font-size: 13px;
    color: var(--quiet);
  }
  section {
    margin-top: clamp(12px, 2.4vh, 24px);
  }
  h2 {
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 4px;
  }
  .rows button {
    position: relative;
    width: 100%;
    min-height: 32px;
    justify-content: space-between;
    font-size: 14px;
    border-bottom: 1px solid #ffffff14;
    text-align: left;
  }
  .count {
    font: 12px "JetBrains Mono", monospace;
    color: var(--quiet);
  }
  .bar {
    position: absolute;
    left: 0;
    bottom: -1px;
    height: 1px;
    background: var(--gold);
    opacity: 0.75;
  }
  .record {
    display: flex;
    gap: 12px;
    margin-top: 12px;
    font-size: 13px;
    color: #d3d6d9;
  }
  .record img {
    flex: none;
    width: 72px;
    height: 72px;
    object-fit: cover;
    border-radius: 3px;
    background: #1a1f25;
  }
  .record strong,
  .record em {
    display: block;
    color: #f5f4ee;
  }
  .record em {
    color: var(--quiet);
  }
  label {
    display: flex;
    justify-content: space-between;
    font-size: 14px;
    color: #dcdee0;
  }
  output {
    font-family: "JetBrains Mono", monospace;
  }
  input[type="range"] {
    width: 100%;
    height: 32px;
    accent-color: var(--gold);
    cursor: pointer;
  }
  .verdict {
    font-size: 14px;
    color: #dcdee0;
  }
  .verdict strong {
    display: block;
    color: #ffb45e;
  }
  .verdict.kept strong {
    color: #8ce0a6;
  }
  .back {
    margin-top: 20px;
  }
  .tag {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 1;
    pointer-events: none;
  }
  .tag span {
    position: absolute;
    bottom: 26px;
    left: 0;
    transform: translateX(-50%);
    white-space: nowrap;
    padding: 4px 9px;
    border-radius: 3px;
    background: #070a0ee6;
    color: var(--gold);
    font-size: 13px;
    font-weight: 500;
  }
  .tag::after {
    content: "";
    position: absolute;
    bottom: 4px;
    left: 0;
    width: 1px;
    height: 22px;
    background: var(--gold);
  }
  footer {
    position: absolute;
    left: var(--edge);
    right: var(--edge);
    bottom: max(3vh, env(safe-area-inset-bottom));
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 24px;
    font-size: 14px;
    color: #c9ced3;
  }
  .links,
  .helm {
    display: flex;
    align-items: center;
    gap: 22px;
  }
  .helm {
    gap: 18px;
  }
  .icon {
    min-width: 24px;
    justify-content: center;
  }
  svg {
    width: 19px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.7;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .warp:disabled {
    opacity: 0.5;
    cursor: wait;
  }
  .status {
    color: var(--gold);
    max-width: 44ch;
    text-align: right;
  }
  .console {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    overflow: hidden;
  }
  .console :global(.min-h-screen) {
    min-height: 0;
    height: 100%;
    padding: 0;
  }
  .console :global(#boid-target) {
    height: 100% !important;
    max-width: none;
    border-radius: 0;
    background: radial-gradient(ellipse, #11251f, #050e0d);
    font:
      clamp(12px, 1.15vw, 16px) "JetBrains Mono",
      monospace;
    overflow-wrap: anywhere;
  }
  .console :global(.scrollbar-thin) {
    padding: 14px;
  }
  .console :global(input) {
    min-width: 0;
  }
  .console :global(.flex-1) {
    min-width: 0;
  }

  .console :global(.absolute.inset-0) {
    overflow: auto;
    justify-content: safe center;
  }
  .plain {
    position: absolute;
    inset: 0;
    z-index: 5;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 12px;
    background: #05070a;
    padding: 5vw;
  }
  @media (max-height: 800px) and (min-width: 760px) {
    .deck {
      min-height: 40px;
      font-size: 16px;
    }
    .details {
      margin-top: 10px;
    }
    .rows button {
      min-height: 27px;
    }
  }
  @media (max-width: 759px), (max-aspect-ratio: 1.05) {
    article {
      top: max(14px, env(safe-area-inset-top));
      width: auto;
      right: var(--edge);
      bottom: auto;
    }
    .brand {
      position: absolute;
      right: 0;
      top: 10px;
      font-size: 11px;
    }
    h1 {
      font-size: 28px;
      margin: 0 0 10px;
    }
    nav {
      display: grid;
      grid-template-columns: repeat(3, auto);
      justify-content: space-between;
      border-top: 0;
      border-bottom: 1px solid var(--line);
    }
    .deck {
      min-height: 42px;
      border-bottom: 2px solid transparent;
      margin-bottom: -1px;
      font-size: 16px;
    }
    .deck span {
      display: none;
    }
    .details {
      margin-top: 10px;
      font-size: 14px;
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 0 14px;
      align-items: center;
    }
    .actions {
      margin: 0;
      flex-direction: column;
      gap: 0;
      align-items: stretch;
    }
    .actions a {
      min-height: 32px;
      font-size: 13px;
    }
    .details > .note {
      display: none;
    }
    section {
      grid-column: 1 / -1;
      min-width: 0;
      margin-top: 10px;
    }
    .rows {
      display: flex;
      gap: 16px;
      overflow-x: auto;
      scrollbar-width: none;
      margin-right: calc(-1 * var(--edge));
      padding-right: var(--edge);
    }
    .rows button {
      min-height: 38px;
      gap: 7px;
      white-space: nowrap;
    }
    .record {
      margin-top: 8px;
    }
    .record img {
      width: 56px;
      height: 56px;
    }
    .veil {
      background: linear-gradient(#030508f0, #030508a8 11%, transparent 19%, transparent 78%, #030508f2);
    }
    .docked .veil {
      background: linear-gradient(#030508f2, #030508c4 32%, transparent 46%, transparent 78%, #030508f2);
    }
    footer {
      flex-direction: column-reverse;
      align-items: stretch;
      gap: 0;
      bottom: max(8px, env(safe-area-inset-bottom));
      font-size: 13px;
    }
    .links {
      justify-content: space-between;
      gap: 8px;
    }
    .helm {
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0 14px;
    }
    .status {
      flex-basis: 100%;
      max-width: none;
      text-align: left;
    }
    .console {
      width: 94vw !important;
      height: min(56dvh, 500px) !important;
      box-shadow: 0 0 0 5px #23282c;
    }
    .console :global(input) {
      font-size: 16px;
    }
  }
  @media (max-height: 600px) and (min-aspect-ratio: 1.05) {
    article {
      top: max(8px, env(safe-area-inset-top));
      bottom: 54px;
      width: 32%;
    }
    .brand {
      display: none;
    }
    h1 {
      font-size: 24px;
      margin: 0 0 6px;
    }
    .deck {
      min-height: 32px;
      font-size: 14px;
    }
    .details {
      margin-top: 6px;
      font-size: 13px;
    }
    footer {
      bottom: max(4px, env(safe-area-inset-bottom));
      font-size: 13px;
      gap: 12px;
    }
    .links,
    .helm {
      gap: 14px;
    }
    .console {
      width: min(76vw, 620px) !important;
      height: 62dvh !important;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    button,
    a {
      transition: none;
    }
  }
</style>
