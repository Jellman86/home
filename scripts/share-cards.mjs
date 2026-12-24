// Retakes the pictures shown when a page is shared, from the built site itself.
// Run after a build: node scripts/share-cards.mjs, then build again.
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { serve } from '../tests/serve.mjs';

const site = await serve();
const out = process.env.SHARE_OUT || 'static/media/share';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
const cards = [
	{ name: 'home', path: '' },
	{ name: 'yawamf', path: 'yawamf/', css: '.scene { position: fixed; inset: 0; z-index: 9 } .frame { height: 100% } .pause { display: none } .sign { position: fixed !important; right: 0; bottom: 0; width: 520px; padding: 32px 40px !important } .sign .row { display: none }' },
	{
		name: 'yawamf-guess',
		path: 'yawamf/guess/',
		css: 'footer { display: none !important } .wrap.game { min-height: 0 !important; padding-block: 16px 24px !important } .picture { max-height: 490px !important }'
	},
	{ name: 'optimisarr', path: 'optimisarr/', css: '.lead, .own { display: none } main { padding-block: 32px !important }' },
	{
		name: 'hortiplanner',
		path: 'hortiplanner/',
		css: '.spread { display: none !important } .desk { min-height: 0 !important; padding-bottom: 14px !important } header { padding-block: 6px !important } .leaf { padding: 18px 32px !important } h1 { font-size: 34px !important } .lead { margin-top: 6px !important; font-size: 16px !important; line-height: 1.35 !important } .tray { margin-top: 10px !important; gap: 3px !important; padding: 6px !important } .label { margin-top: 8px !important; padding: 7px 14px !important } .row { margin-top: 10px !important } .btn { min-height: 38px !important } ol { margin-top: 12px !important } li { min-height: 36px !important; padding: 6px 0 !important } .blank:nth-child(n+6) { display: none !important } dl { margin-top: 12px !important } dd { font-size: 30px !important } .note { margin-top: 8px !important } nav { gap: 6px !important; padding-top: 12px !important } nav a { padding: 12px 0 !important }'
	}
];
await Promise.all(
	cards.map(async ({ name, path, css }) => {
		const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
		await page.goto(site.url + path, { waitUntil: 'networkidle' });
		if (css) await page.addStyleTag({ content: css });
		await page.waitForTimeout(600);
		await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 84 });
		await page.close();
	})
);
await browser.close();
site.close();
