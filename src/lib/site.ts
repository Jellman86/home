/** Where the site lives, and every page a search engine should know about. */
export const origin = 'https://pownet.uk';
export const github = 'https://github.com/Jellman86';
export const linkedin = 'https://www.linkedin.com/in/scott-powdrill-3b727b10b/';

export const repositories = {
	yawamf: `${github}/YetAnother-WhosAtMyFeeder`,
	optimisarr: `${github}/optimisarr`,
	hortiplanner: `${github}/hortiplanner`
} as const;

/** Released versions when this was last built, shown until GitHub answers. */
export const savedVersions = {
	yawamf: '2.26.5',
	optimisarr: '0.2.31',
	hortiplanner: '0.2.0'
} as const;

export type Project = keyof typeof repositories;
export type NavItem = { path: string; label: string };

export const navigation: Record<Project, NavItem[]> = {
	yawamf: [
		{ path: '/yawamf/', label: 'The feeder' },
		{ path: '/yawamf/visitors/', label: 'Visitors' },
		{ path: '/yawamf/guess/', label: 'Guess the bird' },
		{ path: '/yawamf/unsure/', label: 'When it isn’t sure' },
		{ path: '/yawamf/setup/', label: 'Set it up' }
	],
	optimisarr: [
		{ path: '/optimisarr/', label: 'Try it' },
		{ path: '/optimisarr/journey/', label: 'Follow a file' },
		{ path: '/optimisarr/hardware/', label: 'Hardware' },
		{ path: '/optimisarr/setup/', label: 'Set it up' }
	],
	hortiplanner: [
		{ path: '/hortiplanner/', label: 'The bench' },
		{ path: '/hortiplanner/year/', label: 'The year' },
		{ path: '/hortiplanner/passports/', label: 'Plant passports' },
		{ path: '/hortiplanner/setup/', label: 'Set it up' }
	]
};

export const indexedPaths = [
	'/',
	...Object.values(navigation).flatMap((items) => items.map((item) => item.path)),
	'/privacy'
];
