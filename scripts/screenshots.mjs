#!/usr/bin/env node
/**
 * Takes the screenshots in asset/screenshots, from the built web page, each showing a different
 * feature at a different screen size, with made-up content (nothing of anyone's own).
 *
 *   pnpm screenshots            builds the page, then takes them all
 *   pnpm screenshots notes      only those whose name has "notes" in it
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const only = process.argv.slice(2);
const out = 'asset/screenshots';
const port = 4199;
const base = `http://localhost:${port}/`;

/** A Tuesday morning, the same in every picture. */
const NOW = new Date(Date.UTC(2026, 2, 10, 8, 41, 0));
/** 9:41 there, so that nobody's own time zone shows. */
const ZONE = 'Europe/Berlin';
const minutes = (ago) => NOW.getTime() - ago * 60_000;

const notes = [
	{
		id: 'someday',
		kind: 'text',
		title: 'Things I will definitely do someday',
		body: 'Learn Rust. Again.\n\nOrganize the downloads folder (it has been three years, it is a lifestyle now).\n\nGo to bed before 2am. Fix the sleep schedule. Become a morning person, as the internet promised.\n\nReply to that email from last March. It is fine. It is probably fine.',
		pinned: true,
		updated: minutes(12)
	},
	{
		id: 'week',
		kind: 'list',
		title: 'This week (optimistic edition)',
		items: [
			{ id: 'w1', text: 'Make a to-do list', done: true },
			{ id: 'w2', text: 'Make a to-do list for the to-do list', done: true },
			{ id: 'w3', text: 'Actually do something', done: false },
			{ id: 'w4', text: 'Drink water, a whole glass', done: false },
			{ id: 'w5', text: 'Touch grass', done: false },
			{ id: 'w6', text: 'Panic at 11pm, as scheduled', done: false }
		],
		pinned: true,
		updated: minutes(40)
	},
	{
		id: 'reading',
		kind: 'text',
		title: 'Books I own and have not read',
		body: 'All of them.\nThe stack is now structural.\nDocumentation (lol)',
		updated: minutes(60 * 30)
	},
	{
		id: 'groceries',
		kind: 'list',
		title: 'Groceries (snacks)',
		items: [
			{ id: 'g1', text: 'Coffee (urgent)', done: false },
			{ id: 'g2', text: 'More coffee', done: true },
			{ id: 'g3', text: 'Vegetables, for the photo', done: false }
		],
		updated: minutes(60 * 52)
	},
	{
		id: 'ideas',
		kind: 'text',
		title: 'App ideas',
		body: 'Yet another to-do app. This time with feelings.',
		updated: minutes(60 * 24 * 6)
	}
];

const config = (widgets, extra = {}) => ({
	widgets: Object.fromEntries(
		Object.entries({
			greeting: {
				name: 'Faizan',
				messages: [{ text: 'Look who made it, {name}.', days: [], from: '05:00', to: '11:59' }]
			},
			...widgets
		}).map(([id, value]) => [id, { config: value }])
	),
	...extra
});

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const tablet = { viewport: { width: 834, height: 1194 }, isMobile: true, hasTouch: true };
const tabletWide = { viewport: { width: 1194, height: 834 }, isMobile: true, hasTouch: true };
const desktop = (width, height) => ({ viewport: { width, height } });

const open = (page, name) => page.getByRole('button', { name, exact: true }).click();
const settings = async (page, tab, widget) => {
	await open(page, 'Settings');
	await page.getByRole('tab', { name: tab }).click();
	if (widget) await page.getByRole('button', { name: `${widget} settings` }).click();
};
const app = (page) => page.locator('[data-applet]');

const shots = [
	{
		name: 'notes-desktop-light',
		...desktop(1440, 900),
		scheme: 'light',
		settings: config(
			{ wallpaper: { kind: 'art', art: 'hills', strength: 55 } },
			{ colorScheme: 'everforest' }
		),
		async setup(page) {
			await open(page, 'Open Notes');
		}
	},
	{
		name: 'checklist-desktop-dark',
		...desktop(1440, 900),
		scheme: 'dark',
		settings: config(
			{ wallpaper: { kind: 'pattern', pattern: 'dots', strength: 35 } },
			{ colorScheme: 'nord' }
		),
		async setup(page) {
			await open(page, 'Open Notes');
			await app(page)
				.getByRole('button', { name: /^This week/ })
				.click();
		}
	},
	{
		name: 'world-clocks-large-light',
		...desktop(1920, 1080),
		scheme: 'light',
		settings: config(
			{
				wallpaper: { kind: 'art', art: 'waves', strength: 45 },
				clock: {
					shown: 3,
					zones: ['Asia/Tokyo', 'America/New_York', 'America/Los_Angeles'],
					font: 'serif'
				}
			},
			{ colorScheme: 'solarized' }
		)
	},
	{
		name: 'clock-applet-dark',
		...desktop(1366, 768),
		scheme: 'dark',
		settings: config(
			{
				clock: {
					shown: 2,
					zones: ['Asia/Tokyo', 'America/New_York', 'Europe/London', 'Australia/Sydney']
				}
			},
			{ colorScheme: 'kanagawa' }
		),
		async setup(page) {
			await open(page, 'Open clocks');
		}
	},
	{
		name: 'commandline-light',
		...desktop(1280, 800),
		scheme: 'light',
		settings: config(
			{ wallpaper: { kind: 'art', art: 'waves', strength: 50 } },
			{ colorScheme: 'gruvbox-original' }
		),
		async setup(page) {
			await page.locator('#search-bar-input').fill('/pro');
			await page.getByRole('option').first().waitFor();
		}
	},
	{
		name: 'themes-settings-dark',
		...desktop(1536, 864),
		scheme: 'dark',
		settings: config(
			{ wallpaper: { kind: 'art', art: 'hills', strength: 45 } },
			{ colorScheme: 'one' }
		),
		async setup(page) {
			await settings(page, 'Theme');
		}
	},
	{
		name: 'wallpaper-settings-light',
		...desktop(1440, 900),
		scheme: 'light',
		settings: config(
			{ wallpaper: { kind: 'pattern', pattern: 'grid', strength: 50 } },
			{ colorScheme: 'flexoki' }
		),
		async setup(page) {
			await settings(page, 'Widgets', 'Wallpaper');
		}
	},
	{
		name: 'tablet-home-dark',
		...tablet,
		scheme: 'dark',
		settings: config(
			{ wallpaper: { kind: 'art', art: 'waves', strength: 45 }, clock: { face: 'stacked' } },
			{ colorScheme: 'monokai' }
		)
	},
	{
		name: 'tablet-arrange-light',
		...tabletWide,
		scheme: 'light',
		settings: config({}, { colorScheme: 'material' }),
		async setup(page) {
			await settings(page, 'Widgets');
			await page.getByRole('button', { name: 'Arrange widgets' }).click();
		}
	},
	{
		name: 'phone-home-light',
		...phone,
		scheme: 'light',
		settings: config(
			{ wallpaper: { kind: 'art', art: 'hills', strength: 55 } },
			{ colorScheme: 'github' }
		)
	},
	{
		name: 'phone-notes-dark',
		...phone,
		scheme: 'dark',
		settings: config({}, { colorScheme: 'ayu' }),
		async setup(page) {
			await open(page, 'Open Notes');
		}
	},
	{
		name: 'phone-checklist-light',
		...phone,
		scheme: 'light',
		settings: config({}, { colorScheme: 'nord' }),
		async setup(page) {
			await open(page, 'Open Notes');
			await app(page)
				.getByRole('button', { name: /^This week/ })
				.click();
		}
	}
];

async function ready(url) {
	for (let i = 0; i < 60; i++) {
		if (
			await fetch(url).then(
				(r) => r.ok,
				() => false
			)
		)
			return;
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
	throw new Error('the preview did not start');
}

const chosen = shots.filter(
	(shot) => only.length === 0 || only.some((word) => shot.name.includes(word))
);
if (chosen.length === 0) throw new Error(`no screenshot is called like ${only.join(', ')}`);

mkdirSync(out, { recursive: true });
execFileSync('pnpm', ['build:web'], { stdio: 'ignore' });
const server = spawn('pnpm', ['preview:web', '--port', String(port), '--strictPort'], {
	stdio: 'ignore'
});
const browser = await chromium.launch();
try {
	await ready(base);
	for (const shot of chosen) {
		const context = await browser.newContext({
			viewport: shot.viewport,
			isMobile: shot.isMobile,
			hasTouch: shot.hasTouch,
			deviceScaleFactor: 2,
			colorScheme: shot.scheme,
			timezoneId: ZONE,
			locale: 'en-US',
			reducedMotion: 'reduce'
		});
		const page = await context.newPage();
		// Sites' own icons come from the network: keep the pictures the same wherever they are taken.
		await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
		await page.clock.setFixedTime(NOW);
		await page.addInitScript(
			([settings, list]) => {
				if (localStorage.getItem('seeded')) return;
				localStorage.setItem('seeded', '1');
				localStorage.setItem('userConfig', JSON.stringify(settings));
				localStorage.setItem('productivityNotes', JSON.stringify(list));
			},
			[shot.settings, notes]
		);
		await page.goto(base);
		await page.evaluate(() => document.fonts.ready);
		await page.waitForTimeout(600);
		await shot.setup?.(page);
		await page.waitForTimeout(700);
		await page.screenshot({ path: `${out}/${shot.name}.png` });
		console.log(`${shot.name}  ${shot.viewport.width}x${shot.viewport.height}`);
		await context.close();
	}
} finally {
	await browser.close();
	server.kill();
}
