import type { Species } from '../feeder';

export type Visitor = {
	scientific: string;
	name: string;
	/** File in static/media/yawamf/birds, when there is a good close-up. */
	photo?: string;
	note?: string;
	month: number;
	lastSeen: string;
};

/** What we know about the regulars. Everything else shows its name and count. */
const known: Record<string, { name: string; photo: string; note: string }> = {
	'Columba palumbus': {
		name: 'Wood pigeon',
		photo: 'pigeon',
		note: 'Heavy, unhurried and usually first to the bird bath.'
	},
	'Pica pica': { name: 'Magpie', photo: 'v-magpie', note: 'Works the lawn rather than the feeder.' },
	'Coloeus monedula': { name: 'Jackdaw', photo: 'jackdaw', note: 'Look for the grey nape and pale eye.' },
	'Prunella modularis': {
		name: 'Dunnock',
		photo: 'v-dunnock',
		note: 'Easy to take for a sparrow until you see the thin bill.'
	},
	'Erithacus rubecula': { name: 'Robin', photo: 'robin', note: 'Small, bold and fond of the hanging tray.' },
	'Turdus merula': { name: 'Blackbird', photo: 'blackbird', note: 'Comes for a drink and a bath.' },
	'Corvus corone': { name: 'Carrion crow', photo: 'v-crow', note: 'Black all over, with a heavy bill.' },
	'Cyanistes caeruleus': {
		name: 'Blue tit',
		photo: 'bluetit',
		note: 'Hangs off the mesh feeder at any angle.'
	},
	'Phasianus colchicus': { name: 'Pheasant', photo: 'pheasant', note: 'Hard to miss.' },
	'Columba oenas': {
		name: 'Stock dove',
		photo: 'stockdove',
		note: 'Like a wood pigeon without the white neck patch.'
	}
};

const birdsOnly = (species: Species) =>
	!/unknown|squirrel/i.test(species.name) && /^[A-Z][a-z]+ [a-z]/.test(species.scientific);

/** This month's birds, most seen first. */
export function regulars(species: Species[]): Visitor[] {
	return species
		.filter((s) => s.month > 0 && birdsOnly(s))
		.sort((a, b) => b.month - a.month || a.name.localeCompare(b.name))
		.map((s) => ({
			scientific: s.scientific,
			month: s.month,
			lastSeen: s.lastSeen,
			...(known[s.scientific] ?? { name: s.name })
		}));
}

export const totalSightings = (visitors: Visitor[]): number =>
	visitors.reduce((sum, visitor) => sum + visitor.month, 0);

const words = [
	'No',
	'One',
	'Two',
	'Three',
	'Four',
	'Five',
	'Six',
	'Seven',
	'Eight',
	'Nine',
	'Ten',
	'Eleven',
	'Twelve'
];
const times = (count: number) => (count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`);

/** One sentence about who came, true for whatever the feeder reports. */
export function summary(visitors: Visitor[]): string {
	const first = visitors[0];
	const last = visitors[visitors.length - 1];
	if (!first) return 'A quiet month.';
	if (visitors.length === 1) return `All of them the same species: ${first.name.toLowerCase()}.`;
	const count = words[visitors.length] ?? String(visitors.length);
	return `${count} species, from the ${first.name.toLowerCase()} that never leaves to a ${last.name.toLowerCase()} seen ${times(last.month)}.`;
}

export const day = (iso: string): string =>
	new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'Europe/London' }).format(
		new Date(iso)
	);
