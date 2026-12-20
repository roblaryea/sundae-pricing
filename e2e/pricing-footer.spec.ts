import { expect, test } from '@playwright/test';
import { brandClauses } from '../src/lib/brandSignature';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sundae_cookie_consent', 'declined'));
  await page.route('**/api/pricing/catalog/active*', route => route.fulfill({
    path: '__tests__/fixtures/published-policy-20261010.json', contentType: 'application/json',
  }));
});

for (const path of ['/', '/simulator']) {
  test('stacked footer signature and navigation on ' + path, async ({ page }) => {
    await page.goto(path);
    const footer = page.locator('footer.pricing-footer');
    const signature = footer.locator('.footer-signature p');
    await expect(footer.locator('h3:visible')).toHaveCount(6);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 850 });
      expect(await signature.innerText()).toBe('Connected Operations.\nInformed Decisions.\nRecovered Profit.');
      await expect(signature.locator('em')).toHaveCSS('font-style', 'italic');
      expect(await signature.evaluate(p => Math.round(p.clientHeight / parseFloat(getComputedStyle(p).lineHeight)))).toBe(3);
    }
    const toggle = footer.getByRole('button', { name: 'Sundae Core' });
    const link = footer.getByRole('link', { name: 'Watchtower' });
    await expect(link).toBeHidden();
    await toggle.click();
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', 'https://sundae.io/product/watchtower');
    await toggle.click();
    await expect(link).toBeHidden();
    for (const [locale, lines] of Object.entries(brandClauses)) {
      await footer.locator('select').selectOption(locale);
      await expect(signature.locator('span, em')).toHaveText([...lines]);
      expect(await footer.evaluate(f => f.scrollWidth)).toBeLessThanOrEqual(320);
    }
  });
}
