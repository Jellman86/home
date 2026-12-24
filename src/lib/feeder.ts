// Recent visitors to the real bird feeder, from the public YA-WAMF demo.
export type Species = {
  name: string;
  scientific: string;
  day: number;
  week: number;
  month: number;
  lastSeen: string;
};
export type Visit = { photo: string; time: string };
const feeder = "https://yetanotherwhosatmyfeeder.pownet.uk";
export const savedOn = "24 December 2026";

/** What the feeder had seen on `savedOn`, shown when it cannot be reached. */
export const savedSpecies: Species[] = [
  {"name": "Eurasian Magpie", "scientific": "Pica pica", "day": 8, "week": 134, "month": 436, "lastSeen": "2026-12-23T15:46:08Z"},
  {"name": "Common Wood Pigeon", "scientific": "Columba palumbus", "day": 3, "week": 118, "month": 676, "lastSeen": "2026-12-23T14:35:23Z"},
  {"name": "Dunnock", "scientific": "Prunella modularis", "day": 6, "week": 31, "month": 46, "lastSeen": "2026-12-23T10:13:42Z"},
  {"name": "European Robin", "scientific": "Erithacus rubecula", "day": 4, "week": 23, "month": 35, "lastSeen": "2026-12-23T09:11:35Z"},
  {"name": "Western Jackdaw", "scientific": "Coloeus monedula", "day": 0, "week": 9, "month": 106, "lastSeen": "2026-12-22T08:29:06Z"},
  {"name": "Common Blackbird", "scientific": "Turdus merula", "day": 0, "week": 3, "month": 35, "lastSeen": "2026-12-22T16:03:13Z"},
  {"name": "Eurasian Blue Tit", "scientific": "Cyanistes caeruleus", "day": 0, "week": 1, "month": 11, "lastSeen": "2026-12-20T08:46:36Z"},
  {"name": "Carrion Crow", "scientific": "Corvus corone", "day": 0, "week": 1, "month": 15, "lastSeen": "2026-12-22T14:12:40Z"},
  {"name": "Common Pheasant", "scientific": "Phasianus colchicus", "day": 0, "week": 0, "month": 3, "lastSeen": "2026-11-26T15:09:05Z"},
  {"name": "Stock Dove", "scientific": "Columba oenas", "day": 0, "week": 0, "month": 3, "lastSeen": "2026-12-13T09:20:46Z"},
];

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

export function parseSpecies(raw: unknown): Species[] {
  if (!Array.isArray(raw)) throw new Error("Unexpected feeder response");
  return raw.flatMap((row): Species[] => {
    if (!row || typeof row !== "object") return [];
    const r = row as Record<string, unknown>;
    const name = r.common_name ?? r.species;
    if (
      typeof name !== "string" ||
      typeof r.scientific_name !== "string" ||
      typeof r.last_seen !== "string" ||
      Number.isNaN(Date.parse(r.last_seen)) ||
      !isCount(r.count_1d) ||
      !isCount(r.count_7d) ||
      !isCount(r.count_30d)
    )
      return [];
    return [
      {
        name,
        scientific: r.scientific_name,
        day: r.count_1d,
        week: r.count_7d,
        month: r.count_30d,
        lastSeen: r.last_seen,
      },
    ];
  });
}

/** Share out perches by visits, giving every species at least one. */
export function chooseFlock(
  species: Species[],
  perches: number,
  modelled: ReadonlySet<string>,
): string[] {
  const birds = species.filter((s) => modelled.has(s.scientific));
  const quiet = !birds.some((s) => s.week);
  const visits = (s: Species) => (quiet ? s.month : s.week);
  const seen = birds
    .filter((s) => visits(s) > 0)
    .sort((a, b) => visits(b) - visits(a))
    .slice(0, perches);
  const flock = seen.map((s) => s.scientific);
  const given = seen.map(() => 1);
  while (seen.length && flock.length < perches) {
    // Highest visits per perch already given takes the next one.
    let next = -1;
    seen.forEach((s, i) => {
      if (
        given[i] < visits(s) &&
        (next < 0 || visits(s) / given[i] > visits(seen[next]) / given[next])
      )
        next = i;
    });
    if (next < 0) break;
    given[next]++;
    flock.push(seen[next].scientific);
  }
  return flock;
}

export function ago(iso: string, now: number): string {
  const minutes = Math.floor((now - Date.parse(iso)) / 6e4);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + " min ago";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + (hours === 1 ? " hour ago" : " hours ago");
  const days = Math.floor(hours / 24);
  return days === 1 ? "yesterday" : days + " days ago";
}

export function photoUrl(event: string): string {
  return feeder + "/api/frigate/" + encodeURIComponent(event) + "/snapshot.jpg";
}

async function read(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(feeder + path, {
    signal,
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new Error("Feeder returned " + response.status);
  return response.json();
}

export async function loadSpecies(signal: AbortSignal): Promise<Species[]> {
  const species = parseSpecies(await read("/api/species", signal));
  if (!species.length) throw new Error("Feeder returned no species");
  return species;
}

export async function loadVisit(
  species: Species,
  signal: AbortSignal,
): Promise<Visit | null> {
  const rows = await read(
    "/api/events?limit=1&species=" + encodeURIComponent(species.scientific),
    signal,
  );
  const latest = Array.isArray(rows) ? rows[0] : null;
  return latest?.has_snapshot && typeof latest.frigate_event === "string"
    ? { photo: photoUrl(latest.frigate_event), time: latest.detection_time }
    : null;
}
