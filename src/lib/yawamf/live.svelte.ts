import { loadSpecies, savedOn, savedSpecies } from '../feeder';
import { regulars, type Visitor } from './birds';

let visitors = $state.raw<Visitor[]>(regulars(savedSpecies));
let live = $state(false);
let asked = false;

/** Starts from the saved list, then swaps in the feeder's own numbers. */
export function feederNow() {
	$effect(() => {
		if (asked) return;
		asked = true;
		loadSpecies(AbortSignal.timeout(8000))
			.then((species) => {
				const fresh = regulars(species);
				if (!fresh.length) return;
				visitors = fresh;
				live = true;
			})
			.catch(() => {}); // The page already says how old the saved list is.
	});
	return {
		get visitors() {
			return visitors;
		},
		get period() {
			return live ? 'the last 30 days, straight from the feeder' : `the 30 days to ${savedOn}`;
		}
	};
}
