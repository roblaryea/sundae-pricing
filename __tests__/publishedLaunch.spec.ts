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
