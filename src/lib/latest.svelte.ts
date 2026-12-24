import { repositories, savedVersions, type Project } from './site';
import { loadRelease, plainVersion } from './releases';

const found = $state<Partial<Record<Project, string>>>({});
const asked = new Set<Project>();

/** The newest release of a project, starting from the version saved at build. */
export function latestVersion(project: Project): { readonly current: string } {
	$effect(() => {
		if (asked.has(project)) return;
		asked.add(project);
		loadRelease(repositories[project], AbortSignal.timeout(8000))
			.then((release) => {
				const version = release && plainVersion(release.version);
				if (version) found[project] = version;
			})
			.catch(() => {}); // The saved version is still a real release.
	});
	return {
		get current() {
			return found[project] ?? savedVersions[project];
		}
	};
}
