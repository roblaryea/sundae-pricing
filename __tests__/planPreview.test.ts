import { beforeEach, describe, expect, it } from 'vitest';
import { applyLiveCatalogValues, type LiveCatalogResponse } from '../src/data/livePricing';
import { calculateBasketQuote } from '../src/lib/basketQuote';
import { modelChange, previewCorePlan, toggleModel } from '../src/lib/planPreview';
import type { PricingIntent } from '../src/lib/pricingIntent';
import published from './fixtures/published-policy-20261010.json';

const base: PricingIntent = {
  v:2, layer:'core', locations:5, corePackage:'core_margin', addOns:[], crewSkus:[],
  watchtowerModules:[], crossIntelligence:'none', billingCycle:'monthly',
  operatingModels:[], employees:null, payrollCountry:'',
};

beforeEach(() => applyLiveCatalogValues(structuredClone(published) as unknown as LiveCatalogResponse));

describe('pricing previews', () => {
  it('leaves the active plan and price untouched while comparing', () => {
    const before = structuredClone(base);
    const compared = previewCorePlan(base, 'core_growth');
    expect(compared.monthly).toBe(2965);
    expect(calculateBasketQuote(base).monthly).toBe(2630);
    expect(base).toEqual(before);
  });

  it('removes ineligible Watchtower and prevents duplicate forecasting charges', () => {
    const config: PricingIntent = {...base, corePackage:'core_growth', watchtowerModules:['bundle'], addOns:['foresight_action']};
    expect(previewCorePlan(config,'core_margin').monthly).toEqual(calculateBasketQuote({...base,addOns:['foresight_action']}).monthly);
    expect(previewCorePlan(config,'core_performance').monthly).toEqual(calculateBasketQuote({...config,corePackage:'core_performance',addOns:[]}).monthly);
    expect(config.watchtowerModules).toEqual(['bundle']);
    expect(config.addOns).toEqual(['foresight_action']);
  });

  it('prices the incremental change for all locations and its exact reverse', () => {
    const withHotel: PricingIntent = {...base, operatingModels:['hotel_fb'], addOns:['concept_hotel_fb']};
    expect(modelChange(base,calculateBasketQuote(base).monthly,'hotel_fb')).toBe(735);
    expect(modelChange(withHotel,calculateBasketQuote(withHotel).monthly,'hotel_fb')).toBe(-735);
    const imported: PricingIntent = {...withHotel,operatingModels:[]};
    expect(modelChange(imported,calculateBasketQuote(imported).monthly,'hotel_fb')).toBe(0);
  });

  it('includes payment terms, workforce and saved extensions without mutating them', () => {
    const both: PricingIntent = {...base, layer:'both', crewSkus:['crew_scheduling'], employees:275,
      addOns:['foresight_action'], billingCycle:'annual_upfront'};
    const total = calculateBasketQuote(both).monthly;
    const expected = calculateBasketQuote({...both, addOns:['foresight_action','concept_hotel_fb']}).monthly;
    expect(modelChange(both,total,'hotel_fb')).toBeCloseTo(expected-total,2);
    expect(modelChange(both,total,'single_brand')).toBeNull();
    expect(toggleModel(['multi_brand','hotel_fb'],'single_brand')).toEqual(['hotel_fb','single_brand']);
  });

  it('keeps out-of-scope and incomplete quotes unpriced', () => {
    expect(modelChange({...base,layer:'crew'},0,'hotel_fb')).toBeNull();
    expect(modelChange({...base,layer:'both',crewSkus:[]},0,'hotel_fb')).toBeNull();
    expect(modelChange({...base,locations:10000},0,'hotel_fb')).toBeNull();
  });
});
