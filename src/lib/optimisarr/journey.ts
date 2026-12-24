/** Where one film and its smaller copy are at each step. */
export type Place = 'library' | 'work' | 'quarantine';
export type FileAt = { id: 'original' | 'copy'; in: Place; note: string; busy?: boolean; bad?: boolean };
export type Step = { name: string; title: string; text: string; files: FileAt[] };

const original = (place: Place): FileAt => ({ id: 'original', in: place, note: '19 GB, original' });
const copy = (place: Place, note = '7.3 GB, smaller copy'): FileAt => ({ id: 'copy', in: place, note });

const start: Step[] = [
	{
		name: 'Found',
		title: 'Optimisarr finds a big file.',
		text: 'It fits the rules you set for this library, so it joins the queue. Nothing has been touched.',
		files: [original('library')]
	},
	{
		name: 'Encode',
		title: 'It makes a smaller copy.',
		text: 'The copy is written to the work folder. Your original stays where it is, and still plays.',
		files: [original('library'), { ...copy('work', 'Encoding, 68%'), busy: true }]
	}
];

export const journeys = {
	passes: [
		...start,
		{
			name: 'Check',
			title: 'The copy has to earn its place.',
			text: 'Does it play cleanly? Is it the right length, with the tracks you asked for? Does it save enough? You can add a picture quality check too.',
			files: [original('library'), copy('work', '7.3 GB, passed every check')]
		},
		{
			name: 'Set aside',
			title: 'The original moves to quarantine.',
			text: 'By default this waits until you press Replace. Both files are checked once more before anything moves.',
			files: [copy('work'), original('quarantine')]
		},
		{
			name: 'Replace',
			title: 'The smaller copy takes its place.',
			text: 'That’s 11.7 GB back. The original sits in quarantine until you approve the swap or your chosen time runs out.',
			files: [copy('library'), original('quarantine')]
		},
		{
			name: 'Undo',
			title: 'Changed your mind? Roll it back.',
			text: 'The original returns to your library. You can do this for as long as it’s in quarantine. Approving the swap deletes it for good.',
			files: [original('library')]
		}
	],
	fails: [
		...start,
		{
			name: 'Check',
			title: 'This copy fails a check.',
			text: 'Say the sound stops early, or the file ended up bigger. A clean finish from the encoder isn’t enough.',
			files: [original('library'), { ...copy('work', 'Failed: too short'), bad: true }]
		},
		{
			name: 'Stop',
			title: 'Your original never moved.',
			text: 'The job is marked as failed with the reason, so you can change a setting and retry or leave the file out.',
			files: [original('library')]
		}
	]
} satisfies Record<string, Step[]>;

export type Path = keyof typeof journeys;
