export type Release = { version: string; published: string };
const recent = 30 * 864e5;

export function parseRelease(raw: unknown): Release | null {
  if (!raw || typeof raw !== "object") return null;
  const { tag_name, published_at } = raw as Record<string, unknown>;
  if (typeof tag_name !== "string" || typeof published_at !== "string")
    return null;
  if (Number.isNaN(Date.parse(published_at))) return null;
  return { version: tag_name.slice(0, 24), published: published_at };
}

export function isFresh(release: Release, now: number): boolean {
  return now - Date.parse(release.published) < recent;
}

export async function loadRelease(
  repository: string,
  signal: AbortSignal,
): Promise<Release | null> {
  const path = new URL(repository).pathname;
  const response = await fetch(
    "https://api.github.com/repos" + path + "/releases/latest",
    { signal, referrerPolicy: "no-referrer" },
  );
  return response.ok ? parseRelease(await response.json()) : null;
}

/** "v1.2.3" to "1.2.3". Anything else is refused, as this ends up in commands. */
export function plainVersion(tag: string): string | null {
	return /^v?(\d{1,4}\.\d{1,4}\.\d{1,4})$/.exec(tag)?.[1] ?? null;
}
