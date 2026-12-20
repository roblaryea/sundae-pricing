import type { Page } from '@playwright/test';

export async function chooseLanguage(page: Page, locale: string) {
  const visible = page.locator('header select[aria-label]:visible');
  if (await visible.count() === 0) await page.locator('button[aria-controls="pricing-site-menu"]').click();
  await visible.selectOption(locale);
  if (await page.locator('#pricing-site-menu').isVisible()) await page.keyboard.press('Escape');
}
