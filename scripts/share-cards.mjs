// Retakes the pictures shown when a page is shared, from the built site itself.
// Run after a build: node scripts/share-cards.mjs, then build again.
import { chromium } from 'playwright';
import { serve } from '../tests/serve.mjs';

const site = await serve();
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const cards = [
	{ name: 'home', path: '' },
	{ name: 'yawamf', path: 'yawamf/', css: '.scene { position: fixed; inset: 0; z-index: 9 } .frame { height: 100% } .pause { display: none } .sign { position: fixed !important; right: 0; bottom: 0; width: 520px; padding: 32px 40px !important } .sign .row { display: none }' },
	{ name: 'yawamf-guess', path: 'yawamf/guess/', css: '.wrap.game { padding-block: 24px }' },
	{ name: 'optimisarr', path: 'optimisarr/', css: '.lead, .own { display: none } main { padding-block: 32px !important }' },
	{ name: 'hortiplanner', path: 'hortiplanner/' }
];
await Promise.all(
	cards.map(async ({ name, path, css }) => {
		const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
		await page.goto(site.url + path, { waitUntil: 'networkidle' });
		if (css) await page.addStyleTag({ content: css });
		await page.waitForTimeout(600);
		await page.screenshot({ path: `static/media/share/${name}.jpg`, type: 'jpeg', quality: 84 });
		await page.close();
	})
);
await browser.close();
site.close();
