import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { PricingHero, PricingPending } from '../src/components/Pricing/PricingPending';
import { LocaleProvider } from '../src/contexts/LocaleContext';
import { brandSignature } from '../src/lib/brandSignature';
import { getBuyerCopy } from '../src/lib/buyerCopy';
import { supportedLocales, type PricingLocale } from '../src/lib/locales';
import { PricingOverview } from '../src/pages/PricingOverview';

function render(locale: PricingLocale, page: React.ReactNode) {
  return renderToStaticMarkup(createElement(MemoryRouter, null,
    createElement(LocaleProvider, { initialLocale: locale, children: page })));
}

describe('pricing introduction', () => {
  it('keeps the approved proposition and gives instructions beside the location field', () => {
    const overview = render('en', createElement(PricingOverview));
    expect(overview).toContain('Connected Operations. Informed Decisions. Recovered Profit.');
    expect(overview).toContain('<h1>Pricing that fits your business.</h1>');
    expect(overview).toContain('Choose what you need. See your price. Refine when you’re ready.');
    expect(overview).toContain('How many locations?');
    expect(overview).toContain('Enter locations for an instant estimate. No contact details needed.');
  });

  it.each(supportedLocales)('keeps the localized signature and opening while prices load in %s', locale => {
    const hero = render(locale, createElement(PricingHero));
    const pending = render(locale, createElement(PricingPending, { status: '…' }));
    expect(hero).toContain(renderToStaticMarkup(createElement('p',
      { className: 'pricing-brand-signature' }, brandSignature[locale])));
    expect(hero).toContain(renderToStaticMarkup(createElement('p', null, getBuyerCopy(locale).subtitle)));
    expect(pending).toContain(hero);
  });
});
