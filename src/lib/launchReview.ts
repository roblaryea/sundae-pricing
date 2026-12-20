import draft from '../data/launchReview.json';
import type { LiveCatalogResponse } from '../data/livePricing';
import type { CrewQuote } from './crewPricing';

// Only the agreed review alias or an explicitly enabled loopback dev build.
// Never accept a URL flag, saved quote or customer input as a price authority.
export function isReviewHost(host: string, local = false) {
  return host === 'sundae-pricing-git-codex-resta-87ef6c-sundaes-projects-afd45f7e.vercel.app'
    || (local && ['localhost', '127.0.0.1'].includes(host));
}
const previewHost = typeof window !== 'undefined' && isReviewHost(window.location.hostname,
  import.meta.env?.DEV && import.meta.env?.VITE_LAUNCH_REVIEW === 'true');
type Terms = typeof draft.policyExtensionRequired;
export let reviewing = false;
export let terms = draft.policyExtensionRequired;

// Validate before changing any live values. The translated offer
// describes a specific billing model. Reject contradictory terms rather than
// advertising a benefit which the published version cannot deliver.
export function resolveOffer(source: LiveCatalogResponse, preview = previewHost) {
  const version = source.version;
  const offer = version?.commercialPolicy?.launchOffer;
  if (offer === undefined && preview && version?.id === draft.sourceId && version.versionName === draft.sourceVersion) {
    return { data: reviewCatalog(source), policy: draft.policyExtensionRequired };
  }
  if (offer == null) return { data: source, policy: null };
  const schema = draft.policyExtensionRequired;
  const money = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e7;
  const rates = (v: Record<string,number>, keys: object) => v && Object.keys(keys).every(k => money(v[k]));
  if (!rates(offer.coreSetup, schema.coreSetup) || !rates(offer.crewSetup, schema.crewSetup) ||
    offer.crewSetup.crew_lite !== 0 || !money(offer.additionalSiteWithinLaunchUSD) ||
    !money(offer.replicatedSiteAfterLaunchScopeUSD) || !money(offer.secondPackagePercent) ||
    offer.secondPackagePercent > 100 || !money(offer.roundCombinedUpToUSD) || offer.roundCombinedUpToUSD < 0.01 ||
    !money(offer.launchCreditGrantPercent) || offer.launchCreditGrantPercent > 100 ||
    !Number.isSafeInteger(offer.standardSites) || !Number.isSafeInteger(offer.approvedMaxSites) ||
    offer.standardSites < 1 || offer.approvedMaxSites < offer.standardSites ||
    !Number.isSafeInteger(offer.launchCalendarMonths) || offer.launchCalendarMonths < 1 || offer.launchCalendarMonths > 12 ||
    !Number.isSafeInteger(offer.paidCalendarMonths) || offer.paidCalendarMonths < 3 || offer.paidCalendarMonths > 36 || offer.paidCalendarMonths % 3 !== 0 ||
    ![offer.launchEligibleAddonPercentOfList, offer.launchExtraSitePercentOfList].every(
      n => money(n) && n <= 100 && Math.abs(Math.round(n * 100) - n * 100) < 1e-6) ||
    offer.launchRollover !== false || offer.paidCreditPacksDiscount !== 0 ||
    !Array.isArray(offer.eligibleLaunchOptions) || !schema.eligibleLaunchOptions.every(k=>offer.eligibleLaunchOptions.includes(k)))
    throw new Error('Invalid published launch policy');
  return {data:source, policy:structuredClone(offer)};
}

export function activateOffer(policy: Terms | null) {
  reviewing = policy !== null;
  terms = policy ?? draft.policyExtensionRequired;
}

export function reviewCatalog(source: LiveCatalogResponse) {
  if (source.version?.id !== draft.sourceId || source.version.versionName !== draft.sourceVersion)
    throw new Error('Refresh the review against the new published version.');
  const result = structuredClone(source);
  for (const [path, patch] of Object.entries(draft.catalogChanges)) {
    const [group, key] = path.split('/');
    const row = result[group as 'tiers'|'modules'|'watchtower'|'addons']?.find(r => r.id === key);
    if (!row) throw new Error('Missing review item ' + path);
    if ('pricing_by_tier' in patch) {
      for (const [tier, value] of Object.entries(patch.oldCoreRates))
        if (row.pricingByTier?.[tier] !== value) throw new Error('Changed review rate: ' + path);
      row.pricingByTier = { ...row.pricingByTier, ...patch.pricing_by_tier };
    } else {
      if ((group === 'modules' ? row.orgLicense : row.basePrice) !== patch.old)
        throw new Error('Changed review rate: ' + path);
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
