import draft from '../data/launchReview.json';
import type { LiveCatalogResponse } from '../data/livePricing';
import type { CrewQuote } from './crewPricing';

// Only the agreed review alias or an explicitly enabled loopback dev build.
// Never accept a URL flag, saved quote or customer input as a price authority.
export function isReviewHost(host: string, local = false) {
  return host === 'sundae-pricing-git-codex-resta-87ef6c-sundaes-projects-afd45f7e.vercel.app'
    || (local && ['localhost', '127.0.0.1'].includes(host));
}
export const reviewing = typeof window !== 'undefined' && isReviewHost(window.location.hostname,
  import.meta.env?.DEV && import.meta.env?.VITE_LAUNCH_REVIEW === 'true');
export const terms = draft.policyExtensionRequired;

export function reviewCatalog(source: LiveCatalogResponse) {
  if (source.version?.id !== draft.sourceId || source.version.versionName !== draft.sourceVersion)
    throw new Error('Refresh the review against the new published version.');
  const result = structuredClone(source);
  for (const [path, patch] of Object.entries(draft.catalogChanges)) {
    const [group, key] = path.split('/');
    const row = result[group as 'tiers'|'modules'|'watchtower'|'addons']?.find(r => r.id === key);
    if (!row) throw new Error('Missing review item ' + path);
    if ('pricing_by_tier' in patch) {
      row.pricingByTier = { ...row.pricingByTier, ...patch.pricing_by_tier };
    } else {
      if (patch.locationBands) {
        row.locationBands = patch.locationBands as [number,number][];
        row.firstUnitPrice = patch.basePrice;
      }
      if (group === 'modules') row.orgLicense = patch.basePrice;
      else row.basePrice = patch.basePrice;
      row.perLocationPrice = patch.perLocationPrice;
    }
  }
  return result;
}

export function launchSetup(coreId: string | null, crew: CrewQuote | null, count: number, limit = terms.standardSites) {
  const coreRates: Record<string,number> = terms.coreSetup;
  const crewRates: Record<string,number> = terms.crewSetup;
  const coreFee = coreId ? coreRates[coreId.replace(/^core_/,'')] : 0;
  const ids = new Set(crew?.selectedSkus);
  if (ids.has('crew_operations')) ids.delete('crew_scheduling');
  const key = crew?.detectedBundleId ?? [...ids].sort().join('+');
  const crewFee = crew ? crewRates[key] : 0;
  if (coreFee == null || crewFee == null) return null;
  const step = terms.roundCombinedUpToUSD;
  const base = coreFee && crewFee
    ? Math.ceil((Math.max(coreFee,crewFee) + Math.min(coreFee,crewFee)*terms.secondPackagePercent/100)/step)*step
    : coreFee + crewFee;
  const initial = Math.min(count,limit);
  const signing = base + (base ? (initial-1)*terms.additionalSiteWithinLaunchUSD : 0);
  const rollout = base ? (count-initial)*terms.replicatedSiteAfterLaunchScopeUSD : 0;
  return { initial, signing, rollout, fee: signing+rollout };
}
