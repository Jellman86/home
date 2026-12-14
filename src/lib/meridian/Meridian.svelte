<script lang="ts">
  import { onMount, tick } from "svelte";
  import { base } from "$app/paths";
  import type { PortfolioData } from "$lib/types";
  import type { mountScene } from "./scene";
  import Terminal from "$lib/components/themes/Terminal.svelte";

  let { data, onClassic }: { data: PortfolioData; onClassic: () => void } =
    $props();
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
    event = $state(0);
  // Automatic encounters update the button label only. Only an explicit
  // preview increments the request counter and seeks into the animation.
  let loaded = $state(false),
    failed = $state(false),
    width = $state(0),
    height = $state(0);
  let projects = $derived(
    ["boids", "macroblocks", "botany"].map((kind) =>
      data.links.find((link) => link.background === kind),
    ),
  );
  let selected = $derived(projects[mode - 1]);
  let hasTerminal = $state(false);
  let active = $derived(mode === 4 && (width > 0 || failed));
  let returnButton = $state<HTMLButtonElement>();
  let arrived = $state(0);
  const eventNames = ["Nebula", "Comet", "Clear sky"];
  let eventLabel = $state(0);
  const decks = ["Aviary", "Media lab", "Glasshouse"];
  const marks = [
    "M3 16c6 0 7-11 15-11l-2 4 5 1-5 2q-1 7-10 6l-3 2 1-4Zm3 0 6-4",
    "M3 5h18v14H3z M7 5v14M17 5v14M3 10h4m10 0h4M3 14h4m10 0h4",
    "M5 19Q0 7 20 3q1 17-15 16Zm-2 2 12-12",
  ];
  function visit(target: number) {
    if (target === mode && !fluid) return;
    if (target === 4) hasTerminal = true;
    const exiting = mode === 4;
    fluid = target === 5;
    mode = fluid ? 0 : target;

    if (exiting)
      tick().then(() => {
        if (fluid) returnButton?.focus();
        else if (mode) document.getElementById("deck-" + mode)?.focus();
        else terminalButton?.focus();
      });
  }
  function exterior(fleet: boolean) {
    broad = fleet;
    visit(0);
  }
  function unavailable() {
    failed = true;
    engine?.destroy();
    engine = undefined;
  }
  onMount(() => {
    paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    import("./scene")
      .then(({ mountScene }) => {
        if (disposed) return;
        engine = mountScene(
          sky,
          space,
          base + "/models/meridian.glb",
          (w, h) => {
            width = w;
            height = h;
          },
          unavailable,
          () => (loaded = true),
          (name) => (destination = name),
          (n) => (arrived = n),
          (n) => {
            eventLabel = n;

          },
          visit,
        );
      })
      .catch(() => {
        if (!disposed) unavailable();
      });
    return () => {
      disposed = true;
      engine?.destroy();
    };
  });
  $effect(() => engine?.update({ mode, broad, paused, fluid, event, jumps }));
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === "Escape") visit(fluid ? 4 : 0);
  }}
/>
<div class="flight" class:inside={mode === 4} class:unavailable={failed}>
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
  <header>
    <span class="brand"><i></i> pownet.uk</span>
    {#if !failed}
      <button
        class="utility warp"
        disabled={!loaded || destination === "In transit"}
        onclick={() => {
          exterior(true);
          jumps++;
        }}
      >
        Warp
      </button>
      <button
        class="utility"
        aria-label={["Preview nebula", "Preview comet", "Clear sky"][
          eventLabel
        ]}
        onclick={() => {
          exterior(true);
          event += 3 - event % 3 + (eventLabel + 1) % 3;
        }}
      >
        {eventNames[eventLabel]}
      </button>
      <button
        class="utility"
        aria-label={paused ? "Play animation" : "Pause animation"}
        onclick={() => (paused = !paused)}
      >
        <svg class="motion" viewBox="0 0 20 20" aria-hidden="true">
          <path d={paused ? "M6 4 16 10 6 16Z" : "M7 4V16M13 4V16"} />
        </svg>
      </button>
    {/if}
    <button class="utility" onclick={onClassic}>Blueprint</button>
  </header>

  <main>
    {#if mode !== 4}
      <article>
        <h1>Jailman86<span class="sr-only"> · {data.name}</span></h1>
        <nav aria-label="Explore projects">
          {#each projects as project, i}
            {#if project}
              <button
                class="deck"
                id={"deck-" + (i + 1)}
                aria-controls="project-detail"
                aria-expanded={mode === i + 1}
                onclick={() => visit(mode === i + 1 ? 0 : i + 1)}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d={marks[i]} />
                </svg>
                {project.label}
                <span aria-hidden="true">{mode === i + 1 ? "−" : "+"}</span>
              </button>
            {/if}
          {/each}
        </nav>
        <div id="project-detail" aria-live="polite">
          {#if selected}
            <div class="details">
              <p>{selected.blurb}</p>
              {#if selected.status}<p>
                  {selected.statusNote ?? "Coming soon"}
                </p>{:else}<div class="actions">
                  <a
                    class="primary"
                    href={selected.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Repository ↗
                  </a>
                  {#if selected.demoUrl}<a
                      href={selected.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Demo ↗
                    </a>{/if}
                </div>{/if}
            </div>
          {:else if fluid}
            <button
              bind:this={returnButton}
              class="primary back"
              onclick={() => visit(4)}
            >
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
        <Terminal {data} onFlight={visit} {active} canJump={!failed} />
      </div>
    {/if}
  </main>
  <div class="status" role="status">
    {failed
      ? "3D view unavailable"
      : !loaded
        ? "Loading ship…"
        : selected
          ? arrived === mode
            ? decks[mode - 1]
            : "Approaching " + decks[mode - 1]
          : fluid
            ? "Signal 8472"
            : mode === 4
              ? ""
              : destination}
  </div>
  <footer>
    {#each data.links.filter((link) => !link.background && !link.status) as link}
      <a href={link.url} target="_blank" rel="noopener noreferrer">
        {link.label} ↗
      </a>
    {/each}
    <button
      bind:this={terminalButton}
      aria-expanded={mode === 4}
      class="terminal"
      onclick={() => visit(mode === 4 ? 0 : 4)}
    >
      {#if mode === 4}Exit{:else}<span aria-hidden="true">›_&nbsp;</span> Terminal{/if}
    </button>
    <a href="{base}/privacy">Privacy</a>
    {#if !failed}
      <div class="views">
        <button aria-pressed={!mode && !broad} onclick={() => exterior(false)}>
          Ship
        </button>
        <button aria-pressed={!mode && broad} onclick={() => exterior(true)}>
          Fleet
        </button>
      </div>
    {/if}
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
    font:
      15px "Space Grotesk",
      sans-serif;
    --edge: clamp(26px, 5vw, 100px);
    --gold: #f4c184;
  }
  canvas,
  .veil {
    position: absolute;
    inset: 0;
    height: 100%;
    width: 100%;
    z-index: -2;
  }
  .veil {
    pointer-events: none;
    z-index: -1;
    background:
      linear-gradient(90deg, #040609f5, #040609aa 23%, transparent 48%),
      linear-gradient(
        0deg,
        #030508db,
        transparent 23%,
        transparent 82%,
        #03050860
      );
  }
  .inside .veil {
    background: linear-gradient(
      0deg,
      #030508de,
      transparent 20%,
      transparent 80%,
      #030508b0
    );
  }
  .unavailable {
    background: radial-gradient(ellipse at 80% 70%, #333334, #050709 63%);
  }
  header,
  footer {
    position: absolute;
    left: var(--edge);
    right: var(--edge);
    display: flex;
    align-items: center;
    gap: 9px;
  }
  header {
    top: 5%;
    font:
      12px "JetBrains Mono",
      monospace;
  }
  .brand {
    margin-right: auto;
    display: flex;
    align-items: center;
    gap: 11px;
  }
  i {
    background: var(--gold);
    width: 7px;
    height: 7px;
    box-shadow: 0 0 10px #ffc58e70;
  }
  footer {
    bottom: 5%;
    font-size: 13px;
  }
  button,
  a {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    min-height: 42px;
    padding: 0 15px;
    border-radius: 6px;
    color: #eee;
    border: 1px solid #ffffff30;
    background: #0a0d12a8;
    cursor: pointer;
    transition:
      background 0.22s,
      border-color 0.22s,
      color 0.22s;
  }
  button:hover,
  a:hover,
  button[aria-pressed="true"],
  button[aria-expanded="true"] {
    border-color: #eabd7da3;
    color: var(--gold);
    background: #241e18ee;
  }
  button:focus-visible,
  a:focus-visible {
    outline: 2px solid var(--gold);
    outline-offset: 4px;
  }
  .utility {
    min-width: 41px;
    padding: 0 12px;
    font-size: 11px;
  }
  article {
    position: absolute;
    left: var(--edge);
    top: clamp(110px, 27%, 450px);
    width: clamp(234px, 20vw, 305px);
  }
  h1 {
    font-size: clamp(36px, 3.6vw, 64px);
    letter-spacing: -0.055em;
    line-height: 1.14;
    margin-bottom: 30px;
    font-weight: 500;
  }
  nav {
    display: grid;
    gap: 8px;
  }
  .deck {
    justify-content: flex-start;
    gap: 14px;
    min-height: 52px;
    font-size: 16px;
    font-weight: 500;
    background: #101419bd;
  }
  svg {
    width: 19px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linejoin: round;
    stroke-linecap: round;
    color: var(--gold);
  }
  .deck span {
    margin-left: auto;
    font:
      17px "JetBrains Mono",
      monospace;
    color: #ccc;
  }
  .details {
    margin-top: 18px;
    font-size: 14px;
    color: #d8d9db;
    line-height: 1.45;
    text-wrap: pretty;
  }
  .actions {
    display: flex;
    gap: 8px;
    margin-top: 12px;
    font-size: 13px;
  }
  .primary {
    background: var(--gold);
    color: #18120d;
    font-weight: 600;
  }
  .back {
    margin-top: 20px;
  }
  .views {
    margin-left: auto;
    display: flex;
    gap: 4px;
  }
  .status {
    position: absolute;
    bottom: calc(5% + 60px);
    right: var(--edge);
    font:
      12px "JetBrains Mono",
      monospace;
    color: var(--gold);
    text-shadow: 0 1px 5px black;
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
  @media (max-height: 790px) {
    article {
      top: 19%;
    }
    h1 {
      margin-bottom: 18px;
    }
    .deck {
      min-height: 45px;
    }
  }
  @media (max-width: 759px), (max-aspect-ratio: 1.05) {
    .flight {
      --edge: 5vw;
      min-height: 0;
    }
    header {
      top: 2%;
      gap: 4px;
      font-size: 11px;
    }
    .utility {
      padding: 0 6px;
      min-height: 38px;
      min-width: 32px;
    }
    article {
      top: 11%;
      width: 90%;
    }
    h1 {
      font-size: 32px;
      margin-bottom: 14px;
    }
    nav {
      grid-template-columns: repeat(3, 1fr);
      gap: 5px;
    }
    .deck {
      justify-content: center;
      gap: 5px;
      font-size: clamp(12px, 3.2vw, 15px);
      padding: 0 3px;
      min-height: 44px;
    }
    svg {
      width: 15px;
    }
    .deck span {
      display: none;
    }
    .details {
      margin-top: 10px;
      font-size: 13px;
      max-width: 415px;
    }
    .actions {
      margin-top: 8px;
    }
    .actions a {
      min-height: 38px;
    }
    footer {
      bottom: 2%;
      gap: 5px;
      flex-wrap: wrap;
      font-size: 12px;
    }
    footer a,
    footer button {
      padding: 0 8px;
      min-height: 40px;
    }
    .views {
      position: absolute;
      bottom: 50px;
      right: 0;
    }
    .status {
      bottom: calc(2% + 64px);
      left: var(--edge);
      right: auto;
    }
    .veil {
      background: linear-gradient(
        #030508ce,
        transparent 53%,
        transparent 77%,
        #030508ef
      );
    }
  }
  @media (max-width: 399px) {
    svg {
      display: none;
    }
    footer a,
    footer button {
      padding: 0 5px;
      font-size: 11px;
    }
  }
  .warp {
    color: var(--gold);
  }
  .warp:disabled {
    opacity: 0.6;
    cursor: wait;
  }
  @media (max-width: 370px) {
    .brand {
      font-size: 0;
      gap: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    button,
    a {
      transition: none;
    }
  }

  .flight {
    --edge: max(5vw, env(safe-area-inset-left), env(safe-area-inset-right));
  }
  header {
    top: max(4%, env(safe-area-inset-top));
  }
  footer {
    bottom: max(4%, env(safe-area-inset-bottom));
  }
  .motion {
    display: block;
    width: 17px;
    stroke-width: 2;
  }
  .unavailable canvas {
    display: none;
  }
  .status:not(:empty) {
    border-radius: 3px;
    padding: 4px 7px;
    background: #06090ec4;
  }
  .console :global(.absolute.inset-0) {
    overflow: auto;
    justify-content: safe center;
  }
  @media (max-width: 759px), (max-aspect-ratio: 1.05) {
    header {
      top: max(1.6%, env(safe-area-inset-top));
    }
    article {
      top: max(10%, calc(env(safe-area-inset-top) + 46px));
    }
    footer {
      bottom: max(1.5%, env(safe-area-inset-bottom));
      display: grid;
      grid-template-columns: repeat(4, auto);
      gap: 4px;
    }
    .views {
      position: static;
      grid-column: 3/5;
      grid-row: 1;
      justify-self: end;
    }
    footer > a,
    footer > .terminal {
      grid-row: 2;
    }
    .status {
      bottom: calc(max(1.5%, env(safe-area-inset-bottom)) + 51px);
      font-size: 0.67rem;
    }
    .console {
      width: 94vw !important;
      height: min(56dvh, 500px) !important;
      box-shadow: 0 0 0 5px #23282c;
    }
    .console :global(input) {
      font-size: 16px;
    }
    .inside .views {
      display: none;
    }
    .inside .status {
      display: none;
    }
  }
  @media (max-height: 600px) and (min-aspect-ratio: 1.05) {
    header {
      top: max(6px, env(safe-area-inset-top));
    }
    footer {
      bottom: max(6px, env(safe-area-inset-bottom));
    }
    article {
      top: 54px;
      bottom: 56px;
      overflow: auto;
      width: 34%;
      left: var(--edge);
    }
    h1 {
      font-size: 25px;
      margin-bottom: 8px;
    }
    .deck {
      min-height: 35px;
      font-size: 0.85rem;
    }
    nav {
      gap: 4px;
      grid-template-columns: 1fr;
    }
    .details {
      margin-top: 6px;
      font-size: 0.78rem;
    }
    .actions {
      margin-top: 6px;
    }
    .views {
      position: static;
      display: flex;
      grid-column: auto;
      grid-row: auto;
    }
    footer {
      display: flex;
      flex-wrap: nowrap;
    }
    .status {
      bottom: 50px;
      left: auto;
      right: var(--edge);
    }
    .console {
      width: min(76vw, 620px) !important;
      height: 62dvh !important;
    }
  }
  @media (max-height: 560px) and (max-aspect-ratio: 1.05) {
    .flight {
      min-height: 540px;
    }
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
  @media (max-height: 700px) and (min-width: 760px) {
    .details {
      margin-top: 8px;
    }
  }
  @media (max-height: 740px) and (max-width: 759px) {
    article {
      top: max(9%, calc(env(safe-area-inset-top) + 44px));
    }
    h1 {
      margin-bottom: 8px;
      font-size: 28px;
    }
    .deck {
      min-height: 38px;
    }
    .details {
      margin-top: 6px;
    }
    .actions {
      margin-top: 4px;
    }
  }
</style>
