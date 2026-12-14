<script lang="ts">

    import { replaceState } from '$app/navigation';
    import { page } from '$app/state';
    import { base } from '$app/paths';
    import BoidBackground from '$lib/components/BoidBackground.svelte';
    import HortiplannerPresence from '$lib/components/HortiplannerPresence.svelte';
    import Blueprint from '$lib/components/themes/Blueprint.svelte';
    import Terminal from '$lib/components/themes/Terminal.svelte';
    import type { PortfolioData } from '$lib/types';
    
    import Meridian from '$lib/meridian/Meridian.svelte';
    let classic = $state(false);
    function setClassic(enabled: boolean) {
        classic = enabled;
        const url = new URL(location.href);
        if (enabled) url.searchParams.set('view','blueprint');
        else url.searchParams.delete('view');
        replaceState(url, page.state);
    }
    $effect(() => { classic = new URL(location.href).searchParams.get('view') === 'blueprint'; });

    // --- Configuration ---
    const themes = {
        blueprint: { 
            component: Blueprint, 
            name: 'Blueprint Dark', 
            bg: '#172554', // blue-950
            boids: '#60a5fa', // blue-400
            predator: '#cfd8e3', // light grey
            wireframe: true, 
            count: 400,
            variant: 'dark'
        }, 
        blueprint_light: { 
            component: Blueprint, 
            name: 'Blueprint Light', 
            bg: '#eff6ff', // blue-50
            boids: '#1e3a8a', // blue-900
            predator: '#8B0000', // blood red
            wireframe: true, 
            count: 400,
            variant: 'light'
        },
        terminal: {
            component: Terminal,
            name: 'Terminal',
            bg: '#300a24', // Ubuntu Aubergine
            boids: '#E95420', // Ubuntu Orange
            predator: '#ffffff', // White
            wireframe: false,
            count: 300,
            variant: 'dark'
        }
    } as const satisfies Record<
        string,
        {
            component: any;
            name: string;
            bg: string;
            boids: string;
            predator: string;
            wireframe: boolean;
            count: number;
            variant: 'light' | 'dark';
        }
    >;

    type ThemeKey = keyof typeof themes;
    // Removed themeOrder constant as we are using direct switching logic now
    
    let currentTheme = $state<ThemeKey>('blueprint');
    let lastBlueprintTheme = $state<ThemeKey>('blueprint'); // Remembers if we were in light or dark mode
    let lastInteractionTime = $state(0);
    let typingPoint = $state<{x: number, y: number} | null>(null);
    let showTrails = $state(false);
    
    let fps = $state(0);
    const gitHash = __GIT_HASH__; 
    let boidBackground = $state<any>(null);

    // Derived theme properties
    let ActiveComponent = $derived(themes[currentTheme].component);
    let backgroundColor = $derived(themes[currentTheme].bg);
    let boidColor = $derived(themes[currentTheme].boids);
    let predatorColor = $derived(themes[currentTheme].predator);
    let isWireframe = $derived(themes[currentTheme].wireframe);
    let boidCount = $derived(themes[currentTheme].count);
    let boidLayerKey = $derived(`${boidCount}`);
    let variant = $derived(themes[currentTheme].variant);
    let isTerminal = $derived(currentTheme === 'terminal');
    // What Safari paints its status bar and toolbar with. The dark Blueprint
    // theme sits under the galaxy's scrim, so its chrome is darker than its
    // nominal background; the others are their own colour.
    let chromeColor = $derived(!classic ? '#05070a' : currentTheme === 'blueprint' ? '#0a1026' : themes[currentTheme].bg);
    let clockNow = $state(0);
    // A link can nominate a background; hovering or focusing it swaps the scene.
    let activeLinkLabel = $state<string | null>(null);
    let observeStrength = $derived(
        isTerminal
            ? Math.max(0, Math.pow(Math.max(0, 1 - ((clockNow - lastInteractionTime) / 60000)), 0.7))
            : 0
    );
    
    // Data
    const portfolioData: PortfolioData = {
        name: "Scott Powdrill (jellman86)",
        avatarUrl: "https://avatars.githubusercontent.com/u/179294116?v=4",
        bio: "Stuff I've made, mostly for my own homelab.",
        links: [
            {
                label: "YA-WAMF",
                url: "https://github.com/Jellman86/YetAnother-WhosAtMyFeeder",
                icon: "🚀",
                iconUrl: `${base}/icons/yawamf.png`,
                demoUrl: "https://yetanotherwhosatmyfeeder.pownet.uk",
                background: "boids",
                blurb: "Watches the bird feeder and names what turns up."
            },
            {
                label: "Optimisarr",
                url: "https://github.com/Jellman86/optimisarr",
                icon: "🎞️",
                iconUrl: `${base}/icons/optimisarr.png`,
                background: "macroblocks",
                blurb: "Re-encodes a media library and checks its own work."
            },
            {
                label: "Hortiplanner",
                url: "https://github.com/Jellman86/hortiplanner",
                icon: "🌿",
                iconUrl: `${base}/icons/hortiplanner.png`,
                background: "botany",
                blurb: "Record keeping for small plant nurseries, built for the bench."
            },
            {
                label: "GitHub",
                url: "https://github.com/jellman86",
                icon: "💻",
                iconGlyph: "github",
                blurb: "All of it, including what didn't work."
            },
            {
                label: "LinkedIn",
                url: "https://www.linkedin.com/in/scott-powdrill-3b727b10b/",
                icon: "💼",
                iconGlyph: "linkedin",
                blurb: "The formal version."
            }
        ]
    };

    let activeLink = $derived(portfolioData.links.find((l) => l.label === activeLinkLabel));
    // The page rests on the galaxy. A link can call something else up while it
    // has focus, and the galaxy goes out to make room: YA-WAMF swaps it for
    // the flock, Optimisarr for the flock resolved into macroblocks,
    // Hortiplanner for a living glasshouse grown over an empty ground. The
    // Terminal keeps its birds throughout — the observers gathering round the
    // window while you type are the whole point of that theme, and nothing
    // there can be hovered to ask for them.
    let backgroundMode = $derived<'stars' | 'boids' | 'macroblocks' | 'none'>(
        activeLink?.background === 'macroblocks' ? 'macroblocks'
        : activeLink?.background === 'botany' ? 'none'
        : activeLink?.background === 'boids' || isTerminal ? 'boids'
        : 'stars'
    );
    let hortiplannerPresent = $derived(activeLink?.background === 'botany');

    // Stats colors based on variant
    let statsColors = $derived(currentTheme === 'terminal' ?
        'bg-black/80 border-green-500/50 text-green-500' :
        variant === 'dark' ? 
        'bg-slate-950/60 border-blue-500/30 text-blue-400' : 
        'bg-white/60 border-blue-600/30 text-blue-700'
    );

    function handleInteraction(point?: {x: number, y: number}) {
        lastInteractionTime = performance.now();
        if (point) typingPoint = point;
    }

    // Toggles between Light/Dark for Blueprint only
    function toggleLightDark() {
        if (currentTheme === 'blueprint') {
            currentTheme = 'blueprint_light';
            lastBlueprintTheme = 'blueprint_light';
        } else if (currentTheme === 'blueprint_light') {
            currentTheme = 'blueprint';
            lastBlueprintTheme = 'blueprint';
        }
    }

    // Switches between OS styles (Blueprint <-> Terminal)
    function switchOS() {
        if (currentTheme === 'terminal') {
            currentTheme = lastBlueprintTheme;
        } else {
            // Save current state if we are currently in a blueprint mode (though state tracks it anyway)
            if (currentTheme === 'blueprint' || currentTheme === 'blueprint_light') {
                lastBlueprintTheme = currentTheme;
            }
            currentTheme = 'terminal';
        }
    }


    // The document itself, behind everything, in the theme's colour: Safari
    // shows it at the safe-area edges and while rubber-banding.
    $effect(() => {
        document.documentElement.style.backgroundColor = chromeColor;
        document.body.style.backgroundColor = chromeColor;
        return () => {
            document.documentElement.style.backgroundColor = '';
            document.body.style.backgroundColor = '#0a1026';
        };
    });

    $effect(() => {
        if (!classic) return;
        let raf = 0;
        const tick = () => {
            clockNow = performance.now();
            raf = requestAnimationFrame(tick);
        };
        tick();
        return () => cancelAnimationFrame(raf);
    });
</script>

<svelte:head>
    <title>Scott Powdrill | Infrastructure Engineer</title>
    <meta
        name="description"
        content="Scott Powdrill (jellman86) - Infrastructure Engineer Portfolio. Exploring the boundary between digital systems and the natural world."
    />
    <link rel="canonical" href="https://pownet.uk/" />
    <meta property="og:url" content="https://pownet.uk/" />
    <meta property="og:title" content="Scott Powdrill | Infrastructure Engineer" />
    <meta
        property="og:description"
        content="Infrastructure engineer portfolio. Exploring the boundary where digital systems meet the natural world."
    />
    <meta name="twitter:title" content="Scott Powdrill | Infrastructure Engineer" />
    <meta
        name="twitter:description"
        content="Infrastructure engineer portfolio. Exploring the boundary where digital systems meet the natural world."
    />
    <!-- Safari paints its bars from this. Prerendered, so the first paint
         matches too; the only one in the document, because Safari honours
         the first it finds and would ignore a change behind a static one. -->
    <meta name="theme-color" content={chromeColor} />
</svelte:head>

{#if !classic}
    <Meridian data={portfolioData} onClassic={() => setClassic(true)} />
{:else}
<div class="relative min-h-screen w-full overflow-hidden transition-colors duration-1000" style="background-color: {backgroundColor}">
    <!-- WebGL Background Layer -->
    {#key boidLayerKey}
        <BoidBackground 
            bind:this={boidBackground}
            {boidCount} 
            color={boidColor} 
            {backgroundColor} 
            wireframe={isWireframe} 
            {predatorColor} 
            {showTrails} 
            bind:fps 
            {isTerminal}
            {lastInteractionTime}
            {typingPoint}
            {gitHash}
            {backgroundMode}
        />
    {/key}

    <HortiplannerPresence active={hortiplannerPresent} {variant} />

    <div
        class="terminal-observe-pulse pointer-events-none absolute inset-0 z-[5]"
        style="opacity: {observeStrength * 0.42}; --pulse-alpha: {0.04 + observeStrength * 0.16}; --vignette-alpha: {0.02 + observeStrength * 0.14};"
    ></div>

    <!-- UI Overlay -->
    <main class="relative z-10">
        <ActiveComponent
            data={portfolioData}
            {variant}
            bind:showTrails={showTrails}
            toggleTheme={toggleLightDark}
            onInteraction={handleInteraction}
            onLinkActivate={(label: string | null) => (activeLinkLabel = label)}
        />
    </main>

    <!-- Footer -->
    <footer class="fixed bottom-6 left-4 sm:left-6 max-[380px]:bottom-[4.5rem] z-40 pointer-events-auto">
        <a
            href="{base}/privacy"
            class="inline-flex items-center px-3 py-2 border {statsColors} backdrop-blur-md text-[10px] font-mono font-bold uppercase tracking-[0.2em] opacity-80 hover:opacity-100 transition-opacity focus:outline-none focus-visible:ring-1 focus-visible:ring-current"
        >
            Privacy
        </a>
    </footer>

    <!-- Theme Switcher & Stats -->
    <div class="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3 pointer-events-auto">
        
        <button class="rounded-full border px-4 py-2 text-xs font-mono backdrop-blur-md focus-visible:outline-2 {statsColors}" onclick={() => setClassic(false)}>Return to ship</button>
        <!-- OS Switcher (Blueprint <-> Terminal) -->
        <button 
            class="flex items-center justify-center w-10 h-10 rounded-full backdrop-blur-md border shadow-lg transition-all active:scale-95 
            {currentTheme === 'terminal' ? 'bg-green-900/20 border-green-500 text-green-500 hover:bg-green-900/40' : 
                variant === 'dark' ? 'bg-black/10 border-white/10 text-white hover:bg-white/10' : 
                'bg-black/10 border-white/10 text-blue-900 hover:bg-black/5'}"
            onclick={switchOS}
            title={currentTheme === 'terminal' ? 'Switch to Blueprint OS' : 'Switch to Terminal OS'}
            aria-label="Switch OS"
        >
            {#if currentTheme === 'terminal'}
                <!-- Blueprint Icon (Go back to UI) -->
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
            {:else}
                <!-- Terminal Icon (Go to Terminal) -->
                <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            {/if}
        </button>

        <div class="flex items-stretch gap-2">
            <!-- Copy Diagnostics -->
            <button 
                class="flex items-center justify-center px-3 border {statsColors} backdrop-blur-md transition-all active:scale-95 hover:bg-black/5"
                onclick={async () => {
                    const data = boidBackground?.getDiagnosticsData();
                    if (data) {
                        try {
                            await navigator.clipboard.writeText(data);
                            alert('Diagnostics copied to clipboard!');
                        } catch (err) {
                            console.error('Failed to copy: ', err);
                        }
                    }
                }}
                title="Copy Diagnostics to Clipboard"
                aria-label="Copy Diagnostics"
            >
                <svg class="w-4 h-4 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                </svg>
            </button>

            <!-- Diagnostics Toggle -->
            <button 
                class="flex items-center justify-center px-3 border {statsColors} backdrop-blur-md transition-all active:scale-95 hover:bg-black/5"
                onclick={() => boidBackground?.runDiagnostics()}
                title="Toggle Visual Debug Mode"
                aria-label="Toggle Debug Mode"
            >
                <svg class="w-4 h-4 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            </button>

            <!-- Trails Toggle -->
            <button 
                class="flex items-center justify-center px-3 border {statsColors} backdrop-blur-md transition-all active:scale-95 hover:bg-black/5"
                onclick={() => showTrails = !showTrails}
                title={showTrails ? 'Hide Trails' : 'Show Trails'}
                aria-label="Toggle Trails"
            >
                <svg class="w-4 h-4 pointer-events-none {showTrails ? 'opacity-100' : 'opacity-30'}" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
            </button>

            <!-- Stats -->
            <div class="flex flex-col items-end gap-1 px-3 py-2 border {statsColors} backdrop-blur-md text-[9px] font-mono font-bold hover:opacity-100 transition-opacity group">
                <p class="tracking-widest">
                    <span class="{currentTheme === 'terminal' ? 'text-green-400' : variant === 'dark' ? 'text-blue-400' : 'text-blue-600'}">{fps}</span>_FPS
                </p>
                <p class="opacity-50 uppercase tracking-tighter">BUILD_{gitHash}</p>
            </div>
        </div>
    </div>
</div>

{/if}
<style>
    :global(body) {
        margin: 0;
        overflow-x: hidden; 
    }

    .terminal-observe-pulse {
        background:
            radial-gradient(55% 45% at 50% 50%, rgba(233, 84, 32, var(--pulse-alpha)) 0%, rgba(233, 84, 32, 0) 72%),
            radial-gradient(120% 90% at 50% 50%, rgba(0, 0, 0, var(--vignette-alpha)) 0%, rgba(0, 0, 0, 0) 78%);
        animation: ominousPulse 4.8s ease-in-out infinite;
        transition: opacity 350ms ease;
        transform-origin: center center;
    }

    @keyframes ominousPulse {
        0%, 100% { transform: scale(1); filter: saturate(1) brightness(1); }
        50% { transform: scale(1.02); filter: saturate(1.12) brightness(1.08); }
    }
</style>
