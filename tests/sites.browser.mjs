// Uses every page of the built site in a real browser.
// BROWSER=webkit checks Safari's engine. BROWSER_CHANNEL=chrome uses installed Chrome.
import * as playwright from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serve } from './serve.mjs';

const site = process.env.SITE_URL ? { url: process.env.SITE_URL, close() {} } : await serve();
const engine = process.env.BROWSER || 'chromium';
const browser = await playwright[engine].launch({ channel: process.env.BROWSER_CHANNEL });
const paths = [...readFileSync('build/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/pownet\.uk\/(.*?)<\/loc>/g)].map((m) => m[1]);
const lastWeek = new Date(Date.now() - 6 * 864e5).toISOString();
const species = (common_name, scientific_name, count_30d) => ({
	common_name, scientific_name, count_1d: 0, count_7d: 1, count_30d, last_seen: lastWeek
});
const feeder = [species('Eurasian Wren', 'Troglodytes troglodytes', 7), species('European Robin', 'Erithacus rubecula', 2043)];

async function open(path, { width = 1280, height = 850, up = true, ...options } = {}) {
	const page = await browser.newPage({ viewport: { width, height }, ...options });
	page.setDefaultTimeout(8000);
	page.errors = [];
	page.outside = new Set();
	page.on('pageerror', (error) => page.errors.push(error.message));
	page.on('console', (message) => message.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(message.text()) && page.errors.push(message.text()));
	const headers = { 'access-control-allow-origin': '*' };
	await page.route((url) => url.origin !== new URL(site.url).origin, (route) => {
		const url = new URL(route.request().url());
		page.outside.add(url.host);
		if (!up) return route.abort();
		if (url.host === 'api.github.com')
			return route.fulfill({ headers, json: { tag_name: 'v9.8.7', published_at: lastWeek } });
		return route.fulfill({ headers, json: feeder });
	});
	await page.goto(site.url + path);
	return page;
}
const text = (page, selector) => page.locator(selector).first().innerText();
const press = (page, name) => page.getByRole('button', { name, exact: true }).click();

const checks = {};
for (const width of [340, 768, 1000, 1920])
	checks[`every page fits at ${width}px`] = async () => {
		for (const path of paths) {
			const page = await open(path, { width, height: 800 });
			const state = await page.evaluate(async () => {
				document.querySelectorAll('img').forEach((img) => (img.loading = 'eager'));
				await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
				return {
					over: document.documentElement.scrollWidth - innerWidth,
					broken: [...document.images].filter((img) => !img.naturalWidth).map((img) => img.src),
					small: [...document.querySelectorAll('main button, nav a')]
						.map((el) => [el.innerText, el.getBoundingClientRect()])
						.filter(([, box]) => box.width && (box.height < 24 || box.width < 24))
						.map(([label]) => label)
				};
			});
			assert.ok(state.over <= 0, `/${path} is ${state.over}px too wide`);
			assert.deepEqual(state.broken, [], path);
			assert.deepEqual(state.small, [], path);
			assert.deepEqual(page.errors, [], path);
			await page.close();
		}
	};

checks['pages still read well when nothing outside answers'] = async () => {
	for (const path of ['yawamf/', 'yawamf/visitors/', 'optimisarr/', 'hortiplanner/setup/']) {
		const page = await open(path, { up: false });
		await page.waitForTimeout(300);
		assert.deepEqual(page.errors, [], path);
		if (path === 'yawamf/') assert.match(await text(page, '.count'), /30 days to \d+ \w+ 20\d\d/);
		await page.close();
	}
};
checks['every project page can be read without JavaScript'] = async () => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	for (const path of paths) {
		const page = await context.newPage();
		await page.goto(site.url + path);
		assert.ok((await page.locator('body').innerText()).length > 100, path);
	}
	await context.close();
};
checks['only disclosed services are contacted'] = async () => {
	const seen = new Set();
	for (const path of paths) {
		const page = await open(path);
		await page.waitForTimeout(150);
		page.outside.forEach((host) => seen.add(host));
		if (path === '' || path === 'privacy') assert.equal(page.outside.size, 0, path);
		await page.close();
	}
	assert.deepEqual([...seen].sort(), ['api.github.com', 'yetanotherwhosatmyfeeder.pownet.uk']);
};
checks['home opens each site, and each site looks like itself'] = async () => {
	const page = await open('');
	const looks = new Set();
	for (const name of ['YA-WAMF', 'Optimisarr', 'Hortiplanner']) {
		await page.getByRole('link', { name }).click();
		await page.waitForURL(/\/(yawamf|optimisarr|hortiplanner)\/$/);
		const look = () => page.evaluate(() => {
			const body = getComputedStyle(document.body);
			return `${body.backgroundColor} ${body.fontFamily} ${getComputedStyle(document.querySelector('h1')).fontFamily}`;
		});
		const fresh = await look();
		looks.add(fresh);
		await page.locator('nav a').last().click();
		await page.waitForURL(/setup\/$/);
		assert.equal((await look()).split(' ')[0], fresh.split(' ')[0]);
		assert.equal(await page.locator('nav [aria-current=page]').count(), 1);
		await page.getByRole('link', { name: 'Made by Jellman86' }).click();
		await page.waitForURL(site.url);
		assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(255, 255, 255)');
	}
	assert.equal(looks.size, 3);
};
checks['a wrong address gets a way back'] = async () => {
	const page = await open('nothing/here');
	assert.match(await text(page, 'h1'), /nothing at this address/);
	await page.getByRole('link', { name: 'Home', exact: true }).click();
	assert.match(await text(page, 'h1'), /Jellman86/);
	const short = await open('yawamf');
	assert.match(short.url(), /yawamf\/$/);
};
checks['the video starts, stops and respects reduced motion'] = async () => {
	const page = await open('yawamf/');
	const playing = () => page.evaluate(() => { const v = document.querySelector('video'); return !v.paused && v.currentTime > 0; });
	for (let i = 0; i < 20 && !(await playing()); i++) await page.waitForTimeout(150);
	// Playwright's Linux and WebKit builds may lack H.264, so only insist where it can play.
	if (await page.evaluate(() => document.querySelector('video').canPlayType('video/mp4; codecs="avc1.42E01E"'))) assert.ok(await playing());
	await page.locator('.pause').click();
	assert.match(await text(page, '.pause'), /Play/);
	const still = await open('yawamf/', { reducedMotion: 'reduce' });
	await still.waitForTimeout(400);
	assert.ok(await still.evaluate(() => document.querySelector('video').paused));
};
checks['live counts replace the saved ones'] = async () => {
	const page = await open('yawamf/');
	await page.getByText('2,050').waitFor();
	assert.match(await text(page, '.count'), /Two species, from the robin .* a eurasian wren seen 7 times/i);
	await page.getByRole('link', { name: 'Meet the visitors' }).click();
	await page.getByRole('button', { name: /Eurasian Wren/ }).click();
	assert.match(await text(page, '.card'), /7 sightings, last seen/);
	assert.match(await text(page, 'footer'), /Version 9\.8\.7/);
};
checks['the quiz can be played from start to finish by keyboard'] = async () => {
	const page = await open('yawamf/guess/');
	for (const [i, choice] of ['Blue tit', 'Robin', 'Dunnock', 'Jackdaw', 'Stock dove', 'Carrion crow', 'Wood pigeon', 'Moorhen'].entries()) {
		await page.getByRole('button', { name: choice, exact: true }).focus();
		await page.keyboard.press('Enter');
		await page.getByText(i < 7 ? /^Yes, / : /^It’s a magpie/).waitFor();
		await page.keyboard.press('Enter');
	}
	assert.match(await text(page, '.result'), /You got 7 out of 8/);
	assert.match(await text(page, '.recap .wrong'), /You said moorhen/);
	await press(page, 'Play again');
	assert.match(await text(page, '.result'), /Photo 1 of 8/);
};
checks['photos change piles with the score'] = async () => {
	const page = await open('yawamf/unsure/', { reducedMotion: 'reduce' });
	for (const [score, waiting] of [[72, 1], [100, 12], [94, 5]]) {
		await page.locator('#score').fill(String(score));
		await page.waitForFunction((n) => document.querySelectorAll('.ask li').length === n, waiting);
	}
	await press(page, 'Standard, 70%');
	await page.getByText('Nothing is waiting for you.').waitFor();
};
checks['setup follows the chosen hardware'] = async () => {
	const page = await open('yawamf/setup/');
	await press(page, 'NVIDIA graphics');
	assert.match(await page.locator('pre').nth(1).innerText(), /^YAWAMF_MONALITHIC_TAG=latest-cuda\n/);
	const optimisarr = await open('optimisarr/hardware/');
	for (const [name, file] of [['NVIDIA graphics', 'nvidia'], ['Intel graphics', 'intel-qsv'], ['AMD graphics', 'vaapi'], ['Just a processor', 'cpu']]) {
		await press(optimisarr, name);
		assert.ok((await optimisarr.getByRole('link', { name: 'Get the compose file' }).getAttribute('href')).includes(file));
	}
	const nursery = await open('hortiplanner/setup/');
	await nursery.getByText('hortiplanner:v9.8.7').waitFor();
};
checks['every set of choices shows which one is chosen'] = async () => {
	for (const path of ['yawamf/setup/', 'yawamf/visitors/', 'optimisarr/hardware/', 'optimisarr/journey/', 'hortiplanner/passports/', 'hortiplanner/year/']) {
		const page = await open(path);
		const chosen = page.locator('main [aria-pressed=true]');
		assert.equal(await chosen.count(), 1, `${path} starts with nothing chosen`);
		await page.locator('main [aria-pressed]').last().click();
		assert.equal(await page.locator('main [aria-pressed]').last().getAttribute('aria-pressed'), 'true', path);
		assert.equal(await chosen.count(), 1, path);
		await page.close();
	}
};
checks['commands copy'] = async () => {
	const page = await open('optimisarr/setup/');
	await page.evaluate(() => {
		Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.copied = t; } } });
	});
	await page.getByRole('button', { name: 'Copy: Start command' }).click();
	await page.getByRole('button', { name: 'Copied: Start command' }).waitFor();
	assert.match(await page.evaluate(() => window.copied), /^docker run -d[\s\S]+optimisarr:latest$/);
};
checks['the picture is really squeezed and judged'] = async () => {
	const page = await open('optimisarr/');
	const at = async (quality) => {
		const before = await page.locator('.bars div').nth(1).innerText();
		await page.locator('#quality').fill(String(quality));
		await page.waitForFunction((old) => document.querySelectorAll('.bars div')[1].innerText !== old, before);
		return text(page, '.verdict');
	};
	await page.getByText(/Ready to replace/).waitFor();
	assert.match(await at(8), /Too much detail/);
	assert.match(await at(80), /Ready to replace/);
	assert.match(await at(96), /barely saves/);
	const handle = page.getByRole('slider', { name: /Compare/ });
	await handle.focus();
	await page.keyboard.press('ArrowRight');
	assert.equal(await handle.getAttribute('aria-valuenow'), '54');
	await page.locator('input[type=file]').setInputFiles('static/media/yawamf/robin.webp');
	await page.waitForFunction(() => /smaller|Bigger/.test(document.querySelector('.controls ul').innerText));
	await page.locator('input[type=file]').setInputFiles('README.md');
	await page.getByText('That picture wouldn’t open').waitFor();
};
checks['the film goes where the page says it goes'] = async () => {
	const page = await open('optimisarr/journey/', { reducedMotion: 'reduce' });
	const bay = (n) => page.locator('.bays section').nth(n).innerText();
	for (let i = 0; i < 4; i++) await press(page, 'Next step');
	assert.match(await bay(0), /smaller copy/);
	assert.match(await bay(2), /original/);
	await press(page, 'Undo');
	assert.match(await bay(0), /19 GB, original/);
	await press(page, 'A check fails');
	assert.match(await bay(1), /Failed/);
	assert.match(await bay(0), /19 GB, original/);
};
checks['the tray and the book agree'] = async () => {
	const page = await open('hortiplanner/');
	const plants = () => page.locator('.tray svg').count();
	assert.equal(await plants(), 37);
	await press(page, 'Lost a few');
	assert.equal(await plants(), 35);
	assert.match(await page.locator('ol').innerText(), /Lost\s+−2/);
	await press(page, 'Undo');
	for (const job of ['Pricked out', 'Potted on', 'Ready for sale', 'Sold the tray']) await press(page, job);
	assert.equal(await plants(), 0);
	await press(page, 'Start another tray');
	assert.equal(await plants(), 40);
};
checks['the year starts today and follows the arrow keys'] = async () => {
	const page = await open('hortiplanner/year/');
	const month = new Date().toLocaleString('en-GB', { month: 'long' });
	await page.getByRole('heading', { name: month, exact: true }).waitFor();
	await press(page, 'March');
	await page.keyboard.press('ArrowRight');
	assert.equal(await page.locator('.leaf h2').first().innerText(), 'April');
	const passports = await open('hortiplanner/passports/');
	await passports.getByRole('button', { name: /GB-00000/ }).click();
	assert.match(await text(passports, '.tell'), /B\. Your registration number/);
};
checks['the old ship and the Plex handoff still work'] = async () => {
	const plex = await open('auspex/plex-auth');
	assert.match(await text(plex, 'h1'), /Return to Auspex/);
	const ship = await open('ship/?view=blueprint');
	await ship.getByRole('button', { name: 'Return to ship' }).waitFor();
	assert.deepEqual(ship.errors.filter((error) => !/WebGL/.test(error)), []);
};

const only = process.argv[2];
const queue = Object.entries(checks).filter(([name]) => !only || name.includes(only));
let failed = 0;
// A few at a time: enough to be quick, few enough that timings stay honest.
await Promise.all(Array.from({ length: 5 }, async () => {
	for (let next; (next = queue.shift()); ) {
		const [name, check] = next;
		try {
			await check();
			console.log(`ok   ${name}`);
		} catch (error) {
			failed++;
			console.log(`FAIL ${name}\n     ${error.message.slice(0, 600)}`);
		}
	}
}));
await browser.close();
site.close();
console.log(failed ? `${failed} failed in ${engine}` : `All passed in ${engine}`);
process.exitCode = failed ? 1 : 0;
