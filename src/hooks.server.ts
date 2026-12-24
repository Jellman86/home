import type { Handle } from '@sveltejs/kit';

// Preload only the Latin file of each variable font. The browser would otherwise
// find it after the stylesheet, and the first paint would swap typefaces.
export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		preload: ({ type, path }) =>
			type === 'js' || type === 'css' || (type === 'font' && /-latin-(wght|opsz)-normal\./.test(path))
	});
