// Off until asked for. A synthesised drive hum, plus recorded song in the aviary.
export type Sound = ReturnType<typeof createSound>;
export function createSound(base: string) {
  let context: AudioContext | undefined,
    master: GainNode,
    hum: GainNode,
    air: BiquadFilterNode;
  let on = false,
    songs: HTMLAudioElement[] = [],
    aviary = false,
    night = false;

  function start() {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0;
    master.connect(context.destination);
    hum = context.createGain();
    hum.gain.value = 0.5;
    hum.connect(master);
    // Two slightly detuned pairs beat slowly, like large machinery.
    for (const [frequency, level] of [[41, 0.34], [41.35, 0.3], [82.4, 0.09], [123.1, 0.035]]) {
      const oscillator = context.createOscillator(),
        gain = context.createGain();
      oscillator.frequency.value = frequency;
      gain.gain.value = level;
      oscillator.connect(gain).connect(hum);
      oscillator.start();
    }
    const length = context.sampleRate * 4,
      buffer = context.createBuffer(1, length, context.sampleRate),
      data = buffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < length; i++) {
      brown = (brown + (Math.random() * 2 - 1) * 0.02) / 1.02;
      // Fade the ends together so the loop has no click.
      data[i] = brown * 3 * Math.min(1, i / 4000, (length - i) / 4000);
    }
    const wind = context.createBufferSource();
    wind.buffer = buffer;
    wind.loop = true;
    air = context.createBiquadFilter();
    air.type = "lowpass";
    air.frequency.value = 190;
    wind.connect(air).connect(hum);
    wind.start();
  }
  function settle() {
    if (!context) return;
    const now = context.currentTime;
    master.gain.setTargetAtTime(on ? 0.3 : 0, now, 0.4);
    hum.gain.setTargetAtTime(aviary ? 0.16 : 0.5, now, 0.8);
    const sing = on && aviary && !night;
    if (sing && !songs.length)
      songs = ["robin", "blackbird"].map((name, i) => {
        const audio = new Audio(base + "/audio/" + name + ".mp3");
        audio.volume = 0.42 - i * 0.14;
        let timer = 0;
        audio.onended = () => {
          clearTimeout(timer);
          timer = window.setTimeout(() => {
            if (on && aviary && !night) void audio.play().catch(() => {});
          }, 3000 + Math.random() * 9000);
        };
        return audio;
      });
    songs.forEach((song) => (sing ? void song.play().catch(() => {}) : song.pause()));
  }
  return {
    set(next: { on: boolean; aviary: boolean; night: boolean }) {
      ({ on, aviary, night } = next);
      if (on && !context) start();
      if (on) void context?.resume();
      settle();
    },
    warp() {
      if (!context || !on) return;
      const now = context.currentTime;
      air.frequency.cancelScheduledValues(now);
      air.frequency.setValueAtTime(190, now);
      air.frequency.exponentialRampToValueAtTime(1500, now + 2.7);
      air.frequency.exponentialRampToValueAtTime(190, now + 5.4);
    },
    destroy() {
      on = false;
      songs.forEach((song) => {
        song.onended = null;
        song.pause();
      });
      void context?.close();
    },
  };
}
