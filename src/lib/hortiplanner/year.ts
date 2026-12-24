export const months = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December'
];

export type Phase = 'sow' | 'grow' | 'sell' | 'rest';
const phases: Record<string, Phase> = { s: 'sow', w: 'grow', f: 'sell', '.': 'rest' };
export const phaseNames: Record<Phase, string> = {
	sow: 'Sowing or cuttings',
	grow: 'Growing on',
	sell: 'Selling',
	rest: 'Resting'
};

/** Typical timings for a small UK nursery, one letter a month from January. */
export const crops = [
	{ name: 'Sweet pea', year: 'sswfff...ssw' },
	{ name: 'Tomato', year: '.sswf.......' },
	{ name: 'Coneflower', year: '.sswwwfff...' },
	{ name: 'Lavender', year: 'wwwffffsswww' },
	{ name: 'Pelargonium', year: 'swwwfff.swww' },
	{ name: 'Hellebore', year: 'fffwwwwwsswf' }
].map((crop) => ({ name: crop.name, year: [...crop.year].map((letter) => phases[letter]) }));

type Job = { title: string; text: string };
export const jobs: [Job, Job][] = [
	[
		{
			title: 'Sow sweet peas',
			text: 'Open the seed packet from Seed store and it takes the seed off your stock.'
		},
		{ title: 'Order what’s missing', text: 'Seed store shows what you’ve got left before you buy more.' }
	],
	[
		{
			title: 'Start tomatoes in the warm',
			text: 'Tomato seed is regulated, so it asks for the passport that came with it.'
		},
		{ title: 'Count what overwintered', text: 'A quick count puts the numbers right.' }
	],
	[
		{ title: 'Prick out the early trays', text: 'Press it once per tray. Do it again repeats the last job.' },
		{ title: 'Sow coneflowers', text: 'Print the tray label as you go.' }
	],
	[
		{ title: 'Pot on, and pot on again', text: 'Pot sizes carry a cost, so each plant’s cost keeps up.' },
		{ title: 'Watch for late frost', text: 'Frost warnings appear above routine jobs.' }
	],
	[
		{ title: 'Sales start properly', text: 'Enter the day’s till total, or sell from the tray.' },
		{ title: 'Check for pests before trade orders', text: 'Work through a greenhouse in one go.' }
	],
	[
		{ title: 'Keep the benches full', text: 'Ready trays are listed by place, so gaps are easy to fill.' },
		{ title: 'Take a clean stock count', text: 'It’s simpler before the July rush.' }
	],
	[
		{
			title: 'Sell summer flower',
			text: 'Coneflowers and pelargoniums are ready. Bench cards print from the plant’s own page.'
		},
		{ title: 'Save seed', text: 'Mark it as your own and link it to the parent batch.' }
	],
	[
		{ title: 'Take lavender cuttings', text: 'Record which numbered mother plant they came from.' },
		{
			title: 'Check the hot polytunnel',
			text: 'If the signal drops, the phone holds your work and sends it later.'
		}
	],
	[
		{ title: 'Divide and pot hellebores', text: 'Start one batch and note the parent plants.' },
		{ title: 'Pelargonium cuttings', text: 'A few trays now save buying in plugs.' }
	],
	[
		{
			title: 'Clear out summer trays',
			text: 'Record the losses honestly. Next year’s sowing will be better for it.'
		},
		{ title: 'Move tender plants under cover', text: 'Move several trays together.' }
	],
	[
		{ title: 'Sow hardy sweet peas', text: 'They’ll sit happily in a cold frame.' },
		{ title: 'Compare the year’s takings', text: 'See which plants paid for their bench space.' }
	],
	[
		{ title: 'Sell hellebores for Christmas', text: 'They’re the colour on the bench now.' },
		{ title: 'Plan next year from this one', text: 'Survival figures show what to sow more of.' }
	]
];
