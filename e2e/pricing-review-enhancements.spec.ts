import { chooseLanguage } from './language';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
const fixture = JSON.parse(readFileSync(new URL('../__tests__/fixtures/published-policy-20261010.json', import.meta.url), 'utf8'));
import { encodePricingIntent, type PricingIntent } from '../src/lib/pricingIntent';
import { supportedLocales } from '../src/lib/locales';
import { buyerReviewCopy, fillBuyerReviewCopy } from '../src/lib/buyerReviewCopy';
import { SELF_SERVE_EMPLOYEE_LIMIT } from '../src/lib/pricingIntent';

const base: PricingIntent = { v:2, layer:'core', corePackage:'core_foundation', locations:120, addOns:[], watchtowerModules:[], crewSkus:[], crossIntelligence:'none', billingCycle:'monthly', operatingModels:[], employees:null, payrollCountry:'' };
test.beforeEach(async ({page}) => {
  await page.route('**/api/pricing/catalog/active*', route => route.fulfill({json:fixture}));
  await page.addInitScript(() => localStorage.setItem('sundae_cookie_consent','declined'));
});

test('overview average follows the exact basket while cards match and explain the applied discount', async ({page}) => {
  await page.goto('/'); await page.getByTestId('location-count').fill('1');
  await page.getByTestId('location-count').fill('120');
  const card = page.getByTestId('card-core_foundation');
  await expect(card.locator('.average-price-amount')).toHaveText('$127.42');
  await expect(card.locator('.plan-total')).toContainText('$15,290.25/mo');
  await expect(card).toContainText('Includes 5% volume discount');
  await expect(page.getByTestId('decision-total')).toHaveText('$15,290.25/mo');
  await expect(page.getByTestId('decision-average')).toContainText('Average $127.42 per location / month');
  const averageSize=await page.getByTestId('decision-average').locator('strong').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  const totalSize=await page.getByTestId('decision-total').evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  expect(totalSize).toBeGreaterThan(averageSize);
  await page.getByRole('button',{name:'Continue to customise',exact:true}).click();
  await page.getByTestId('business-model-franchise').click();
  const extension=page.locator('.extension-toggle').filter({hasText:'Franchise'});
  await expect(extension).toContainText('+$6,431.50/mo');
  await expect(extension).toContainText('Includes 5% volume discount');
  await expect(extension.getByRole('checkbox')).toBeChecked();
  await expect(extension.getByRole('checkbox')).toBeDisabled();
  await expect(page.getByTestId('basket-total')).toHaveText('$21,721.75/mo');
  await page.getByTestId('commitment-details').locator('summary').click();
  await page.getByRole('button',{name:'Annual · paid upfront −12%',exact:true}).click();
  await expect(extension).toContainText('+$5,957.60/mo');
  await expect(extension).toContainText('Includes 12% subscription discount');
});

test('unavailable Starter has no price and setup guidance follows the selected Crew plan', async ({page}) => {
  await page.goto('/'); await page.getByTestId('location-count').fill('120');
  await page.getByTestId('pricing-tab-crew').click();
  const starter=page.getByTestId('card-lite');
  await expect(page.getByTestId('preset-lite')).toBeDisabled();
  await expect(starter).toContainText('Not available above 5 locations');
  await expect(starter.locator('.plan-price')).toHaveCount(0);
  await expect(page.getByTestId('setup-guide')).toContainText('One-time setup:');
  await expect(page.getByTestId('setup-guide')).toContainText('One-time setup:');
  await expect(page.getByTestId('setup-guide')).toContainText('One-time setup:');
  await expect(page.getByTestId('card-operating_suite')).toContainText('Add employee count');
  await page.getByRole('button',{name:'Add employee count to complete your estimate',exact:true}).click();
  await page.getByLabel('Unique employees across your locations').fill('2405');
  await expect(page.getByTestId('step-region')).toContainText('Additional employees');
  await page.locator('.buyer-progress').getByRole('button',{name:/Choose your plan/}).click();
  await expect(page.getByTestId('card-operating_suite')).not.toContainText('Add employee count');
});

test('setup guidance follows the selected pricing rail', async ({page}) => {
  await page.goto('/'); await page.getByTestId('location-count').fill('1');
  await expect(page.getByTestId('setup-guide')).toContainText('One-time setup:');
  await expect(page.getByTestId('setup-guide')).not.toContainText('Crew Starter');
  await page.getByTestId('pricing-tab-both').click();
  await expect(page.getByTestId('setup-guide')).toContainText('One-time setup:');
  await expect(page.getByTestId('setup-guide')).not.toContainText('Crew Starter');
  await page.getByTestId('pricing-tab-crew').click();
  await page.getByTestId('preset-operating_suite').click();
  await expect(page.getByTestId('setup-guide')).toContainText('One-time setup:');
  await expect(page.getByTestId('setup-guide')).not.toContainText('Crew Starter self-service setup');
});

test('combined product summaries follow the active button while retaining both selections', async ({page}) => {
  await page.goto('/'); await page.getByTestId('location-count').fill('3');
  await page.getByTestId('pricing-tab-both').click();
  await page.getByTestId('select-core_margin').click();
  await expect(page.locator('.plan-grid')).toHaveCount(1);
  await expect(page.getByTestId('selected-plan-summary')).toContainText('Selected · Sundae Core');
  await expect(page.getByTestId('selected-plan-summary')).toContainText('Core Margin');
  await expect(page.getByTestId('selected-plan-average')).toContainText('$713.33');
  await expect(page.getByTestId('selected-plan-summary')).toContainText('Core · Monthly total $2,140/mo');
  await expect(page.getByTestId('decision-total')).toHaveText('$2,837/mo');
  await page.getByTestId('edit-crew-plan').click();
  await expect(page.locator('.plan-grid')).toHaveCount(1);
  await expect(page.getByTestId('selected-plan-summary')).toContainText('Selected · Sundae Crew');
  await expect(page.getByTestId('selected-plan-summary')).toContainText('Crew Operating');
  await expect(page.getByTestId('selected-plan-average')).toContainText('$232.33');
  await expect(page.getByTestId('selected-plan-summary')).toContainText('Crew · Monthly total $697/mo');
  await expect(page.getByTestId('decision-total')).toHaveText('$2,837/mo');
  await page.getByTestId('preset-schedule_time').click();
  await page.getByTestId('edit-core-plan').click();
  await expect(page.getByTestId('select-core_margin')).toHaveAttribute('aria-pressed','true');
  await expect(page.getByTestId('selected-plan-summary')).toContainText('Core Margin');
  await expect(page.getByTestId('selected-plan-average')).toContainText('$713.33');
  await page.getByTestId('edit-crew-plan').click();
  await expect(page.getByTestId('preset-schedule_time')).toHaveAttribute('aria-pressed','true');
  await expect(page.getByTestId('selected-plan-summary')).toContainText('Schedule & Time');
  await expect(page.getByTestId('selected-plan-average')).toContainText('$115.67');
  await page.getByTestId('edit-core-plan').click();
  await expect(page.getByTestId('decision-total')).toHaveText('$2,487/mo');
  await expect(page.getByTestId('card-core_margin')).toContainText('Everything in Foundation, plus');
  await expect(page.getByTestId('card-core_performance')).toContainText('Everything in Margin and Growth, plus');
});

for (const [width,theme,locale] of [[1440,'dark','en'],[1440,'light','en'],[390,'dark','en'],[390,'light','en'],[320,'dark','ar']] as const) {
  test(`selected product prices follow every Core and Crew choice at ${width}px ${theme} ${locale}`, async ({page}) => {
    await page.setViewportSize({width,height:width===320?740:1000});
    await page.addInitScript(theme => {localStorage.setItem('sundae-theme',theme);document.cookie=`sundae_theme=${theme}; Path=/`;},theme);
    await page.goto(`/?lang=${locale}`);
    await page.getByTestId('location-count').fill('3');
    await page.getByTestId('pricing-tab-both').click();
    const summary=page.getByTestId('selected-plan-summary');
    for (const [id,total] of [['foundation','1,545'],['margin','2,140'],['growth','2,445'],['performance','3,798']]) {
      if(width<640) await page.getByTestId('mobile-core-plan').selectOption(`core_${id}`);
      else await page.getByTestId(`select-core_${id}`).click();
      await expect(summary).toHaveAttribute('data-product','core');
      await expect(summary).toContainText('Sundae Core');
      await expect(summary.locator('.plan-total')).toContainText(total);
    }
    const combinedBefore=await page.getByTestId('decision-total').innerText();
    await page.getByTestId('edit-crew-plan').click();
    await expect(summary).toContainText('Sundae Crew');
    await expect(summary.locator('.plan-total')).toContainText('697');
    await expect(page.getByTestId('decision-total')).toHaveText(combinedBefore);
    for (const [id,total] of [['lite','137'],['schedule_time','347'],['operating_suite','697'],['complete_suite','957']]) {
      if(width<640) await page.getByTestId('mobile-crew-plan').selectOption(id);
      else await page.getByTestId(`preset-${id}`).click();
      await expect(summary).toHaveAttribute('data-product','crew');
      await expect(summary.locator('.plan-total')).toContainText(total);
    }
    await page.getByTestId('edit-core-plan').click();
    await expect(summary.locator('.plan-total')).toContainText('3,798');
    await expect(page.getByTestId('decision-total')).toContainText('4,755');
    await expect(page.locator('.decision-total-row > small')).toContainText('Core + Crew');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await summary.scrollIntoViewIfNeeded();
    await page.screenshot({path:`output/playwright/selection-scope/core-${width}-${theme}-${locale}.png`});
    await page.getByTestId('edit-crew-plan').click();
    await summary.scrollIntoViewIfNeeded();
    await page.screenshot({path:`output/playwright/selection-scope/crew-${width}-${theme}-${locale}.png`});
  });
}

test('selected product summary retains imported extras, discounts and custom workforce scope', async ({page}) => {
  const cfg:PricingIntent={...base,locations:3,layer:'both',corePackage:'core_growth',addOns:['concept_franchise'],operatingModels:['franchise'],watchtowerModules:['bundle'],billingCycle:'annual_upfront',crewSkus:['crew_operations','crew_scheduling','crew_payroll'],employees:65,payrollCountry:'US'};
  const totals:Record<string,string>={};
  for (const layer of ['core','crew','both'] as const) {
    const productCfg=layer==='crew'?{...cfg,layer,addOns:[],watchtowerModules:[],operatingModels:[]}:{...cfg,layer};
    await page.goto(`/simulator?cfg=${encodePricingIntent(productCfg)}`);
    await expect(page.getByTestId('basket-total')).toBeVisible();
    totals[layer]=await page.getByTestId('basket-total').innerText();
  }
  await page.locator('.buyer-progress button').first().click();
  const summary=page.getByTestId('selected-plan-summary');
  await expect(summary.locator('.plan-total')).toContainText(totals.core);
  await expect(page.getByTestId('select-core_growth')).toHaveAttribute('aria-pressed','true');
  await page.getByTestId('edit-crew-plan').click();
  await expect(summary.locator('.plan-total')).toContainText(totals.crew);
  await expect(summary).toContainText('Crew Operating');
  await expect(page.getByTestId('basket-total')).toHaveCount(0);
  await page.locator('.buyer-progress button').last().click();
  await expect(page.getByTestId('basket-total')).toHaveText(totals.both);
  await expect(page.getByTestId('step-region')).toContainText('Watchtower');
  await expect(page.getByTestId('step-region')).toContainText('Franchise');
});

test('mobile keeps plan descriptions and a complete non-scrolling comparison', async ({page}) => {
  await page.setViewportSize({width:390,height:844}); await page.goto('/'); await page.getByTestId('location-count').fill('1');
  await expect(page.locator('.plan-card:visible')).toHaveCount(1);
  await expect(page.locator('.plan-purpose:visible')).toContainText('See your profit');
  await page.getByTestId('mobile-core-plan').selectOption('core_performance');
  await expect(page.locator('.plan-purpose:visible')).toContainText('forecasting included');
  await page.getByTestId('plan-comparison-details').locator('summary').click();
  await page.getByTestId('comparison-plan').selectOption('core_performance');
  await expect(page.locator('.comparison-mobile')).toContainText('Purchasing and suppliers');
  await expect(page.locator('.comparison-mobile')).toContainText('Guest CRM Intelligence');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('supported locales retain prices, localized notices and a usable mobile viewport', async ({page}) => {
  await page.setViewportSize({width:390,height:844}); await page.goto('/'); await page.getByTestId('location-count').fill('1');
  await page.getByTestId('location-count').fill('120');
  for (const locale of supportedLocales) {
    await chooseLanguage(page, locale);
    await expect(page.locator('.selection-memory')).toHaveText(buyerReviewCopy[locale].saved);
    await expect(page.locator('header select').first()).toHaveValue(locale);
    const browserAmount = await page.evaluate((value) => new Intl.NumberFormat(value.locale,{style:'currency',currency:'USD',maximumFractionDigits:2}).format(value.amount), { locale, amount: 15290.25 });
    await expect(page.getByTestId('decision-total')).toContainText(browserAmount);
    await expect(page.getByTestId('decision-average')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),locale).toBe(true);
    const names=await page.locator('header button').allTextContents();
    expect(names.join(' ')).toContain(buyerReviewCopy[locale].startOver);
  }
});

test('375px decision bar keeps both prices readable in order', async ({page}) => {
  await page.setViewportSize({width:375,height:812});
  await page.goto('/'); await page.getByTestId('location-count').fill('1');
  for (const locations of [8,120]) {
    await page.getByTestId('location-count').fill(String(locations));
    const total = page.getByTestId('decision-total');
    const average = page.getByTestId('decision-average');
    await expect(total).toBeVisible();
    await expect(average).toBeVisible();
    const totalBox = await total.boundingBox();
    const averageBox = await average.boundingBox();
    expect(totalBox && averageBox).toBeTruthy();
    expect(totalBox!.y + totalBox!.height).toBeLessThanOrEqual(averageBox!.y + 1);
    const totalSize = await total.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const averageSize = await average.locator('strong').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(totalSize).toBeGreaterThan(averageSize);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
});

test('Crew payroll uses a controlled country list and large workforces route to sales', async ({page}) => {
  await page.goto('/'); await page.getByTestId('location-count').fill('1');
  await page.getByTestId('pricing-tab-crew').click();
  await page.getByTestId('preset-operating_suite').click();
  await page.getByRole('button',{name:'Continue to customise',exact:true}).click();
  const country = page.getByLabel('Payroll country',{exact:true});
  await expect(country.locator('option[value="ZZ"]')).toHaveCount(0);
  await expect(country.locator('option').filter({hasText:'Australia'})).toContainText('availability to confirm');
  await country.selectOption('US');
  await page.getByLabel('Unique employees across your locations').fill('100001');
  await expect(page.getByText('Contact Sales',{exact:true}).first()).toBeVisible();
  await expect(page.getByText('For teams above 100,000 employees',{exact:false})).toBeVisible();
});

test('eligibility and workforce safety notices follow all 25 selected languages', async ({page}) => {
  await page.setViewportSize({width:375,height:812});
  await page.goto(`/simulator?cfg=${encodePricingIntent({...base,locations:3,layer:'both',corePackage:'core_margin',crewSkus:['crew_operations','crew_scheduling','crew_tna','crew_payroll'],employees:100001,payrollCountry:'AU'})}`);
  await page.locator('.buyer-progress').getByRole('button',{name:/Refine your needs/}).click();
  for (const locale of supportedLocales) {
    await chooseLanguage(page, locale);
    const copy = buyerReviewCopy[locale];
    await expect(page.locator('.availability-note')).toHaveText(copy.watchtowerAvailability);
    await expect(page.locator('#payroll-country option[value="AU"]')).toContainText(copy.payrollAvailability);
    const workforceCount = await page.evaluate((value) => new Intl.NumberFormat(value.locale).format(value.count), { locale, count: SELF_SERVE_EMPLOYEE_LIMIT });
    await expect(page.locator('.enterprise-panel')).toContainText(fillBuyerReviewCopy(copy.largeWorkforce,{count: workforceCount}));
    await expect(page.getByTestId('setup-guide')).toContainText('Core + Crew');
    await expect(page.getByTestId('setup-guide')).not.toContainText('{product}');
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth ? [] : Array.from(document.querySelectorAll('body *')).filter(el=>{
      const box=el.getBoundingClientRect(); return box.width>0 && (box.right>document.documentElement.clientWidth+1 || box.left< -1);
    }).filter(el=>el.textContent?.trim()).map(el=>({tag:el.tagName,class:el.className,text:el.textContent?.slice(0,80)})));
    expect(overflow,locale).toEqual([]);
  }
});

test('header customises the current plan and Start over removes remembered choices', async ({page}) => {
  await page.goto(`/simulator?cfg=${encodePricingIntent({...base,locations:3,corePackage:'core_growth',addOns:['concept_franchise'],operatingModels:['franchise']})}`);
  await expect(page.getByTestId('basket-total')).toContainText('$3,190');
  await page.getByRole('link',{name:'Pricing',exact:true}).first().click();
  await expect(page.locator('.selection-memory')).toContainText('saved in this browser');
  await page.getByRole('link',{name:'Continue to customise',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Refine your needs',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Skip to estimate',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Review your estimate',exact:true})).toBeVisible();
  await expect(page.getByTestId('basket-total')).toContainText('$3,190');
  await page.getByRole('button',{name:'Start over',exact:true}).click();
  await expect(page.getByTestId('location-count')).toHaveValue('');
  await expect(page.getByTestId('decision-total')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('location-count')).toHaveValue('');
  await page.getByTestId('location-count').fill('1');
  await expect(page.getByTestId('decision-total')).toHaveText('$1,195/mo');
});

for (const plan of ['core_growth','core_performance'] as const) {
  test(`${plan} exposes and preserves Watchtower selections`, async ({page}) => {
    await page.goto(`/simulator?cfg=${encodePricingIntent({...base,locations:3,corePackage:plan})}`);
    await page.locator('.buyer-progress').getByRole('button',{name:/Refine your needs/}).click();
    await expect(page.locator('.optional-upgrades')).toBeVisible();
    await page.getByRole('checkbox',{name:/^Add market intelligence(?: |$)/}).check();
    await page.getByRole('button',{name:'Skip to estimate',exact:true}).click();
    await expect(page.getByTestId('step-region')).toContainText('Watchtower Bundle');
  });
}

for (const mobile of [false,true]) {
  test(`${mobile ? 'mobile' : 'desktop'} buyer controls have accessible names and pass axe`, async ({page}) => {
    if(mobile) await page.setViewportSize({width:390,height:844});
    await page.goto('/'); await page.getByTestId('location-count').fill('1'); await expect(page.getByTestId('decision-total')).toBeVisible();
    await page.getByTestId('pricing-tab-both').click();
    const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(results.violations).toEqual([]);
    await page.getByRole('button',{name:'Continue to customise',exact:true}).press('Enter');
    await expect(page.getByTestId('step-region')).toBeFocused();
    const refine=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
    expect(refine.violations).toEqual([]);
  });
}
