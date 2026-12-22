// What can happen outside, how often, and where. No rendering, so it can be tested.
export const kinds = [
  "rocks", "comet", "convoy", "arrival", "probe", "derelict", "supernova", "nebula", "flare", "improbable",
] as const;
export type Kind = (typeof kinds)[number];
type Entry = {
  /** Shown beside the region while it lasts. */
  label: string;
  seconds: number;
  /** Relative chance in Sol, Escarpment, Umbra, Veil and Drift. */
  regions: [number, number, number, number, number];
  /** What the ship says when it is selected. */
  notes: string[];
  /** Other words the terminal accepts. */
  also: string[];
};
export const catalogue: Record<Kind, Entry> = {
  rocks: { label: "Debris field", seconds: 52, regions: [6, 8, 4, 5, 10], also: ["asteroid", "asteroids", "debris"],
    notes: ["Nickel and iron, mostly. Four billion years without an owner."] },
  comet: { label: "Comet", seconds: 44, regions: [9, 3, 2, 3, 9], also: [],
    notes: ["Two tails: the blue one is gas, the pale one is dust. Both point away from the star."] },
  convoy: { label: "Passing convoy", seconds: 46, regions: [8, 6, 5, 4, 5], also: ["haulers", "ships"],
    notes: ["Three haulers, outbound. They flashed their running lights.", "Hauler Two reports a rattle. Hauler Two always reports a rattle."] },
  arrival: { label: "New contact", seconds: 34, regions: [6, 7, 6, 5, 5], also: ["contact", "hauler"],
    notes: ["They only stopped to check the map."] },
  probe: { label: "Old probe", seconds: 48, regions: [5, 1, 1, 2, 7], also: ["voyager"],
    notes: ["Voyager 1. Left home in 1977 and never once asked for directions.", "The golden record is still on board, in case anyone out here has a turntable."] },
  derelict: { label: "Derelict", seconds: 54, regions: [2, 6, 6, 4, 7], also: ["wreck"],
    notes: ["No answer on any channel. The beacon is on its last battery.", "Registry lists it as delayed."] },
  supernova: { label: "Supernova", seconds: 30, regions: [2, 5, 4, 7, 5], also: ["nova"],
    notes: ["That happened thousands of years ago. The light has only just arrived."] },
  nebula: { label: "Nebula", seconds: 58, regions: [4, 0, 0, 0, 5], also: ["cloud", "ion"], notes: [] },
  flare: { label: "Solar flare", seconds: 26, regions: [6, 0, 0, 0, 0], also: ["sun", "aurora"], notes: [] },
  improbable: { label: "Improbability rising", seconds: 26, regions: [0.7, 0.7, 0.7, 0.7, 0.7], also: ["improbability", "whale", "petunias"],
    notes: ["Oh no, not again.", "It seems happy. Best not to mention the ground."] },
};
const remembered = 3;
export function chooseEvent(region: number, recent: Kind[], random: () => number): Kind {
  const fresh = kinds.filter((k) => catalogue[k].regions[region] > 0 && !recent.slice(-remembered).includes(k));
  let left = random() * fresh.reduce((sum, k) => sum + catalogue[k].regions[region], 0);
  return fresh.find((k) => (left -= catalogue[k].regions[region]) <= 0) ?? fresh[fresh.length - 1];
}
export const firstGap = (random: () => number) => 9 + random() * 9;
export const nextGap = (random: () => number) => 22 + random() * 34;
export function findEvent(text: string): Kind | null {
  const word = text.trim().toLowerCase();
  return kinds.find((k) => k === word || catalogue[k].also.includes(word)) ?? null;
}
/** The order the button outside works through, with its wording. The unlikely is left to chance. */
export const showing: { kind: Kind; name: string }[] = [
  { kind: "nebula", name: "Nebula" },
  { kind: "comet", name: "Comet" },
  { kind: "convoy", name: "Convoy" },
  { kind: "rocks", name: "Asteroids" },
  { kind: "supernova", name: "Supernova" },
  { kind: "probe", name: "Probe" },
  { kind: "derelict", name: "Wreck" },
  { kind: "arrival", name: "Contact" },
];
