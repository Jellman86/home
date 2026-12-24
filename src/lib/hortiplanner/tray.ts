/** One 40-cell tray, from seed to sale. Every press adds an entry; undo removes it. */
export type Entry = { stage: number; alive: number; lost?: number };
export type Line = { when: string; what: string; count: string };

export const cells = 40;
export const stages = [
	{ name: 'Sown', next: 'Germinated', growth: 0, date: '8 Mar' },
	{ name: 'Germinated', next: 'Pricked out', growth: 1, date: '24 Mar' },
	{ name: 'Pricked out', next: 'Potted on', growth: 2, date: '14 Apr' },
	{ name: 'Potted on', next: 'Ready for sale', growth: 3, date: '12 May' },
	{ name: 'Ready for sale', next: 'Sold the tray', growth: 4, date: '30 Jun' },
	{ name: 'Sold', next: 'Start another tray', growth: 4, date: '4 Jul' }
] as const;
const sold = stages.length - 1;
const germinated = 37;

export const opening: Entry[] = [
	{ stage: 0, alive: cells },
	{ stage: 1, alive: germinated }
];

const now = (history: Entry[]) => history[history.length - 1];
export const isSold = (history: Entry[]) => now(history).stage === sold;
export const canLose = (history: Entry[]) =>
	!isSold(history) && now(history).stage > 0 && now(history).alive >= 10;

export function advance(history: Entry[]): Entry[] {
	const { stage, alive } = now(history);
	if (stage === sold) return [opening[0]];
	return [...history, { stage: stage + 1, alive: stage === 0 ? germinated : alive }];
}

export function loseSome(history: Entry[]): Entry[] {
	if (!canLose(history)) return history;
	const { stage, alive } = now(history);
	return [...history, { stage, alive: alive - 2, lost: 2 }];
}

export const undo = (history: Entry[]): Entry[] => (history.length > 1 ? history.slice(0, -1) : history);

const firstToGo = [17, 4, 32, 26, 9, 38, 12, 21, 0, 35, 29, 14];
/** Which cells still hold a plant. The same ones always go first. */
export function planted(history: Entry[]): boolean[] {
	const gone = new Set<number>();
	const missing = isSold(history) ? cells : cells - now(history).alive;
	for (let i = 0; gone.size < missing; i++)
		gone.add(i < firstToGo.length ? firstToGo[i] : (i * 7 + 3) % cells);
	return Array.from({ length: cells }, (_, cell) => !gone.has(cell));
}

/** What the book says, one line per press. */
export const ledger = (history: Entry[]): Line[] =>
	history.map(({ stage, alive, lost }) => {
		const { name, date } = stages[stage];
		if (lost) return { when: 'Same day', what: 'Lost', count: `−${lost}` };
		if (stage === sold) return { when: date, what: 'Sold the tray', count: `−${alive}` };
		return { when: date, what: name, count: stage === 0 ? `${cells} seeds` : `${alive} plants` };
	});
