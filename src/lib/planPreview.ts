import { recommendedConceptSkus, type OperatingModelId } from './discoveryEngine';
import type { PricingIntent } from './pricingIntent';
import { calculateBasketQuote } from './basketQuote';
import { corePackages, packageAllowsWatchtower, type CorePackageId } from '../data/pricing';

/** Preview a package change with the same eligibility rules as setCorePackage.
 * Never write to the store when browsing a comparison. */
export function previewCorePlan(config: PricingIntent, corePackage: CorePackageId) {
  return calculateBasketQuote({
    ...config, corePackage,
    addOns: corePackages[corePackage].includesForesight
      ? config.addOns.filter(id => id !== 'foresight_action') : config.addOns,
    watchtowerModules: packageAllowsWatchtower(corePackage) ? config.watchtowerModules : [],
  });
}

export function toggleModel(models: OperatingModelId[], id: OperatingModelId): OperatingModelId[] {
  if (models.includes(id)) return models.filter(model => model !== id);
  const other = id === 'single_brand' ? 'multi_brand' : id === 'multi_brand' ? 'single_brand' : null;
  return [...models.filter(model => model !== other), id];
}

/** Simulate the change using the full basket. An imported extension already
 * paid for has zero incremental cost. Differentiate this from a scoped quote. */
export function modelChange(config: PricingIntent, monthly: number, id: OperatingModelId) {
  if (config.layer === 'crew' || !recommendedConceptSkus([id]).length) return null;
  const operatingModels = toggleModel(config.operatingModels, id);
  const previous = recommendedConceptSkus(config.operatingModels);
  const required = recommendedConceptSkus(operatingModels);
  const retained = config.addOns.filter(addOn => addOn === 'foresight_action' || !previous.includes(addOn));
  const updated = calculateBasketQuote({ ...config, operatingModels, addOns: [...new Set([...retained, ...required])] });
  return updated.enterprise || updated.needsCrewSelection ? null : Math.round((updated.monthly - monthly) * 100) / 100;
}
