/**
 * Buyer paths through the current three-step pricing experience.
 *
 * This spec deliberately stays at the public pricing surface. The former
 * discovery-quiz journey was retired when the buyer flow was simplified; the
 * controls below are the paths a customer can use today.
 */
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { encodePricingIntent, decodePricingIntent, type PricingIntent } from '../src/lib/pricingIntent';

const fixture = JSON.parse(readFileSync(new URL('../__tests__/fixtures/published-policy-20261010.json', import.meta.url), 'utf8'));
const base: PricingIntent = {
  v: 2, layer: 'core', corePackage: 'core_foundation', locations: 3,
  addOns: [], watchtowerModules: [], crewSkus: [], crossIntelligence: 'none',
  billingCycle: 'monthly', operatingModels: [], employees: null, payrollCountry: '',
};

test.beforeEach(async ({ page }) => {
  await page.route('**/api/pricing/catalog/active*', (route) => route.fulfill({ json: fixture }));
  await page.addInitScript(() => localStorage.setItem('sundae_cookie_consent', 'declined'));
});

test('offers Core, Crew and Core + Crew once each', async ({ page }) => {
  await page.goto('/'); await page.getByTestId('location-count').fill('1');
  await expect(page.getByTestId('pricing-tab-core')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('pricing-tab-crew')).toHaveCount(1);
  await expect(page.getByTestId('pricing-tab-both')).toHaveCount(1);
  await expect(page.locator('.plan-card')).toHaveCount(4);
});

test('Core path reaches a review with a visible monthly investment', async ({ page }) => {
  await page.goto(`/simulator?cfg=${encodePricingIntent(base)}`);
  await expect(page.getByRole('heading', { name: 'Next steps', exact: true })).toBeVisible();
  await expect(page.getByTestId('basket-total')).toHaveText('$1,545/mo');
});

test('Crew path collects workforce inputs and reaches review', async ({ page }) => {
  await page.goto('/'); await page.getByTestId('location-count').fill('1');
  await page.getByTestId('pricing-tab-crew').click();
  await page.getByTestId('preset-operating_suite').click();
  await page.getByRole('button', { name: 'Continue to customise', exact: true }).click();
  await page.getByLabel('Unique employees across your locations').fill('72');
  await page.getByRole('button', { name: 'Skip to estimate', exact: true }).click();
  await expect(page.getByTestId('basket-total')).toBeVisible();
  await expect(page.getByTestId('step-region')).toContainText('72');
});

test('Core + Crew lets the buyer edit one rail at a time and reviews the combined quote', async ({ page }) => {
  await page.goto('/'); await page.getByTestId('location-count').fill('1');
  await page.getByTestId('pricing-tab-both').click();
  await page.getByTestId('select-core_margin').click();
  await expect(page.locator('.plan-grid')).toHaveCount(1);
  await page.getByTestId('edit-crew-plan').click();
  await page.getByTestId('preset-schedule_time').click();
  await page.getByTestId('edit-core-plan').click();
  await expect(page.getByTestId('select-core_margin')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Continue to customise', exact: true }).click();
  await page.getByRole('button', { name: 'Skip to estimate', exact: true }).click();
  await expect(page.getByTestId('step-region')).toContainText('Core + Crew');
  await expect(page.getByTestId('basket-total')).toBeVisible();
});

test('Core handoff links carry the selected Core intent without Crew-only fields', async ({ page }) => {
  await page.goto(`/simulator?cfg=${encodePricingIntent({ ...base, employees: 1_000_000, payrollCountry: 'XX' })}`);
  await page.getByRole('button', { name: 'Copy configuration link', exact: true }).click();
  const input = page.getByLabel('Copy this link', { exact: true });
  await expect(input).toBeVisible();
  const cfg = new URL(await input.inputValue()).searchParams.get('cfg');
  expect(cfg).toBeTruthy();
  const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(cfg!.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
  expect(raw).not.toHaveProperty('employees');
  expect(raw).not.toHaveProperty('payrollCountry');
});

test('desktop gutters match marketing and only the full-width comparison expands', async ({page}) => {
  await page.goto('/');
  await expect(page.getByTestId("location-count")).toBeVisible();
  for (const width of [1280, 1440, 1920]) {
    await page.setViewportSize({width, height:960});
    const box = await page.locator('.pricing-workbench').boundingBox();
    expect(box!.width).toBe(Math.min(1280, width - 64));
    expect(box!.x).toBe((width - box!.width) / 2);
  }
  await page.getByTestId('location-count').fill('3');
  await page.getByRole('button', {name:'Skip to estimate',exact:true}).click();
  await expect(page.getByTestId('basket-total')).toContainText('$1,545');
  await page.locator('.buyer-progress button').first().click();
  await page.getByTestId('plan-comparison-details').locator('summary').click();
  const table = await page.locator('.comparison-desktop').boundingBox();
  expect(table!.width).toBe(1440);
  expect(table!.x).toBe(240);
});

for (const path of ['/demo','/get-started']) {
  test(`Back from ${path} restores the reviewed plan and amount`, async ({page}) => {
    const intent = {...base, corePackage:'core_margin' as const, billingCycle:'annual_upfront' as const};
    await page.route(`**${path}?*`, route => route.fulfill({contentType:'text/html', body:'<h1>Destination</h1>'}));
    await page.goto(`/simulator/?cfg=${encodePricingIntent(intent)}`);
    await expect(page.getByTestId('basket-total')).toHaveText('$1,883.20/mo');
    await page.locator(`main a[href*="${path}?"]`).first().click();
    await expect(page.getByRole('heading',{name:'Destination'})).toBeVisible();
    expect(new URL(page.url()).searchParams.get('cfg')).toBe(encodePricingIntent(intent));
    await page.goBack();
    await expect(page.getByRole('heading',{name:'Review your estimate'})).toBeVisible();
    await expect(page.getByTestId('basket-total')).toHaveText('$1,883.20/mo');
  });
}

for (const width of [390, 1440]) {
  test(`guided hotel quote carries real costs, scope and discounts through all four steps at ${width}px`, async ({page}) => {
    await page.setViewportSize({width, height:900});
    await page.goto('/');
    const id = (name:string) => page.getByTestId(name);
    const next = page.locator('.step-actions .pricing-primary');
    const progress = page.locator('.buyer-progress [aria-current="step"]');
    await id('location-count').fill('3');
    await id('pricing-tab-both').click();
    if (width < 640) await id('mobile-core-plan').selectOption('core_growth');
    else await id('select-core_growth').click();
    await page.locator('.estimate .pricing-primary').click();
    await expect(progress).toContainText('Refine your needs');
    await id('business-model-hotel_fb').click();
    await expect(id('model-delta-hotel_fb')).toHaveText('+$565/mo');
    await page.locator('.watchtower-options input').nth(1).check();
    await page.locator('#buyer-employees').fill('72');
    await page.locator('#payroll-country').selectOption('AE');
    await id('commitment-details').locator('summary').click();
    await id('payment-term-annual_upfront').click();
    await expect(id('basket-total')).toHaveText('$3,585.92/mo');
    await next.click();
    await expect(progress).toContainText('Compare costs');
    await page.locator('#current-spend').fill('3600');
    await expect(id('spend-difference')).toHaveText('-$14.08/mo');
    await expect(id('roi-workspace')).toBeVisible();
    await next.click();
    await expect(progress).toContainText('Review your estimate');
    await expect(id('basket-total')).toHaveText('$3,585.92/mo');
    for (const part of ['Hotel F&B','Event & Calendar Signals','$36','$43,031.04','$7,500','United Arab Emirates']) {
      await expect(page.locator('.basket-summary')).toContainText(part);
    }
    for (const path of ['/demo','/get-started']) {
      const link = await page.locator(`main a[href*="${path}?"]`).first().getAttribute('href');
      const cfg = new URL(link!).searchParams.get('cfg')!;
      expect(decodePricingIntent(cfg)).toMatchObject({locations:3,employees:72,payrollCountry:'AE',operatingModels:['hotel_fb'],addOns:['concept_hotel_fb'],watchtowerModules:['events'],billingCycle:'annual_upfront'});
    }
    await page.getByRole('button',{name:'Back',exact:true}).click();
    await expect(page.locator('#current-spend')).toHaveValue('3600');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('Crew compares actual expenses without inventing Core returns',async ({page})=>{
  await page.goto('/');
  await page.getByTestId('pricing-tab-crew').click();
  await page.getByTestId('location-count').fill('3');
  await page.locator('.estimate .pricing-primary').click();
  await page.locator('#buyer-employees').fill('65');
  await page.locator('.step-actions .pricing-primary').click();
  await page.locator('#current-spend').fill('500');
  await expect(page.getByTestId('spend-difference')).toHaveText('+$212/mo');
  await expect(page.getByTestId('roi-workspace')).toHaveCount(0);
  await page.locator('.step-actions .pricing-primary').click();
  await expect(page.getByTestId('basket-total')).toHaveText('$712/mo');
});
