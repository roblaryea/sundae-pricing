import { beforeAll, expect, it, vi } from 'vitest';
import fixture from './fixtures/published-policy-20261010.json';
import { applyLiveCatalogValues, type LiveCatalogResponse } from '../src/data/livePricing';
import { reviewCatalog, isReviewHost, launchSetup } from '../src/lib/launchReview';
import { calculateBasketQuote } from '../src/lib/basketQuote';
import type { PricingIntent } from '../src/lib/pricingIntent';

vi.mock('../src/lib/launchReview', async original => ({
  ...await original<typeof import('../src/lib/launchReview')>(), reviewing:true,
}));
const original = fixture as unknown as LiveCatalogResponse;
const base:PricingIntent = { v:2, layer:'core',corePackage:'core_foundation',crewSkus:[],locations:1,
  addOns:[],watchtowerModules:[],billingCycle:'monthly',employees:15,operatingModels:[],payrollCountry:'',crossIntelligence:'none'};
const price=(change:Partial<PricingIntent>)=>calculateBasketQuote({...base,...change});
beforeAll(()=>applyLiveCatalogValues(reviewCatalog(original)));
it('isolates the draft and rejects stale versions',()=>{
  expect(isReviewHost('pricing.sundae.io',true)).toBe(false);
  expect(isReviewHost('localhost')).toBe(false);
  expect(fixture.tiers[0].basePrice).toBe(1195);
  expect(()=>reviewCatalog({...original,version:undefined})).toThrow();
});
it('preserves the five-site totals and uses a full twelve paid months',()=>{
  expect(price({}).launch).toMatchObject({signing:495,monthly:0,total:7635,credits:8400});
  expect((['core_foundation','core_margin','core_growth','core_performance'] as const).map(corePackage=>
    price({corePackage,locations:5}).monthly)).toEqual([1895,2630,2965,4616]);
  expect(price({locations:250}).launch).toBeNull();
  expect(price({billingCycle:'two_year_upfront'}).launch).toBeNull();
});
it('uses one site fee, a standard block of ten and an approved block of twenty',()=>{
  const quote=price({locations:101,layer:'both',crewSkus:['crew_operations','crew_scheduling','crew_payroll','crew_tna']});
  expect(quote.launch).toMatchObject({initial:10,signing:3270,rollout:4550,fee:7820});
  expect(launchSetup(base.corePackage,quote.crew,101,20)).toMatchObject({initial:20,signing:4270,rollout:4050,fee:8320});
  expect(price({layer:'crew',crewSkus:['crew_lite'],locations:5}).launch?.fee).toBe(0);
});
it('discounts only the selected add-on in launch and never bills included Foresight',()=>{
  expect(price({corePackage:'core_growth',watchtowerModules:['events']}).launch).toMatchObject({monthly:89.5,total:15231.5});
  expect(price({corePackage:'core_performance',addOns:['foresight_action']}).launch?.monthly).toBe(0);
  expect(price({billingCycle:'annual_upfront'}).launch?.total).toBe(6778.2);
});
