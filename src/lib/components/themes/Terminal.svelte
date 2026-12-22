<script lang="ts">
    import { fade, slide } from 'svelte/transition';
    import { tick } from 'svelte';
    import { base } from '$app/paths';
    import type { PortfolioData } from '$lib/types';

    let { data, onInteraction, onFlight, active=true, onCommand, canJump=true }: { active?: boolean; canJump?: boolean; onCommand?: (command: string) => string | null; onFlight?: (target: number) => void, data: PortfolioData, onInteraction?: (point?: {x: number, y: number}) => void } = $props();

    let position = $state({ x: 0, y: 0 });
    let isDragging = $state(false);
    let isMinimized = $state(false);
    let dragOffset = { x: 0, y: 0 };

    // Long-form Hortiplanner overview formatted for a 76-column terminal.
    const HORTIPLANNER_MD = `# Hortiplanner

Simple, open-source record keeping for small plant nurseries.

Hortiplanner is built for the people doing the work at the bench: scan a
label, tap what happened, and get on with the day. Stock counts, survival
figures, printed bench cards, and UK plant passport records come straight
from the work itself, with no separate paperwork.

Includes greenhouse temperature and humidity sensor logs, supplier invoice
reading, and optional nursery-chosen AI Q&A (Ask Hortiplanner).

Repo: https://github.com/Jellman86/hortiplanner`;

    // Terminal Logic
    let commandInput = $state("");
    let inputRef = $state<HTMLInputElement | null>(null);
    let terminalContentRef = $state<HTMLDivElement | null>(null);

    // Trigger interaction when typing
    $effect(() => {
        // Only trigger if there is actual input, avoiding initial load trigger
        if (commandInput && commandInput.length > 0 && onInteraction) {
            // Get the bounding box of the input area to tell boids where to look
            if (inputRef) {
                const rect = inputRef.getBoundingClientRect();
                onInteraction({
                    x: rect.left + (rect.width * 0.5),
                    y: rect.top + (rect.height * 0.5)
                });
            } else {
                onInteraction();
            }
        }
    });
    
    // Command History
    let cmdHistory = $state<string[]>([]);
    let historyIndex = $state(-1);
    let tempInput = "";

    // Decryption Logic
    let isDragOver = $state(false);
    let decryptionStatus = $state<'idle' | 'analyzing' | 'decrypting' | 'success' | 'fail'>('idle');
    let decryptedLink = $state("");
    let logBuffer = $state<string[]>([]);
    let sessionKey: CryptoKey | null = null;

    // Encrypted CV Data (AES-256-GCM)
    // Generated offline. Contains URL to OneDrive.
    // SECURITY: AES-GCM requires a unique IV per ciphertext for the same key.
    const ENC_IV_CV = "b128fe2d2f757430b6b08394";
    const ENC_DATA = "a4d1d27c821bb760bc2a4e15c9729585d70cb2ff497d23a49493513ca6aa78c40f40ad92e89e948e0344f2b04471c3cc68e9d24b87bb29fb42e64785366d89ddea6c6a490a2d413dc4a5af0ba46310d1e0c27e6391226dbb4f400d3763bfc83efaab966f";
    const ENC_IV_WEBHOOK = "4eaf9ef9611e50d0bc342988";
    const WEBHOOK_ENC = "52a9dd9e991be450f5f683fbee7ddd98834026ffbf30410dfc23c775c54fff1ff35877c6f7ba49e3b10c1d47bd07714f0788329cfe48897767b5ff9d0c472721c9ba35295b402594f5ee3477a4f1aeb4c43659941d704f554ab3cc1455c82944781afbfa46ad84145faf2dfc6862e7965ac4b243245c29305b74767adfb53035f72a6194abe3b9bdfcd6e8fb";

    function hexToBytes(hex: string) {
        const bytes = new Uint8Array(hex.length / 2);
        for (let i = 0; i < hex.length; i += 2) {
            bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
        }
        return bytes;
    }

    async function processFile(file: File) {
        decryptionStatus = 'analyzing';
        logBuffer = ["Mounting file system...", "Reading sector 0...", " Analyzing file structure..."];
        
        await new Promise(r => setTimeout(r, 800));
        
        const text = await file.text();
        const keyHex = text.trim();

        if (!/^[0-9a-fA-F]{64}$/.test(keyHex)) {
            logBuffer = [...logBuffer, "ERROR: Invalid key length.", "Integrity check failed."];
            decryptionStatus = 'fail';
            setTimeout(() => decryptionStatus = 'idle', 3000);
            return;
        }

        logBuffer = [...logBuffer, "Key format detected: AES-256-GCM", "Initiating decryption sequence..."];
        decryptionStatus = 'decrypting';

        // Fake "Fuss" Animation
        for (let i = 0; i < 15; i++) {
            await new Promise(r => setTimeout(r, 100));
            logBuffer = [...logBuffer, `Decrypting block ${i}... [${Math.random().toString(16).slice(2, 10)}] OK`];
            // keep buffer small
            if (logBuffer.length > 8) logBuffer.shift();
        }

        try {
            const keyBytes = hexToBytes(keyHex);
            const ivBytes = hexToBytes(ENC_IV_CV);
            const dataBytes = hexToBytes(ENC_DATA);

            const key = await window.crypto.subtle.importKey(
                "raw", keyBytes, { name: "AES-GCM" }, false, ["decrypt"]
            );
            sessionKey = key;

            const decrypted = await window.crypto.subtle.decrypt(
                { name: "AES-GCM", iv: ivBytes },
                key,
                dataBytes
            );

            const decoder = new TextDecoder();
            decryptedLink = decoder.decode(decrypted);
            
            logBuffer = [...logBuffer, "Decryption successful.", "Payload extracted."];
            decryptionStatus = 'success';
            
            pushHistory({
                cmd: './access_token.pem',
                output: 'Access Granted: Encrypted payload decrypted successfully.',
                type: 'text'
            });

        } catch (e) {
            console.error(e);
            logBuffer = [...logBuffer, "CRITICAL ERROR: Decryption failed.", "Invalid key or corrupted data."];
            decryptionStatus = 'fail';
            setTimeout(() => decryptionStatus = 'idle', 3000);
        }
    }

    function handleDragOver(e: DragEvent) {
        e.preventDefault();
        isDragOver = true;
    }

    function handleDragLeave(e: DragEvent) {
        e.preventDefault();
        isDragOver = false;
    }

    function handleDrop(e: DragEvent) {
        e.preventDefault();
        isDragOver = false;
        
        if (e.dataTransfer && e.dataTransfer.files.length > 0) {
            processFile(e.dataTransfer.files[0]);
        }
    }

    // Initial history mimics the static view
    let history = $state<{cmd: string, output: string | any, type?: 'text'|'component'|'privacy'}[]>([
        { cmd: '', output: 'Pownet OS. Type "help" if you want the list, or just try things.', type: 'text' }
    ]);

    let fileInputRef = $state<HTMLInputElement | null>(null);

    const HISTORY_LIMIT = 200;
    function pushHistory(entry: { cmd: string; output: any; type?: 'text' | 'component' | 'privacy' }) {
        history = [...history, entry].slice(-HISTORY_LIMIT);
    }

    function handleFileSelect(e: Event) {
        const target = e.target as HTMLInputElement;
        if (target.files && target.files.length > 0) {
            processFile(target.files[0]);
        }
        // Reset input so same file can be selected again
        target.value = '';
    }

    function handleMouseDown(e: MouseEvent) {
        if (e.target instanceof Element && (e.target.closest('button') || e.target.closest('input') || e.target.closest('a'))) return; 
        
        isDragging = true;
        dragOffset = {
            x: e.clientX - position.x,
            y: e.clientY - position.y
        };
    }

    function handleMouseMove(e: MouseEvent) {
        if (!isDragging) return;
        position.x = e.clientX - dragOffset.x;
        position.y = e.clientY - dragOffset.y;
    }

    function handleMouseUp(e: MouseEvent) {
        if (active && e.target === terminalContentRef && window.getSelection()?.isCollapsed) inputRef?.focus();
        if (!isDragging) return;
        isDragging = false;
        if (!isMinimized) inputRef?.focus();
    }

    function toggleMinimize() {
        isMinimized = !isMinimized;
    }

    async function handleKeydown(e: KeyboardEvent) {
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (cmdHistory.length > 0) {
                if (historyIndex === -1) {
                    tempInput = commandInput;
                    historyIndex = cmdHistory.length - 1;
                } else if (historyIndex > 0) {
                    historyIndex--;
                }
                commandInput = cmdHistory[historyIndex];
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (historyIndex !== -1) {
                if (historyIndex < cmdHistory.length - 1) {
                    historyIndex++;
                    commandInput = cmdHistory[historyIndex];
                } else {
                    historyIndex = -1;
                    commandInput = tempInput;
                }
            }
        } else if (e.key === 'Enter') {
            // A command may move focus to a button before this keydown bubbles.
            e.preventDefault();
            const cmd = commandInput.trim();
            if (!cmd) {
                pushHistory({ cmd: "", output: "", type: 'text' });
                commandInput = "";
                return;
            }

            // Add to history
            cmdHistory = [...cmdHistory, commandInput];
            historyIndex = -1;
            tempInput = "";

            const args = cmd.split(/\s+/);
            const mainCmd = args[0].toLowerCase();
            
            let output: string | any = "";
            let type: 'text' | 'component' | 'privacy' = 'text';

            const flight = cmd.toLowerCase();
            if (onFlight && ['jump 8472', '8472', 'fluidic space', 'jump fluidic'].includes(flight)) {
                commandInput = '';
                pushHistory({cmd,output:canJump?'Signal 8472 logged.':'Transit requires WebGL. Your shell remains available.'});
                if (canJump) onFlight(5);
                return;
            }
            const reply = onCommand?.(flight);
            if (reply) {
                commandInput = '';
                pushHistory({ cmd, output: reply, type: 'text' });
                await tick();
                if (terminalContentRef) terminalContentRef.scrollTop = terminalContentRef.scrollHeight;
                return;
            }
            if (onFlight && mainCmd === 'open') {
                const deck = ['ya-wamf','optimisarr','hortiplanner'].indexOf(args[1]?.toLowerCase());
                if (deck >= 0) {
                    commandInput = '';
                    onFlight(deck + 1);
                    return;
                }
            }
            switch (mainCmd) {
                case 'open':
                    output = 'Usage: open ya-wamf | optimisarr | hortiplanner';
                    break;
                case 'jump':
                    output = 'Usage: jump <signal>. Type scan to search.';
                    break;
                case 'scan':
                    output = onFlight ? '8472   Wave pressure in vacuum. Try jump 8472.\n----   Something in deck 1 that is not on the feeder list.\n2001   Large, black, silent. Asking HAL to open the pod bay doors may help.' : 'Scanner available aboard Meridian.';
                    break;
                case '42':
                    output = 'The question is still compiling.';
                    break;
                case 'status':
                    output = 'Hull sealed. Three decks online.';
                    break;
                case 'tea':
                case 'tea,':
                    output = 'Replicator offline. Kettle available on deck 3.';
                    break;
                case 'help':
                    output = "Available commands:\n  help     Show this help message\n  clear    Clear terminal history\n  ls       List links/files\n  cat      Read file content (bio.txt, hortiplanner.md, privacy.txt)\n  privacy  Show privacy policy summary and link\n  whoami   Display current user\n  date     Show current system time\n  sudo     Execute a command as another user\n  ./upload-file.sh Upload decryption key (.pem, .key)\n  ./send-message.sh \"Your Message\" Send message to Scott\n  exit     Close the terminal session\n  neofetch System info\n  pownet   Display branding";
                    if (onFlight) output += "\n  scan     Search for signals\n  open     Visit a project by name\n  warp     Travel to the next region\n  events   What can be met outside: comet, convoy, supernova\n  time     Set ship time: time 21, or time live\n  season   Replant deck 3: season summer, or season live\n  credits  Who recorded the birdsong";
                    break;
                case 'clear':
                    history = [];
                    commandInput = "";
                    return;
                case 'whoami':
                    output = "scott (uid=1000)";
                    break;
                case 'ls':
                case 'll':
                    output = data.links;
                    type = 'component';
                    break;
                case 'privacy':
                    output = "No cookies, no analytics, no tracking. Personal homelab utilities (including Drive Rsync) stay private.";
                    type = 'privacy';
                    break;
                case 'cat':
                    if (args[1] === 'bio.txt') {
                        output = data.bio;
                    } else if (args[1] === 'hortiplanner.md') {
                        output = HORTIPLANNER_MD;
                    } else if (args[1] === 'privacy.txt') {
                        output = "No cookies, no analytics, no tracking. Personal homelab utilities (including Drive Rsync) stay private.";
                        type = 'privacy';
                    } else {
                        output = `cat: ${args[1] || ''}: No such file or directory`;
                    }
                    break;
                case './upload-file.sh':
                case '.\\upload-file.sh':
                case 'upload-file.sh':
                    fileInputRef?.click();
                    output = "Opening secure file picker...";
                    break;
                case './send-message.sh':
                case '.\\send-message.sh':
                case 'send-message.sh':
                    if (!sessionKey) {
                        output = "ERROR: Access Denied. No session key found. Please run ./upload-file.sh first.";
                    } else {
                        const message = args.slice(1).join(' ').replace(/^["']|["']$/g, '');
                        if (!message) {
                            output = "Usage: ./send-message.sh \"Your message here\"";
                        } else {
                            try {
                                const ivBytes = hexToBytes(ENC_IV_WEBHOOK);
                                const webhookBytes = hexToBytes(WEBHOOK_ENC);
                                const decrypted = await window.crypto.subtle.decrypt(
                                    { name: "AES-GCM", iv: ivBytes },
                                    sessionKey,
                                    webhookBytes
                                );
                                const webhookUrl = new TextDecoder().decode(decrypted);

                                const res = await fetch(webhookUrl, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({
                                        content: `📩 **New message from pownet.uk terminal:**\n> ${message}`
                                    })
                                });

                                if (res.ok) {
                                    output = "Message sent successfully. Handshake complete.";
                                } else {
                                    output = `Failed to send message: ${res.statusText}`;
                                }
                            } catch (err) {
                                output = "CRITICAL ERROR: Failed to decrypt secure webhook or send message.";
                                console.error(err);
                            }
                        }
                    }
                    break;
                case 'sudo':
                    output = `[sudo] password for scott: \nSorry, user scott is not allowed to execute '${args.slice(1).join(' ') || ''}' as root on pownet.`;
                    break;
                case 'date':
                    output = new Date().toString();
                    break;
                case 'exit':
                    if (onFlight) { commandInput = ''; onFlight(0); return; }
                    isMinimized = true;
                    output = "Session closed.";
                    break;
                case 'pownet':
                    output = `
 ██████╗  ██████╗ ██╗    ██╗███╗   ██╗███████╗████████╗
 ██╔══██╗██╔═══██╗██║    ██║████╗  ██║██╔════╝╚══██╔══╝
 ██████╔╝██║   ██║██║ █╗ ██║██╔██╗ ██║█████╗     ██║   
 ██╔═══╝ ██║   ██║██║███╗██║██║╚██╗██║██╔══╝     ██║   
 ██║     ╚██████╔╝╚███╔███╔╝██║ ╚████║███████╗   ██║   
 ╚═╝      ╚═════╝  ╚══╝╚══╝ ╚═╝  ╚═══╝╚══════╝   ╚═╝   
                                UK INFRASTRUCTURE ENGINE
`;
                    break;
                case 'neofetch':
                    output = `    ;,.;++;+?***+**???**?*??*?****    OS: Pownet OS x86_64
    ;:;;+??+++*???*?**+*??*?%%???*    Kernel: 5.15.0-boids
    +;;:;*?*??*+*??*+++?%%%%%SSSSS    Uptime: Forever
    ;+**+*?*+*++?%%%?++??*?SSSSSS%    Shell: zsh 5.8
    +*%%;;??**+*?????*+*??%SSSSSS%    Theme: Terminal Dark
    ???%;:*%++++*??*+;;**+?%SSSSS?    CPU: Neural Engine
    ??%%+;*?*++****++++*;::;;*SSS?    Memory: 128TB
    ????S%S%SS+*??*????*+++;::*%%;
    ;+*?SSSS#S?*??*??%?++++;:;*?*:
    +?%SSSSS##S%??%SS%+*++*;;*??**
    ?%S#SSSS####S%S##%+++++;;***??
    %%??****?%SS####S#%****?%#@#@@
    %*;:;;;++++;;?SSSSSSS##S%%#@@@
    %*++++++++****###SS%????%%%S@@
    ?%S%?***+++**?#@@#*;,;;:+%S%S@
    ##S#@#%*??SSSSS##?*;:+;:,;S%?#
    #%?S####S@@#####?**++;;:;+S@%S
    **%%S######@##S##S%?*?%%S@@@##
`;
                    break;
                case 'cowsay':
                    const msg = args.slice(1).join(' ') || "Moo";
                    output = `
 ___________________
< ${msg} >
 -------------------
        \   ^__^
         \  (oo)\\_______
            (__)\\       )\/\ 
                ||----w |
                ||     ||
`;
                    break;
                case 'sl':
                    output = "🚂 CHOO CHOO! (ASCII Train would go here)";
                    break;
                default:
                    output = `zsh: command not found: ${mainCmd}`;
            }

            pushHistory({ cmd, output, type });
            commandInput = "";
            
            await tick();
            if (terminalContentRef) terminalContentRef.scrollTop = terminalContentRef.scrollHeight;
        }
    }

    // Focus the prompt once after mount (avoids `autofocus` a11y warning).
    $effect(() => {
        if (active && !isMinimized) void tick().then(() => {
            inputRef?.focus({preventScroll: true});
            if(terminalContentRef) terminalContentRef.scrollTop=terminalContentRef.scrollHeight;
        });
    });
</script>

<svelte:window onmousemove={handleMouseMove} onmouseup={handleMouseUp} />

<div class="flex items-center justify-center min-h-screen p-4 font-mono text-gray-300 overflow-hidden" in:fade={{ duration: 200 }}>
    <div 
        id="boid-target"
        class="relative w-full max-w-4xl bg-black rounded-lg shadow-2xl overflow-hidden border border-white/10 pointer-events-auto flex flex-col"
        style="transform: translate({position.x}px, {position.y}px); transition: transform {isDragging ? '0s' : '0.1s'}, height 0.3s; height: {isMinimized ? 'auto' : '600px'}; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8);"
        ondragover={handleDragOver}
        ondragleave={handleDragLeave}
        ondrop={handleDrop}
        role="region" aria-label="Command console"
        tabindex="-1"
    >
        <!-- Drag & Drop Overlay -->
        {#if isDragOver}
            <div class="absolute inset-0 z-50 bg-black/80 flex flex-col items-center justify-center border-4 border-green-500/50 border-dashed m-2 rounded" transition:fade={{ duration: 100 }}>
                <svg class="w-16 h-16 text-green-500 mb-4 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13l-3 3m0 0l-3-3m3 3V8m0 13a9 9 0 110-18 9 9 0 010 18z" />
                </svg>
                <div class="text-2xl font-bold text-green-500 tracking-widest">DROP ACCESS TOKEN</div>
                <div class="text-green-500/70 mt-2 font-mono text-sm">Initiate Secure Handshake</div>
            </div>
        {/if}

        <!-- Decryption "Fuss" Overlay -->
        {#if decryptionStatus !== 'idle'}
            <div class="absolute inset-0 z-50 bg-black/95 flex flex-col items-center justify-center font-mono p-8" transition:fade={{ duration: 200 }}>
                {#if decryptionStatus === 'success'}
                    <div class="text-center space-y-6">
                        <div class="w-20 h-20 border-4 border-green-500 rounded-full flex items-center justify-center mx-auto animate-pulse">
                            <svg class="w-10 h-10 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h2 class="text-3xl font-bold text-green-500 tracking-widest">ACCESS GRANTED</h2>
                        <div class="p-4 border border-green-500/30 bg-green-500/10 rounded">
                            <p class="text-xs text-green-400 mb-2 uppercase">Secure Payload:</p>
                            <a href={decryptedLink} target="_blank" rel="noopener noreferrer" class="text-xl font-bold text-white underline decoration-green-500 underline-offset-4 hover:text-green-400 transition-colors">
                                View Curriculum Vitae
                            </a>
                        </div>
                        <button onclick={() => decryptionStatus = 'idle'} class="text-xs text-gray-500 hover:text-white underline">Close</button>
                    </div>
                {:else if decryptionStatus === 'fail'}
                    <div class="text-center space-y-4">
                        <div class="text-4xl text-red-500 font-bold mb-4">ACCESS DENIED</div>
                        <div class="text-red-400 font-mono">
                            Error: Invalid Token<br>
                            Incident Reported to Sysadmin
                        </div>
                    </div>
                {:else}
                    <!-- Analyzing / Decrypting -->
                    <div class="w-full max-w-md space-y-4">
                        <div class="text-green-500 font-bold text-lg border-b border-green-500/30 pb-2 mb-4 flex justify-between">
                            <span>SECURE DECRYPTION MODULE</span>
                            <span class="animate-pulse">RUNNING...</span>
                        </div>
                        <div class="h-48 bg-black border border-green-900/50 p-2 overflow-hidden text-xs text-green-400/80 font-mono flex flex-col justify-end">
                            {#each logBuffer as log}
                                <div>> {log}</div>
                            {/each}
                        </div>
                        <div class="w-full bg-green-900/20 h-1 mt-4 rounded-full overflow-hidden">
                            <div class="h-full bg-green-500 animate-[progress_2s_ease-in-out_infinite] w-1/3"></div>
                        </div>
                    </div>
                {/if}
            </div>
        {/if}

        {#if !onFlight}
        <!-- Title Bar -->
        <div 
            class="bg-[#222] px-4 py-2 flex justify-between items-center cursor-grab active:cursor-grabbing select-none border-b border-white/5 h-10"
            onmousedown={handleMouseDown}
            role="button"
            tabindex="0"
        >
            <div class="w-16"></div>
            <div class="text-sm text-gray-500 font-bold tracking-wide uppercase opacity-80">Terminal</div>
            <div class="flex gap-3 w-16 justify-end">
                <button 
                    onclick={toggleMinimize}
                    class="w-6 h-6 flex items-center justify-center text-gray-500 hover:text-white hover:bg-white/10 rounded-full transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-white/60"
                    title={isMinimized ? "Restore" : "Minimise"}
                    aria-label={isMinimized ? "Restore terminal" : "Minimise terminal"}
                    aria-expanded={!isMinimized}
                >
                    <div class="w-2.5 h-0.5 bg-current rounded-full"></div>
                </button>
            </div>
        </div>

        {/if}
        {#if !isMinimized}
        <div 
            bind:this={terminalContentRef}
            class="flex-1 p-6 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent" 
            transition:slide={{ duration: 200 }}
            role="region"
            aria-label="Terminal output and prompt"

        >
            {#if onFlight && history.length === 1 && !history[0].cmd}
                <p class="text-amber-200">One signal awaits review. Try scan.</p>
            {/if}
            {#each history as item}
                <div class="mb-2">
                    {#if item.cmd !== null && item.cmd !== undefined && (item.cmd !== '' || item.output === '')}
                    <div class="flex gap-2">
                        <span class="text-[#8ae234] font-bold">{onFlight ? "ship" : "scott@pownet"}</span><span class="text-white">:</span><span class="text-[#729fcf] font-bold">~</span><span class="text-white">$</span>
                        <span>{item.cmd}</span>
                    </div>
                    {/if}
                    {#if item.output}
                        <div class:ascii={["neofetch","pownet","cowsay"].includes((item.cmd || "").split(" ")[0])} class="pl-0 mt-1 text-gray-300 whitespace-pre-wrap leading-relaxed">
                            {#if item.type === 'component'}
                                <div class="flex flex-col gap-1">
                                    {#each item.output as link}
                                        <div class="flex flex-col">
                                            <!-- A link with a status has no destination yet, so it
                                                 lists as text. An anchor with an empty href reloads
                                                 the page, which is a worse answer than none. -->
                                            {#if link.status}
                                                <span class="text-gray-400 w-fit flex items-center gap-2">
                                                    {link.label} <span class="text-gray-500 text-xs">-> {link.statusNote ?? 'not released'}</span>
                                                </span>
                                            {:else}
                                            <a href={link.url} target="_blank" rel="noopener noreferrer" class="text-[#729fcf] hover:underline w-fit flex items-center gap-2">
                                                {link.label} <span class="text-gray-500 text-xs">-> {link.url}</span>
                                            </a>
                                            {/if}
                                            {#if link.demoUrl}
                                                <a href={link.demoUrl} target="_blank" rel="noopener noreferrer" class="text-[#8ae234] hover:underline w-fit flex items-center gap-2 ml-4">
                                                    ↳ {link.label}_Demo <span class="text-gray-500 text-xs">-> {link.demoUrl}</span>
                                                </a>
                                            {/if}
                                        </div>
                                    {/each}
                                </div>
                            {:else if item.type === 'privacy'}
                                <div class="flex flex-col gap-1">
                                    <span>{item.output}</span>
                                    <a href="{base}/privacy" class="text-[#729fcf] hover:underline w-fit">
                                        Read full policy -> /privacy
                                    </a>
                                </div>
                            {:else}
                                {item.output}
                            {/if}
                        </div>
                    {/if}
                </div>
            {/each}

            <!-- Input Line -->
            <div class="flex gap-2 items-center">
                <span class="text-[#8ae234] font-bold">{onFlight ? "ship" : "scott@pownet"}</span><span class="text-white">:</span><span class="text-[#729fcf] font-bold">~</span><span class="text-white">$</span>
                <div class="relative flex-1">
                    <input 
                        aria-label="Terminal command"
                        bind:this={inputRef}
                        bind:value={commandInput}
                        onkeydown={handleKeydown}
                        type="text" 
                        class="w-full bg-transparent border-none outline-none text-white font-mono p-0 m-0 cursor-text"
                        autocomplete="off" 
                        spellcheck="false"
                    />
                    <!-- Hidden File Input for ./upload-file.sh -->
                    <input 
                        bind:this={fileInputRef}
                        type="file" 
                        class="hidden" 
                        onchange={handleFileSelect}
                        accept=".pem,.txt,.key"
                    />
                </div>
            </div>
        </div>
        {/if}
    </div>
</div>

<style>
    .ascii {white-space:pre; overflow:auto;}
    .scrollbar-thin::-webkit-scrollbar { width: 8px; }
    .scrollbar-thin::-webkit-scrollbar-track { background: transparent; }
    .scrollbar-thin::-webkit-scrollbar-thumb { background-color: #444; border-radius: 4px; border: 2px solid #000; }
	    @keyframes progress {
	        0% { transform: translateX(-100%); }
	        100% { transform: translateX(400%); }
	    }
	</style>
