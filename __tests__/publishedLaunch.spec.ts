import { expect, it } from 'vitest';
import fixture from './fixtures/published-policy-20261010.json';
import draft from '../src/data/launchReview.json';
import { applyLiveCatalogValues, type LiveCatalogResponse } from '../src/data/livePricing';
import { launchSetup, resolveOffer, reviewing } from '../src/lib/launchReview';
import { corePackages } from '../src/data/pricing';

const source = fixture as unknown as LiveCatalogResponse;
it('uses draft rates only on the exact preview source, yielding to the next Admin publication', () => {
  expect(resolveOffer(source, false).policy).toBeNull();
  expect(resolveOffer(source, true).policy?.coreSetup.foundation).toBe(495);
  const next = structuredClone(source);
  next.version!.id = 'next';
  next.tiers![0].locationBands![0][1] = 777;
  next.tiers![0].firstUnitPrice = 777;
  expect(resolveOffer(next, true).policy).toBeNull();
  const offer = structuredClone(draft.policyExtensionRequired);
  offer.coreSetup.foundation = 325;
  next.version!.commercialPolicy = {launchOffer: offer};
  applyLiveCatalogValues(next);
  expect(reviewing).toBe(true);
  expect(launchSetup('core_foundation', null, 1)?.signing).toBe(325);
  expect(corePackages.core_foundation.firstUnitPrice).toBe(777);
  offer.coreSetup.foundation = -1;
  expect(() => applyLiveCatalogValues(next)).toThrow(/launch policy/);
  applyLiveCatalogValues(source);
  expect(reviewing).toBe(false);
  expect(corePackages.core_foundation.firstUnitPrice).toBe(1195);
});

import { launchCopy } from '../src/lib/launchCopy';
import { supportedLocales } from '../src/lib/locales';
import { calculateBasketQuote } from '../src/lib/basketQuote';
import { reviewCatalog } from '../src/lib/launchReview';

it('reflects separate Admin shares of list price across languages and checkout', () => {
  const next = reviewCatalog(source);
  const launchOffer = {...structuredClone(draft.policyExtensionRequired),
    launchEligibleAddonPercentOfList: 45, launchExtraSitePercentOfList: 35};
  next.version!.commercialPolicy = {launchOffer};
  try {
    applyLiveCatalogValues(next);
    for (const locale of supportedLocales) {
      const rate = new Intl.NumberFormat(locale,{style:'percent'});
      const {offer} = launchCopy(locale);
      expect(offer).toContain(rate.format(0.45));
      expect(offer).toContain(rate.format(0.35));
    }
    const q = calculateBasketQuote({v:2,layer:'core',corePackage:'core_growth',crewSkus:[],
      locations:1,addOns:[],watchtowerModules:['events'],billingCycle:'monthly',employees:15,
      operatingModels:[],payrollCountry:'',crossIntelligence:'none'});
    expect(q.launch?.monthly).toBe(80.55);
    launchOffer.launchEligibleAddonPercentOfList = 101;
    expect(()=>applyLiveCatalogValues(next)).toThrow(/launch policy/);
    expect(launchCopy('en').offer).toContain('45%');
  } finally { applyLiveCatalogValues(source); }
});
it('updates the launch, paid start, total and upfront charge from a published term',()=>{
  const next=reviewCatalog(source);
  const launchOffer={...structuredClone(draft.policyExtensionRequired),launchCalendarMonths:2,paidCalendarMonths:6};
  next.version!.commercialPolicy={launchOffer};
  try {
    applyLiveCatalogValues(next);
    for(const locale of supportedLocales){
      const n=new Intl.NumberFormat(locale);
      const t=launchCopy(locale);
      expect(t.months,locale).toContain(n.format(2));
      expect(t.startLabel,locale).toContain(n.format(3));
      expect(t.rollout,locale).toContain(n.format(3));
      expect(t.monthly,locale).toContain(n.format(6));
      expect(t.total,locale).toContain(n.format(8));
    }
    const q=calculateBasketQuote({v:2,layer:'core',corePackage:'core_growth',crewSkus:[],
      locations:1,addOns:[],watchtowerModules:['events'],billingCycle:'annual_upfront',employees:15,
      operatingModels:[],payrollCountry:'',crossIntelligence:'none'});
    expect(q.paymentAmount).toBeCloseTo(q.monthly*6);
    expect(q.launch?.total).toBeCloseTo(q.paymentAmount+q.launch!.signing+2*q.launch!.monthly);
    launchOffer.paidCalendarMonths=5;
    expect(()=>applyLiveCatalogValues(next)).toThrow();
  } finally {applyLiveCatalogValues(source);}
});
