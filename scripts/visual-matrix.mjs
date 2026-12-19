// Node 22. Run from the repository root against a preview or an already-running build.
// node scripts/visual-matrix.mjs --site website --base http://localhost:3000 --all
// node scripts/visual-matrix.mjs --site pricing --base http://localhost:5181 --all --fixture __tests__/fixtures/published-policy-20261010.json
// Omit --all for a template sample. --reduced repeats with reduced motion instead of standard motion.
// --route /crew can be repeated for targeted runs. --dry-run lists the matrix without launching Chromium.
import { parseArgs } from 'node:util';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { mkdir, readFile, writeFile, appendFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const { values: opts } = parseArgs({ options: {
  site: {type: 'string'}, base: {type: 'string'}, route: {type: 'string', multiple: true},
  all: {type: 'boolean'}, fixture: {type: 'string'}, out: {type: 'string'},
  reduced: {type: 'boolean'}, workers: {type: 'string'}, 'dry-run': {type: 'boolean'},
} });
const pricing = opts.site === 'pricing';
assert(pricing || opts.site === 'website', 'Specify --site pricing or --site website');
assert(!opts.fixture || pricing, 'Only pricing can use a catalog fixture');
assert(!(opts.all && opts.route), 'Choose --all or use --route for a subset');
const base = new URL(opts.base);
assert(['https:', 'http:'].includes(base.protocol) && !base.username && !base.password && base.pathname === '/' && !base.search && !base.hash, '--base must be an HTTP(S) origin');
const workers = Number(opts.workers || 3);
assert(Number.isInteger(workers) && workers >= 1 && workers <= 8, 'Expected 1–8 workers');
const moneyFixture = opts.fixture && JSON.parse(await readFile(opts.fixture, 'utf8'));
const marketingSample = ['/', '/product', '/core', '/product/pulse', '/product/insights', '/crew', '/crew/scheduling',
  '/solutions/cloud-kitchens', '/resources/product-walkthroughs', '/blog', '/blog/restaurant-demand-forecasting-guide',
  '/tools/labor-cost', '/demo', '/faq', '/privacy'];
const routes = opts.route || (pricing ? ['/', '/simulator'] : opts.all
  ? JSON.parse(await readFile(new URL('./website-routes.json', import.meta.url), 'utf8')) : marketingSample);
assert(routes.length && new Set(routes).size === routes.length && routes.every(path => new URL(path, base).pathname === path && path.startsWith('/')), 'Check route list');
const jobs = [];
for (const [width, height] of [[390,844], [1280,720]]) {
  for (const theme of ['light', 'dark']) {
    for (const path of routes) jobs.push({width, height, theme, path});
  }
}
const out = resolve(opts.out || 'test-results/visual-matrix', opts.site, opts.reduced ? 'reduced' : 'standard');
console.log(opts.site, base.origin, jobs.length, 'cases in', out);
if (opts['dry-run']) {
  console.log('Routes:', routes.join(' '));
  process.exit(0);
}

const { chromium, expect } = createRequire(resolve('package.json'))('@playwright/test');
const browser = await chromium.launch();
const rows = [];
const log = join(out, 'progress.ndjson');
await mkdir(out, {recursive:true});
await writeFile(log, '');
const dialog = page => page.getByRole('dialog', {name:/cookie consent/i});
const themeSwitch = (page, theme) => page.locator('button[aria-label="Switch to ' + theme + ' mode"]:visible').first();
const hasTheme = async (page, target) => {
  await expect.poll(() => page.evaluate(() => {
    const root = document.documentElement;
    return root.classList.contains('light') ? 'light' : 'dark';
  })).toBe(target);
};

// Collect dimensions after loading and after interactions. Check visible content independently
// from the root width, since overflow:hidden can conceal a clipped heading.
async function geometry(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const root = document.documentElement;
    const heading = [...document.querySelectorAll('h1')].find(h => h.getClientRects().length);
    const rect = heading?.getBoundingClientRect();
    return {
      width: innerWidth, scrollWidth: root.scrollWidth, height: root.scrollHeight,
      heading: heading?.innerText.trim(), left: rect?.left, right: rect?.right,
      bg: getComputedStyle(document.body).backgroundColor,
      broken: [...document.images].filter(img => img.complete && img.currentSrc && img.getClientRects().length && !img.naturalWidth)
        .map(i => new URL(i.currentSrc).pathname).slice(0,8),
    };
  });
}

async function menu(page, row, shot) {
  const mobile = row.width < 1280;
  const opener = page.locator(pricing ? 'button[aria-controls="pricing-site-menu"]' : 'button[aria-controls="mobile-menu"]');
  if (mobile) {
    await opener.focus();
    await page.keyboard.press('Enter');
    await expect(opener).toHaveAttribute('aria-expanded', 'true');
    const drawer = page.getByRole('dialog');
    await expect(drawer.getByRole('link', {name:'Pricing',exact:true})).toBeVisible();
    await shot('drawer');
    for (const name of ['Products','Solutions','Resources']) {
      const toggle = drawer.getByRole('button',{name,exact:true});
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded','true');
      await shot('drawer-' + name);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded','false');
    }
  } else {
    const desktop = page.locator('[data-site-navigation="desktop"]');
    for (const label of ['Products', 'Solutions', 'Resources']) {
      const button = desktop.getByRole('button', {name:label,exact:true});
      await button.focus();
      if ((await button.getAttribute('aria-expanded')) !== 'true') await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-expanded','true');
      const pane = button.locator('..');
      await expect(pane.getByRole('link').first()).toBeVisible();
      await shot(label);
      await page.keyboard.press('Escape');
      await expect(button).toHaveAttribute('aria-expanded','false');
    }
    await expect(desktop.getByRole('link',{name:'Pricing',exact:true})).toBeVisible();
  }
  const other = row.theme === 'light' ? 'dark' : 'light';
  await themeSwitch(page,other).click();
  await hasTheme(page,other);
  await themeSwitch(page,row.theme).click();
  await hasTheme(page,row.theme);
  if (mobile) {
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
    await expect(opener).toHaveAttribute('aria-expanded','false');
  }
}

async function pricingFlow(page, row, shot) {
  const id = name => page.getByTestId(name);
  const count = id('location-count');
  await count.fill('5');
  await count.press('Tab');
  await expect(count).toHaveValue('5');
  const choice = id('mobile-core-plan');
  if (await choice.isVisible()) await choice.selectOption('core_margin');
  else await id('select-core_margin').click();
  await expect(id('select-core_margin')).toHaveAttribute('aria-pressed','true');
  const compare = id('plan-comparison-details');
  const summary = compare.locator('summary');
  if (await summary.isVisible() && !(await compare.evaluate(el => el.open))) await summary.click();
  if (await id('comparison-plan').isVisible()) await id('comparison-plan').selectOption('core_growth');
  await expect(id('select-core_margin')).toHaveAttribute('aria-pressed','true');
  await shot('comparison');
  await page.locator('.estimate .pricing-primary').click();
  await expect(id('business-model-hotel_fb')).toBeVisible();
  await page.locator('.step-actions .pricing-primary').click();
  await expect(id('spend-comparison')).toBeVisible();
  await page.locator('.step-actions .pricing-primary').click();
  await expect(page.locator('.buyer-progress button').last()).toHaveAttribute('aria-current','step');
  await expect(page).toHaveURL(/\/simulator(?:[?#].*)?$/);
  await expect(id('step-region')).toContainText(/Margin/);
  await expect(id('basket-total')).toContainText(/\d/);
  row.quote = await id('basket-total').innerText();
  if (moneyFixture?.version?.versionName === 'v1.8.2-policy-20261009') await expect(id('basket-total')).toContainText('$2,630');
  await shot('review');
}

async function check(job) {
  const {width,height,theme,path} = job;
  const row = {...job, errors:[], console:[], images:[]};
  const context = await browser.newContext({
    viewport:{width,height}, isMobile:width<600, hasTouch:width<600, locale:'en-US',
    colorScheme:theme, reducedMotion:opts.reduced ? 'reduce' : 'no-preference', serviceWorkers:'block',
  });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => row.errors.push(error.message.slice(0,300)));
    page.on('console', msg => {
      if (msg.type() !== 'error') return;
      const message = msg.text().slice(0,300);
      row.console.push(message);
      if (!message.startsWith('Failed to load resource:')) row.errors.push(message);
    });
    page.on('response', res => {
      const url = new URL(res.url());
      if (url.origin === base.origin && res.status() >= 400 && ['document','stylesheet','script','font','image','media'].includes(res.request().resourceType()))
        row.errors.push(res.status() + ' ' + url.pathname);
    });
    if (moneyFixture) await page.route('**/api/pricing/catalog/active*', route => route.fulfill({json:moneyFixture}));
    // Seed only once in this disposable context, leaving in-app preference changes observable.
    await context.addCookies([{name:'sundae_theme', value:theme, url:base.href}, ...(path === '/' ? [] : [{name:'sundae_cookie_consent',value:'declined',url:base.href}])]);
    await page.addInitScript(({path,theme}) => {
      if (window.top !== window) return;
      if (!localStorage.getItem('sundae-theme')) localStorage.setItem('sundae-theme',theme);
      if (path !== '/') localStorage.setItem('sundae_cookie_consent','declined');
    }, {path,theme});
    const file = [width,theme,path === '/' ? 'home' : path.slice(1).replaceAll('/','_')].join('-');
    const shot = async label => {
      // Wait for finite entrance transitions, including JS-driven menu fades.
      await page.evaluate(async () => {
        const finite = document.getAnimations().filter(a => (a.effect?.getComputedTiming().endTime ?? Infinity) < 1000);
        await Promise.allSettled(finite.map(a => a.finished));
      });
      const name = file + '-' + label + '.jpg';
      await page.screenshot({path:join(out,name),type:'jpeg',quality:82,timeout:12000});
      row.images.push(name);
    };
    try {
      const response = await page.goto(new URL(path,base).href,{waitUntil:'domcontentloaded',timeout:45000});
      assert(response?.ok(), 'Navigation status ' + response?.status());
      assert.equal(new URL(page.url()).pathname.replace(/\/$/,''), path.replace(/\/$/,''), 'Unexpected redirect');
      await expect(page.locator('h1:visible').first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await hasTheme(page,theme);
      if (pricing && path === '/') {
        await expect(page.getByTestId('location-count')).toBeEnabled({timeout:20000});
        if (width < 600) {
          const plan = page.locator('.estimate .estimate-name');
          await expect(plan).toBeVisible();
          const lines = await plan.evaluate(el => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
          assert(lines <= 2.1, 'Plan name wraps to ' + lines.toFixed(1) + ' lines');
        }
      }
      if (pricing && path === '/simulator') {
        await expect(page.getByTestId('step-region')).toBeVisible({timeout:20000});
        await expect(page.getByTestId('location-count')).toBeEnabled();
      }
      if (path === '/') {
        const banner = dialog(page);
        await expect(banner).toBeVisible();
        await geometry(page);
        await shot('first-visit');
        const overlap = await banner.evaluate(el => {
          const b = el.getBoundingClientRect();
          return [...document.querySelectorAll('main a,main button,[data-testid="location-count"]')].filter(a => {
            const r = a.getBoundingClientRect();
            return /book (?:a )?demo|review/i.test(a.innerText || '') || a.id === 'buyer-locations'
              ? r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.top < b.bottom && r.bottom > b.top && r.right > b.left && r.left < b.right : false;
          }).map(a => a.innerText || a.id);
        });
        if (overlap.length) row.errors.push('Consent overlaps ' + overlap.join(', '));
        await banner.getByRole('button',{name:'Decline',exact:true}).click();
        await expect(banner).toBeHidden();
      }
      await page.waitForLoadState('load',{timeout:20000});
      row.layout = await geometry(page);
      await shot('top');
      assert(row.layout.heading && !/^(404|500)\b/.test(row.layout.heading), 'Empty or error heading');
      assert(row.layout.left >= -1 && row.layout.right <= width + 1, 'Heading outside viewport');
      assert.equal(row.layout.width,width,'Incorrect mobile viewport');
      if (opts.reduced) {
        row.moving = await page.evaluate(() => [...document.querySelectorAll('main video[autoplay]')]
          .filter(video => !video.paused && video.getBoundingClientRect().width > 0).length);
        if (row.moving) row.errors.push('Video autoplays despite reduced-motion preference');
      }
      if (row.layout.broken.length) row.errors.push('Visible broken images: ' + row.layout.broken.join(', '));
      if (row.layout.scrollWidth > width+1) row.errors.push('Page overflow');
      if (path === '/') {
        await menu(page,row,shot);
        if (pricing) await pricingFlow(page,row,shot);
      }
      if (pricing && path === '/simulator') {
        const steps = page.locator('.buyer-progress button');
        await expect(steps).toHaveCount(4);
        const input = page.getByTestId('location-count');
        await input.fill('5');
        await input.press('Tab');
        for (const [i,label] of [[1,'refine'],[2,'compare'],[3,'review'],[0,'restored']]) {
          await steps.nth(i).click();
          await expect(steps.nth(i)).toHaveAttribute('aria-current','step');
          if (i === 2) await expect(page.getByTestId('basket-total')).toContainText(/\d/);
          if (i === 0) await expect(input).toHaveValue('5');
          await shot(label);
        }
      }
      if (opts.all || path === '/') {
        for (const fraction of [0.5,1]) {
          await page.evaluate(n => window.scrollTo({top:n*(document.documentElement.scrollHeight-innerHeight),behavior:'instant'}),fraction);
          const sample = await geometry(page);
          if (sample.scrollWidth > width+1) row.errors.push('Overflow at scroll ' + fraction);
          if (sample.broken.length) row.errors.push('Broken image at scroll ' + fraction + ': ' + sample.broken.join(', '));
        }
      }
      await hasTheme(page,theme);
    } catch (error) {
      row.errors.push(error.message.slice(0,750));
    }
    if (row.errors.length) await shot('failure').catch(()=>{});
  } finally {
    await context.close();
  }
  return row;
}

async function run() {
  const job = jobs.shift();
  if (!job) return;
  const row = await check(job).catch(e => ({...job, errors:[e.message.slice(0,750)]}));
  rows.push(row);
  await appendFile(log, JSON.stringify(row)+'\n');
  if (row.errors.length) console.error('FAIL', row.path, row.theme, row.width, row.errors);
  if (rows.length % 20 === 0) console.log('Checked', rows.length);
  return run();
}
try {
  await Promise.all(Array.from({length:workers},run));
} finally {
  await browser.close();
}
const report = {
  site:opts.site, origin:base.origin, motion:opts.reduced ? 'reduced':'standard', fixture:opts.fixture ?? null,
  cases:rows.length, failed:rows.filter(r=>r.errors.length).length, rows,
};
await writeFile(join(out,'report.json'), JSON.stringify(report,null,2)+'\n');
console.log(report.cases, 'checked,', report.failed, 'failed. Inspect screenshots and report.json in',out);
if (report.failed || report.cases !== routes.length*4) process.exitCode=1;
