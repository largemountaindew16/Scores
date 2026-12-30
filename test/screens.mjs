// Visual test: renders key screens with Playwright against the fixture server.
import { chromium } from 'playwright-core';

const BASE = process.env.BASE ?? 'http://localhost:4173';
const OUT = process.env.OUT ?? '/tmp/shots';
const only = process.argv[2];
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const errors = [];

async function page(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark', ...opts });
  const p = await ctx.newPage();
  p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_|fonts\.g|espncdn/.test(m.text()) && errors.push(m.text()));
  p.on('pageerror', (e) => errors.push(String(e)));
  return p;
}
const shot = async (p, name, full = false) => {
  await p.waitForTimeout(350);
  await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
};
const run = (n) => !only || only.split(',').includes(n);

if (run('home')) {
  const p = await page();
  await p.goto(BASE);
  await p.waitForSelector('text=Arsenal');
  await shot(p, 'home', true);
}
if (run('light')) {
  const p = await page();
  await p.goto(BASE);
  await p.evaluate(() => localStorage.setItem('scores.prefs.v1', JSON.stringify({ theme: 'light' })));
  await p.reload();
  await p.waitForSelector('text=Arsenal');
  await shot(p, 'light', true);
}
if (run('football')) {
  const p = await page({ viewport: { width: 390, height: 1500 } });
  await p.goto(BASE);
  await p.click('text=Arsenal');
  await p.waitForSelector('text=Emirates Stadium');
  await shot(p, 'fb-overview');
  for (const t of ['Stats', 'Line-ups', 'Table']) {
    await p.click(`[role=tab]:visible:has-text("${t}")`);
    await shot(p, `fb-${t.toLowerCase()}`);
  }
}
if (run('nba')) {
  const p = await page({ viewport: { width: 390, height: 1500 } });
  await p.goto(BASE + '/#match-nba-401810001');
  await p.waitForSelector('text=TD Garden');
  await shot(p, 'nba-overview');
  await p.click('[role=tab]:visible:has-text("Players")');
  await shot(p, 'nba-players');
}
if (run('nfl')) {
  const p = await page({ viewport: { width: 390, height: 1500 } });
  await p.goto(BASE + '/#match-nfl-401772002');
  await p.waitForSelector('text=Ford Field');
  await shot(p, 'nfl-overview');
  await p.click('[role=tab]:visible:has-text("Players")');
  await shot(p, 'nfl-players');
}
if (run('standings')) {
  const p = await page();
  await p.goto(BASE);
  await p.waitForSelector('text=Arsenal');
  await p.click('nav >> text=Standings');
  await p.waitForSelector('text=Pts');
  await shot(p, 'standings-epl');
  await p.click('[role=tab]:visible:has-text("NFL")');
  await p.waitForSelector('text=AFC East');
  await shot(p, 'standings-nfl');
  await p.click('[role=tab]:visible:has-text("Champions League")');
  await p.waitForTimeout(800);
  await shot(p, 'standings-ucl-error');
}
if (run('favs')) {
  const p = await page();
  await p.goto(BASE);
  await p.waitForSelector('text=Arsenal');
  await p.click('nav >> text=Favourites');
  await p.waitForSelector('button[aria-label="Follow Arsenal"]');
  await p.click('button[aria-label="Follow Arsenal"]');
  await p.click('[role=tab]:visible:has-text("NFL")');
  await p.waitForSelector('button[aria-label="Follow Detroit Lions"]');
  await p.click('button[aria-label="Follow Detroit Lions"]');
  await shot(p, 'favourites');
  await p.click('nav >> text=Scores');
  await shot(p, 'home-with-favs', true);
  await p.click('nav >> text=Settings');
  await shot(p, 'settings', true);
}
if (run('days')) {
  const p = await page();
  await p.goto(BASE);
  await p.waitForSelector('text=Arsenal');
  await p.click('[role=tab]:visible:has-text("Tomorrow")');
  await p.waitForSelector('text=Fulham');
  await shot(p, 'tomorrow', true);
  await p.click('[role=tab]:visible:has-text("Champions League")');
  await shot(p, 'empty');
}
if (run('small')) {
  const p = await page({ viewport: { width: 360, height: 740 } });
  await p.goto(BASE);
  await p.waitForSelector('text=Arsenal');
  await shot(p, 'small-360');
}
if (run('desktop')) {
  const p = await page({ viewport: { width: 1280, height: 860 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 });
  await p.goto(BASE);
  await p.waitForSelector('text=Arsenal');
  await shot(p, 'desktop');
}
if (run('loading')) {
  const p = await page();
  await p.route('**/api/scores**', async (r) => { await new Promise((res) => setTimeout(res, 4000)); r.continue(); });
  await p.goto(BASE);
  await p.waitForTimeout(400);
  await shot(p, 'loading');
}

await browser.close();
console.log(errors.length ? 'PAGE ERRORS:\n' + [...new Set(errors)].join('\n') : 'No page errors');
