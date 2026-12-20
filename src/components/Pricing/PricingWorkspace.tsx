import { reviewing } from '../../lib/launchReview';
import { launchRows, launchCopy } from '../../lib/launchCopy';
import { CostComparison } from './CostComparison';
import { PLAN, CUSTOMISE } from '../../lib/estimateJourney';
import { Footprint, SelectedPlan } from './Estimate';
import { modelChange, previewCorePlan, toggleModel } from '../../lib/planPreview';
import { getEstimatePrintLabel, downloadBasketPDF } from '../../lib/basketPdf';
import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowDown, ArrowRight, Check, ChevronDown, Download, Link as LinkIcon, Minus, Plus } from 'lucide-react';
import { corePackages, CORE_PACKAGE_IDS, CONCEPT_SKU_IDS, conceptSkus, foresightAction, packageAllowsWatchtower, billingDiscounts, crossIntelligence, crewSkus, crewBundles, watchtower, volumeDiscounts, DISCOUNT_RULES, implementationClasses, IMPLEMENTATION_CLASS_ORDER } from '../../data/pricing';
import { CREW_PRESETS, CREW_SKU_LIST } from '../../lib/crewPricing';
import { additionalBundleCapabilities } from '../../lib/crewPresentation';
import type { CrewBundleId } from '../../types/configuration';
import { calculateBandedTotal, calculateBandLines, calculateAiCredits, calculateIntelligenceSeats, calculateCombinedDiscount, calculateCrossIntelligencePrice } from '../../lib/pricingEngine';
import { calculateBasketQuote } from '../../lib/basketQuote';
import { useBuyerQuote, useBuyerFormatting } from '../../hooks/useBuyerQuote';
import { getAccessRequestCopy } from '../../lib/accessRequestCopy';
import { getRoiPresentationCopy } from '../../lib/roiPresentationCopy';
import { getBuyerClarityCopy } from '../../lib/buyerClarityCopy';
import { getImplementationPlanningCopy } from '../../lib/implementationPlanningCopy';
import { demoUrl, accessRequestUrl } from '../../lib/pricingLinks';
import { encodePricingIntent, INTENT_TERMS, INTENT_MODELS, MAX_EMPLOYEE_COUNT, SELF_SERVE_EMPLOYEE_LIMIT } from '../../lib/pricingIntent';
import { localizeTierName, localizeBreakdownLabel, localizeWatchtowerName } from '../../lib/pricingI18n';
import { localizeDiscountLine } from '../../lib/quoteSummaryCopy';
import { getLocationGateCopy } from '../../lib/locationGateCopy';
import { focusLocationInput } from '../../lib/locationInput';
import { isRecentLocationActivity } from '../../lib/locationMemory';
import { recommendedConceptSkus } from '../../lib/discoveryEngine';
import { trackPricingEvent } from '../../lib/analytics';
import { usePricingViewEvent } from '../../hooks/usePricingTelemetry';
import { pricingPolicyCopy } from '../../lib/pricingPolicyCopy';
import { AveragePrice } from './AveragePrice';
import { FeatureHelp, FeatureLabel, TextHelp } from './FeatureHelp';
import { OPERATING_MODEL_ICONS } from '../../lib/operatingModelIcons';
import { extraFeatureHelp, englishFeatureHelp } from '../../lib/featureHelpCopy';
import type { FeatureHelpId } from '../../lib/featureHelpCopy';
import { buyerPlanCopy } from '../../lib/buyerPlanCopy';
import { capabilityComparisonCopy } from '../../lib/capabilityComparisonCopy';
import { sharedCoreCapabilities, comparedCoreDomains, comparedCoreExtensions, coreCapabilityName, coreCapabilityStatus, crewCapabilityName, type ComparedCoreCapability, type CapabilityStatus } from '../../lib/coreCapabilityComparison';
import { calculateWatchtowerPrice } from '../../lib/watchtowerEngine';
import { buyerReviewCopy, fillBuyerReviewCopy } from '../../lib/buyerReviewCopy';
import { formatPayrollCountry, getPayrollCountryOptions } from '../../lib/payrollCountryLabels';
const ROISimulator = lazy(() => import('../PricingDisplay/ROISimulator').then((m) => ({ default: m.ROISimulator })));

export function ScopeControls() {
  const { state, config } = useBuyerQuote();
  const { copy, journey } = useBuyerFormatting();
  const { pathname } = useLocation();
  const overview = pathname === '/';
  const gated = overview && !state.locationsConfirmed;
  const [draft, setDraft] = useState<string | null>(null);
  const draftEditedAt = useRef(0);
  const setLocations = state.setLocations;
  const commit = () => {
    // Merely leaving an unchanged or day-old field must not renew its count.
    if (draft === null) return;
    if (overview && !isRecentLocationActivity(draftEditedAt.current)) {
      state.clearLocationConfirmation(); setDraft(null); return;
    }
    const n = Number(draft);
    if (!overview) {
      state.setLocations(Number.isFinite(n) && n >= 1 ? n : config.locations); setDraft(null);
    } else if (draft.trim() && Number.isInteger(n) && n >= 1 && n <= 10000) {
      state.setLocations(n); setDraft(null);
    }
  };
  const max = 10000;
  useEffect(() => {
    if (!gated || draft === null || !draft.trim()) return;
    const n = Number(draft);
    if (!Number.isInteger(n) || n < 1 || n > max) return;
    // Wait for the first typed footprint to settle so entering “10” does not
    // briefly anchor the buyer on the one-location price after the “1”.
    const timer = window.setTimeout(() => { if (isRecentLocationActivity(draftEditedAt.current)) setLocations(n); setDraft(null); }, 300);
    return () => window.clearTimeout(timer);
  }, [draft, gated, setLocations]);
  return <div className="scope-controls">
    <fieldset className="need-control"><legend>{copy.need}</legend><div className="need-options">
      {(['core','crew','both'] as const).map((id) => <button type="button" key={id} data-testid={`pricing-tab-${id}`} aria-pressed={config.layer === id} onClick={() => state.setLayer(id)}>
        <span>{id === 'both' ? 'Core + Crew' : id === 'core' ? 'Core' : 'Crew'}</span><small>{copy[id]}</small>
      </button>)}
    </div></fieldset>
    <div className="location-control"><label htmlFor="buyer-locations">{journey.locationQuestion}{gated && <span aria-hidden="true" className="location-required-mark"> *</span>}</label><div>
      <button type="button" aria-label={`${journey.locationQuestion} −`} disabled={gated || config.locations <= 1} onClick={() => { setDraft(null); state.setLocations(config.locations - 1); }}><Minus size={16}/></button>
      <input id="buyer-locations" data-testid="location-count" type="number" min={1} max={max} step={1} inputMode="numeric" required={gated} aria-required={gated} aria-describedby={gated ? 'location-required-note' : undefined} value={draft ?? (gated ? '' : String(config.locations))} onChange={(e) => { const raw = e.target.value; draftEditedAt.current = Date.now(); setDraft(raw); const n = Number(raw); if (raw.trim() && Number.isInteger(n) && n >= 1 && n <= max) { if (!gated) state.setLocations(n); } else if (overview) state.clearLocationConfirmation(); }} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }}/>
      <button type="button" aria-label={`${journey.locationQuestion} +`} disabled={!gated && config.locations >= max} onClick={() => { setDraft(null); state.setLocations(gated ? 1 : config.locations + 1); }}><Plus size={16}/></button>
    </div></div>
  </div>;
}

function useBuyerDiscount() {
  const { config, quote } = useBuyerQuote();
  const { reviewCopy, locale } = useBuyerFormatting();
  const discount = calculateCombinedDiscount(config.locations, config.billingCycle);
  const percent = quote.enterprise ? 0 : discount.totalPercent;
  const label = percent ? fillBuyerReviewCopy(discount.appliedVolumePercent > 0 ? reviewCopy.volumeDiscount : reviewCopy.termDiscount, { percent: new Intl.NumberFormat(locale).format(percent) }) : '';
  return { percent, label, net: (gross: number) => Math.round(gross * (1 - percent / 100) * 100) / 100 };
}

export function SetupGuide({ compact = false, showPrices = true }: { compact?: boolean; showPrices?: boolean }) {
  const { config, quote, live } = useBuyerQuote();
  const { copy, money, locale } = useBuyerFormatting();
  const policy = pricingPolicyCopy[locale];
  const selectedCrewPreset = CREW_PRESETS.find((preset) => preset.skus.length === config.crewSkus.length && preset.skus.every((id) => config.crewSkus.includes(id)));
  const setupProduct = config.layer === 'core'
    ? 'Core'
    : config.layer === 'both'
      ? 'Core + Crew'
      : selectedCrewPreset?.label ?? 'Crew';
  const setupPublished = !live.catalog || live.policyCoverage?.implementation;
  const selectedSetup = !showPrices ? copy.scoped : quote.enterprise || quote.implementation.requiresScoping ? copy.scoped : `${quote.implementation.isFloor ? '≥ ' : ''}${money(quote.implementation.fee)}`;
  return <section className={`setup-guide ${compact ? 'is-compact' : ''}`} aria-label={copy.setup} data-testid="setup-guide">
    <h3>{getImplementationPlanningCopy(locale).estimatedSetup}</h3>
    <p>{setupProduct} · {copy.setup}: {setupPublished ? selectedSetup : copy.scoped}.</p>
    <p className="pricing-caption">{getImplementationPlanningCopy(locale).scopeNote}</p>
    {!reviewing && !compact && setupPublished && <details className="pricing-disclosure"><summary>{copy.setup}<ChevronDown size={16} aria-hidden/></summary>
      {IMPLEMENTATION_CLASS_ORDER.map((id, i) => <div key={id} className="band-line"><span>{policy.classes[i].replace(/^[A-D]\s*[·-]\s*/, '')}</span><strong>{showPrices ? `${implementationClasses[id].isFloor ? '≥ ' : ''}${money(implementationClasses[id].fee)}` : copy.scoped}</strong></div>)}
    </details>}
  </section>;
}

function CoreComparison({ showPrices }: { showPrices: boolean }) {
  const { config, state, quote } = useBuyerQuote();
  const { copy, reviewCopy, messages, locale, money } = useBuyerFormatting();
  const capabilityCopy = capabilityComparisonCopy[locale];
  const [comparisonPlan, setComparisonPlan] = useState<typeof config.corePackage>(
    config.corePackage === 'core_growth' ? 'core_margin' : 'core_growth'
  );
  const preview = showPrices && !quote.needsCrewSelection ? previewCorePlan(config, comparisonPlan) : null;
  const planName = (id: typeof comparisonPlan) => localizeTierName(corePackages[id].name, locale);
  const applyPreview = () => {
    if (!state.layer) state.setLayer('core');
    state.setCorePackage(comparisonPlan);
    setComparisonPlan(config.corePackage);
  };
  const name = (feature: ComparedCoreCapability) => coreCapabilityName(feature, locale);
  const label = (feature: ComparedCoreCapability) => {
    if (feature === 'benchmarks' || feature === 'ask' || feature === 'recovery' || feature === 'watchtower') return name(feature);
    return <FeatureLabel feature={feature} name={name(feature)}/>;
  };
  const status = (value: CapabilityStatus, mobile = false) => value === 'separate'
    ? <span className="capability-status" data-coverage={value}>{copy.available}</span>
    : <span className="capability-status" data-coverage={value}>{value === 'included' ? <Check size={16} aria-hidden/> : <Minus size={16} aria-hidden/>}<span className={mobile ? undefined : 'sr-only'}>{value === 'included' ? copy.included : copy.excluded}</span></span>;
  const rows = [...sharedCoreCapabilities, ...comparedCoreDomains, ...comparedCoreExtensions];
  return <details className="comparison-section pricing-disclosure" data-testid="plan-comparison-details"><summary>{copy.compare}<ChevronDown size={16} aria-hidden/></summary>
    <p className="pricing-caption">{buyerPlanCopy[locale].comparison}</p>
    <p className="core-shared-capabilities" data-testid="core-shared-capabilities"><strong>{capabilityCopy.everyCore}</strong><span>Pulse · {capabilityCopy.benchmarks} · Ask Sundae · {capabilityCopy.recovery}</span><small>{capabilityCopy.limits}</small></p>
    <div className="comparison-desktop comparison-scroll" tabIndex={0} role="region" aria-label={copy.compare}><table className="comparison-table"><thead><tr><th scope="col">{messages.builder.tierSelector.feature}</th>{CORE_PACKAGE_IDS.map((id) => <th scope="col" key={id} data-selected={config.corePackage === id}>{planName(id)}{config.corePackage === id && <small>{copy.selected}</small>}</th>)}</tr></thead><tbody>
      {rows.map((feature) => <tr key={feature} data-capability={feature}><th scope="row">{label(feature)}</th>{CORE_PACKAGE_IDS.map((id) => <td key={id} data-selected={config.corePackage === id} data-package={id} data-coverage={coreCapabilityStatus(id,feature)}>{status(coreCapabilityStatus(id,feature))}</td>)}</tr>)}
    </tbody></table></div>
    <div className="comparison-mobile">
      <div className="compare-pair">
        <div>
          <span>{copy.selected}</span>
          <strong>{planName(config.corePackage)}</strong>
          {preview && <bdi>{quote.enterprise ? copy.scoped : money(quote.monthly) + messages.overview.perMonth}</bdi>}
        </div>
        <div>
          <label htmlFor="comparison-plan">{copy.compare}</label>
          <select id="comparison-plan" data-testid="comparison-plan" value={comparisonPlan} onChange={(e) => setComparisonPlan(e.target.value as typeof comparisonPlan)}>
            {CORE_PACKAGE_IDS.map(id => <option key={id} value={id}>{planName(id)}</option>)}
          </select>
          {preview && <bdi>{preview.enterprise ? copy.scoped : money(preview.monthly) + messages.overview.perMonth}</bdi>}
        </div>
      </div>
      {config.layer === 'both' && <p className="pricing-caption">Core + Crew · {getBuyerClarityCopy(locale).total}</p>}
      {comparisonPlan !== config.corePackage && <button type="button" className="pricing-primary compare-apply" onClick={applyPreview}>
        {messages.overview.selectTier.replace('{tier}',planName(comparisonPlan))}<ArrowRight size={15} aria-hidden/>
      </button>}
      <ul>
        {[...rows].sort((a,b) =>
          Number(coreCapabilityStatus(config.corePackage,a) === coreCapabilityStatus(comparisonPlan,a))
          - Number(coreCapabilityStatus(config.corePackage,b) === coreCapabilityStatus(comparisonPlan,b))
        ).map(feature => {
          const selected = coreCapabilityStatus(config.corePackage,feature);
          const compared = coreCapabilityStatus(comparisonPlan,feature);
          return <li key={feature} data-capability={feature} data-coverage={compared} data-different={selected !== compared}>
            <div>{label(feature)}</div>
            <div><span className="sr-only">{planName(config.corePackage)} </span>{status(selected,true)}</div>
            <div><span className="sr-only">{planName(comparisonPlan)} </span>{status(compared,true)}</div>
          </li>;
        })}
      </ul>
    </div>
    <p className="pricing-caption">{reviewCopy.watchtowerAvailability}</p>
  </details>;
}

export function PlanChoices({ showPrices = true }: { showPrices?: boolean }) {
  const { state, config, quote } = useBuyerQuote();
  const { copy, reviewCopy, messages, locale, money } = useBuyerFormatting();
  const locationPrompt = getLocationGateCopy(locale);
  const capabilityCopy = capabilityComparisonCopy[locale];
  const [rail, setRail] = useState<'core' | 'crew'>('core');
  const activeRail = config.layer === 'both' ? rail : config.layer;
  const discount = useBuyerDiscount();
  const shapes = messages.builder.tierSelector;
  const shapeLabels = [shapes.shapeFoundation, shapes.shapeMargin, shapes.shapeGrowth, shapes.shapePerformance];
  const domains = [['profit','labor','revenue','pulse'], ['inventory','purchasing'], ['marketing','reservations','guest','guest_crm'], []] as const;
  const selectedPreset = CREW_PRESETS.find((preset) => preset.skus.length === config.crewSkus.length && preset.skus.every((id) => config.crewSkus.includes(id)));
  const starterMaxLocations = crewSkus.crew_lite.caps.maxLocations;
  const starterUnavailable = starterMaxLocations !== null && config.locations > starterMaxLocations;
  const starterUnavailableLabel = fillBuyerReviewCopy(reviewCopy.unavailable, { count: new Intl.NumberFormat(locale).format(starterMaxLocations ?? config.locations) });
  const starterCapLabel = starterMaxLocations === null ? copy.crew : copy.starterCap.replace('{count}', new Intl.NumberFormat(locale).format(starterMaxLocations));
  // The summary beneath a product button must describe that same product.
  const selectedQuote = config.layer === 'both' ? calculateBasketQuote({ ...config, layer: rail }) : null;
  return <>
    <ScopeControls/>
    {reviewing && !quote.enterprise && config.billingCycle !== 'two_year_upfront' && <p className="launch-note"><b>{launchCopy(locale).title}</b> {launchCopy(locale).offer}</p>}
    {showPrices && config.layer === 'both' && quote.launch && <p className="plan-signing"><span>Core + Crew · {launchCopy(locale).signing}</span><bdi>{money(quote.launch.signing)}</bdi></p>}
    <p className="pricing-caption" id="location-required-note">{showPrices ? copy.estimate : capabilityCopy.noContact}</p>
    {config.layer === 'both' && <div className="combined-plan-switch">
      <div role="group" aria-label={copy.choose}>{(['core','crew'] as const).map((id) => <button type="button" key={id} data-testid={`edit-${id}-plan`} aria-pressed={rail === id} onClick={() => setRail(id)}>Sundae {id === 'core' ? 'Core' : 'Crew'}</button>)}</div>
      <div className="selected-plan-summary" data-testid="selected-plan-summary" data-product={rail}><span><small>{copy.selected} · Sundae {rail === 'core' ? 'Core' : 'Crew'}</small>{rail === 'core' ? localizeTierName(corePackages[config.corePackage].name,locale) : selectedQuote!.crew?.lines.map((line) => line.label).join(' + ') || copy.chooseCrew}</span><div className="selected-plan-price">{showPrices ? selectedQuote!.averageMonthlyPerLocation !== null ? <><AveragePrice amount={money(selectedQuote!.averageMonthlyPerLocation)} locations={config.locations} testId="selected-plan-average"/><p className="plan-total">{rail === 'core' ? 'Core' : 'Crew'} · {getBuyerClarityCopy(locale).total} <bdi>{money(selectedQuote!.monthly)}</bdi>{messages.overview.perMonth}</p></> : <strong>{selectedQuote!.needsCrewSelection ? copy.chooseCrew : selectedQuote!.enterprise ? messages.overview.contactSales : money(selectedQuote!.monthly)}{!selectedQuote!.enterprise && !selectedQuote!.needsCrewSelection && <small>{messages.overview.perMonth}</small>}</strong> : <button type="button" className="location-price-prompt" onClick={focusLocationInput}>{locationPrompt}</button>}</div></div>
    </div>}
    {activeRail === 'core' && <>
      <div className="plan-list-heading"><h2>Sundae Core</h2><span>{showPrices && <><Footprint/> · </>}{getBuyerClarityCopy(locale).total} · USD</span></div>
      <div className="mobile-plan-select"><label htmlFor="core-plan">Sundae Core · {copy.choose}</label><select id="core-plan" data-testid="mobile-core-plan" value={config.corePackage} onChange={(e) => state.setCorePackage(e.target.value as typeof config.corePackage)}>{CORE_PACKAGE_IDS.map((id) => <option key={id} value={id}>{localizeTierName(corePackages[id].name,locale)}</option>)}</select></div>
      <div className="plan-grid" aria-label={copy.choose}>
        {CORE_PACKAGE_IDS.map((id, i) => {
          const pkg = corePackages[id];
          const q = calculateBasketQuote({ ...config, layer:'core', crewSkus:[], employees:null, corePackage: id, addOns: [], watchtowerModules: [], crossIntelligence: 'none' });
          return <article key={id} data-testid={`card-${id}`} className={`plan-card ${config.corePackage === id ? 'is-selected' : ''}`}>
            <div className="plan-top"><span className="plan-kicker">{shapeLabels[i]}</span><span className="selection-mark" aria-hidden>{config.corePackage === id && <Check size={13}/>}</span></div>
            <h2>{localizeTierName(pkg.name, locale).replace(/^Core /,'')}</h2>
            <div className="plan-price">{showPrices ? q.averageMonthlyPerLocation !== null ? <AveragePrice amount={money(q.averageMonthlyPerLocation)} locations={config.locations}/> : <>{q.enterprise ? messages.overview.contactSales : money(q.monthly)}{!q.enterprise && <small>{messages.overview.perMonth}</small>}</> : <button type="button" className="location-price-prompt" onClick={focusLocationInput}>{locationPrompt}</button>}</div>
            {showPrices && q.averageMonthlyPerLocation !== null && <p className="plan-total">Core · {getBuyerClarityCopy(locale).total} <bdi>{money(q.monthly)}</bdi>{messages.overview.perMonth}</p>}
            {showPrices && discount.label && <p className="card-discount">{discount.label}</p>}
            {showPrices && q?.launch && config.layer !== 'both' && <p className="plan-signing"><span>{launchCopy(locale).signing}</span><bdi>{money(q.launch.signing)}</bdi></p>}
            <p className="plan-purpose">{buyerPlanCopy[locale].purposes[i]}</p>
            {i > 0 && <p className="plan-inheritance">{i === 3 ? reviewCopy.combinedPlus : reviewCopy.foundationPlus}</p>}
            <ul>{domains[i].map((domain) => <li key={domain}><Check size={13} aria-hidden/><FeatureLabel feature={domain} name={coreCapabilityName(domain, locale)}/></li>)}{i === 3 && <li><Check size={13} aria-hidden/><FeatureLabel feature="foresight_action" name="Foresight & Action">{copy.foresight}</FeatureLabel></li>}</ul>
            <button type="button" className="plan-select" data-testid={`select-${id}`} aria-pressed={config.corePackage === id} aria-label={config.corePackage === id ? `${copy.selected}: ${localizeTierName(pkg.name,locale)}` : messages.overview.selectTier.replace('{tier}',localizeTierName(pkg.name,locale))} onClick={() => { if (!state.layer) state.setLayer('core'); state.setCorePackage(id); }}>{config.corePackage === id ? copy.selected : messages.overview.selectTier.replace('{tier}',localizeTierName(pkg.name,locale))}<ArrowRight size={15} aria-hidden/></button>
          </article>;
        })}
      </div>
      <CoreComparison showPrices={showPrices}/>
    </>}
    {activeRail === 'crew' && <section className="crew-plans"><div className="section-title"><h2>Sundae Crew</h2><p>{copy.crewHint}</p></div>
      <div className="mobile-plan-select"><label htmlFor="crew-plan">Sundae Crew · {copy.choose}</label><select id="crew-plan" data-testid="mobile-crew-plan" value={quote.crewLimitExceeded ? 'unavailable' : selectedPreset?.id ?? 'custom'} onChange={(e) => { const preset = CREW_PRESETS.find((p) => p.id === e.target.value); if (preset) state.setCrewSkus(preset.skus); }}>{quote.crewLimitExceeded && <option value="unavailable" disabled>{starterUnavailableLabel}</option>}<option value="custom" disabled>{copy.customCrew}</option>{CREW_PRESETS.map((p) => <option key={p.id} value={p.id} disabled={p.id === 'lite' && starterUnavailable}>{p.label}{p.id === 'lite' && starterUnavailable ? ` · ${starterUnavailableLabel}` : ''}</option>)}</select></div>
      {!selectedPreset && <p className="custom-crew-summary pricing-caption">{copy.customCrew}: {config.crewSkus.map(id => crewSkus[id].name).join(' + ') || copy.chooseCrew}</p>}
      {!selectedPreset && <CrewBundleExplanation/>}
      <div className="plan-grid">
        {CREW_PRESETS.map((preset) => {
          const disabled = preset.id === 'lite' && starterUnavailable;
          const active = !disabled && preset.id === selectedPreset?.id;
          const q = disabled ? null : calculateBasketQuote({ ...config, layer: 'crew', addOns: [], watchtowerModules: [], crossIntelligence: 'none', crewSkus: preset.skus });
          return <article key={preset.id} data-testid={`card-${preset.id}`} className={`plan-card ${active ? 'is-selected' : ''} ${disabled ? 'is-unavailable' : ''}`}>
            <div className="plan-top"><span className="plan-kicker">{preset.id === 'lite' ? starterCapLabel : copy.crew}</span><span className="selection-mark" aria-hidden>{active && <Check size={13}/>}</span></div>
            <h2>{preset.label}</h2>{disabled ? <p className="plan-unavailable">{starterUnavailableLabel}</p> : <><div className="plan-price">{showPrices ? q!.averageMonthlyPerLocation !== null ? <AveragePrice amount={money(q!.averageMonthlyPerLocation)} locations={config.locations}/> : <>{q!.enterprise ? messages.overview.contactSales : money(q!.monthly)}{!q!.enterprise && <small>{messages.overview.perMonth}</small>}</> : <button type="button" className="location-price-prompt" onClick={focusLocationInput}>{locationPrompt}</button>}</div>{showPrices && q!.averageMonthlyPerLocation !== null && <p className="plan-total">Crew · {getBuyerClarityCopy(locale).total} <bdi>{money(q!.monthly)}</bdi>{messages.overview.perMonth}</p>}{showPrices && discount.label && <p className="card-discount">{discount.label}</p>}{showPrices && !q!.enterprise && <p className="card-caveat">{new Intl.NumberFormat(locale).format(q!.includedEmployees)} {copy.allowance} · {money(q!.employeeRate)} {copy.perEmployee}</p>}{showPrices && config.employees === null && !quote.enterprise && <p className="card-caveat">{reviewCopy.addEmployees}</p>}</>}
            {showPrices && q?.launch && config.layer !== 'both' && <p className="plan-signing"><span>{launchCopy(locale).signing}</span><bdi>{money(q.launch.signing)}</bdi></p>}
            <ul>{preset.skus.filter((s) => !(s === 'crew_scheduling' && preset.skus.includes('crew_operations'))).map((s) => <li key={s}><Check size={13} aria-hidden/><FeatureLabel feature={s} name={crewCapabilityName(s, locale)}/></li>)}</ul>
            <button type="button" className="plan-select" data-testid={`preset-${preset.id}`} disabled={disabled} aria-pressed={active} aria-label={`${disabled ? starterUnavailableLabel : active ? copy.selected : messages.overview.selectTier.replace('{tier}',preset.label)}${disabled || active ? `: ${preset.label}` : ''}`} onClick={() => state.setCrewSkus(preset.skus)}>{disabled ? starterUnavailableLabel : active ? copy.selected : messages.overview.selectTier.replace('{tier}',preset.label)}{!disabled && <ArrowRight size={15} aria-hidden/>}</button>
          </article>;
        })}
      </div>
      <details className="pricing-disclosure"><summary>{copy.customCrew}<ChevronDown size={16} aria-hidden/></summary>{selectedPreset && <CrewBundleExplanation/>}<div className="sku-options">{CREW_SKU_LIST.map((id) => <CrewOption key={id} id={id} showPrices={showPrices}/>)}</div>{discount.label && <p className="pricing-caption">{discount.label}</p>}</details>{quote.needsCrewSelection && <p role="status">{copy.chooseCrew}</p>}
    </section>}
    <p className="pricing-caption rounding-note">{copy.exclusions} · {copy.terms[INTENT_TERMS.indexOf(config.billingCycle)]}</p>
    <p className="selection-memory pricing-caption">{reviewCopy.saved}</p>
    {showPrices && quote.launch && <LaunchBreakdown/>}
    {!quote.needsCrewSelection && <SetupGuide showPrices={showPrices}/>}
    {quote.enterprise && <EnterprisePanel/>}
  </>;
}

export function RefineNeeds() {
  const { state, config, quote, live } = useBuyerQuote();
  const { copy, messages, locale, reviewCopy, journey, money } = useBuyerFormatting();
  const discount = useBuyerDiscount();
  const suggestions = recommendedConceptSkus(config.operatingModels);
  const extensionIds = CONCEPT_SKU_IDS.filter(id => !suggestions.includes(id));
  const bundled = config.watchtowerModules.includes('bundle');
  const watchtowerTotal = calculateWatchtowerPrice(config.watchtowerModules, config.locations).total;
  const modelLabel = (id: typeof INTENT_MODELS[number]) => id === 'franchise' ? journey.franchiseLabel : copy.models[INTENT_MODELS.indexOf(id)];
  const modelHelp = (id: typeof INTENT_MODELS[number]) => {
    if (id === 'single_brand') return journey.singleHelp;
    if (id === 'multi_brand') return journey.multiHelp;
    if (id === 'franchise') return journey.franchiseHelp;
    const feature = recommendedConceptSkus([id])[0];
    return extraFeatureHelp(feature, locale) ?? englishFeatureHelp[feature];
  };
  const selectModel = (id: typeof INTENT_MODELS[number]) => {
    const models = toggleModel(config.operatingModels, id);
    state.setDiscoveryAnswers(models, state.techStack);
  };
  return <><div className="refinement-links">
    {config.layer !== 'crew' && <>
      <a href="#extensions">{copy.specialists}</a>
      <a href="#watchtower">Watchtower</a>
    </>}
    {config.layer !== 'core' && <a href="#workforce">Sundae Crew</a>}
    <a href="#commitment" onClick={() => {
      const terms = document.getElementById('commitment');
      if (terms instanceof HTMLDetailsElement) terms.open = true;
    }}>{copy.commitment}</a>
  </div>
  <div className="refinement-layout">
    <div className="refinement-fields">{config.layer !== 'crew' && <section className="refine-panel"><h2>{copy.business}</h2><p>{journey.selectionNote}</p><div className="model-options" role="group" aria-label={copy.business}>{INTENT_MODELS.map((id) => { const Icon = OPERATING_MODEL_ICONS[id]; const selected = config.operatingModels.includes(id);
      const delta = modelChange(config,quote.monthly,id);
      const change = selected && delta !== null ? Math.abs(delta) : delta;
      return <div className={`model-choice ${selected ? 'is-selected' : ''}`} key={id}><button type="button" data-testid={`business-model-${id}`} aria-pressed={selected} onClick={() => selectModel(id)}><span className="model-icon" aria-hidden><Icon size={22} strokeWidth={1.6}/></span><span className="model-label">{modelLabel(id)}</span>
        {change !== null && <span className="model-delta" data-testid={`model-delta-${id}`}>
          <bdi>{change > 0 ? '+' : ''}{money(change)}</bdi>{messages.overview.perMonth}
        </span>}
        {quote.enterprise && recommendedConceptSkus([id]).length > 0 && <span className="model-delta">{copy.scoped}</span>}
        <span className="model-check" aria-hidden>{selected && <Check size={13}/>}</span></button><TextHelp helpId={`model-${id}`} name={modelLabel(id)} description={modelHelp(id)}/></div>; })}</div></section>}
    {config.layer !== 'crew' && <section className="refine-panel" id="extensions"><h2>{copy.specialists}</h2>
      {suggestions.map((id) => <ExtensionToggle key={id} feature={id} name={conceptSkus[id].name} price={calculateBandedTotal(conceptSkus[id], config.locations)} checked required onChange={() => undefined}/>)}
      {suggestions.length > 0 && <p className="pricing-caption">{journey.coverage}</p>}
      {config.operatingModels.some((id) => ['catering','production'].includes(id)) && <p>{copy.specialist}</p>}
      {corePackages[config.corePackage].includesForesight && <p className="included-note"><Check size={16}/><FeatureLabel feature="foresight_action" name="Foresight & Action">{copy.foresight}</FeatureLabel></p>}
      <div className="optional-upgrades"><h3>{copy.available}</h3>
      {!corePackages[config.corePackage].includesForesight ? <ExtensionToggle feature="foresight_action" name="Foresight & Action" price={calculateBandedTotal(foresightAction, config.locations)} checked={config.addOns.includes('foresight_action')} onChange={() => state.toggleAddOn('foresight_action')}/> : null}
      {extensionIds.map((id) => <ExtensionToggle key={id} feature={id} name={conceptSkus[id].name} price={calculateBandedTotal(conceptSkus[id],config.locations)} checked={config.addOns.includes(id)} onChange={() => state.toggleAddOn(id)}/>)}
      <h3 id="watchtower">Watchtower</h3>
      {packageAllowsWatchtower(config.corePackage) && <>
        <ExtensionToggle feature="bundle" name={copy.watchtower}
          price={calculateWatchtowerPrice(['bundle'],config.locations).total - (bundled ? 0 : watchtowerTotal)}
          checked={bundled} onChange={() => state.setWatchtowerModules(bundled ? [] : ['bundle'])}/>
        <div className="watchtower-options">{(['competitive','events','trends'] as const).map(id => {
          const selected = config.watchtowerModules.includes(id);
          const next = bundled ? (['competitive','events','trends'] as const).filter(m => m !== id)
            : selected ? config.watchtowerModules.filter(m => m !== id) : [...config.watchtowerModules, id];
          const nextTotal = calculateWatchtowerPrice(next, config.locations).total;
          return <ExtensionToggle key={id} feature={id} name={localizeWatchtowerName(id, locale)}
            price={selected ? watchtowerTotal - nextTotal : nextTotal - watchtowerTotal}
            checked={selected || bundled} included={bundled} onChange={() => state.setWatchtowerModules(next)}/>;
        })}</div>
      </>}
      {!packageAllowsWatchtower(config.corePackage) && <><p className="availability-note">{reviewCopy.watchtowerAvailability}</p>
        <button type="button" className="estimate-skip" onClick={() => state.setCurrentStep(PLAN)}>{copy.choose}</button></>}
      <h3>{messages.summary.crossIntelligencePro}</h3><ExtensionToggle feature="cross_pro" name={messages.summary.crossIntelligencePro} price={calculateCrossIntelligencePrice('pro',config.locations,config.corePackage)} checked={config.crossIntelligence === 'pro'} onChange={() => state.setCrossIntelligence(config.crossIntelligence === 'pro' ? 'none' : 'pro')}/>
      </div>
    </section>}
    {config.layer !== 'core' && <section className="refine-panel" id="workforce"><h2>{copy.crew}</h2><label className="field-label" htmlFor="buyer-employees">{copy.workforce}</label><input id="buyer-employees" type="number" min={0} max={MAX_EMPLOYEE_COUNT} value={config.employees ?? ''} onChange={(e) => state.setEmployees(e.target.value === '' ? null : Number(e.target.value))}/><p>{copy.workforceHint}</p>
      {config.crewSkus.includes('crew_payroll') && <><label className="field-label" htmlFor="payroll-country">{copy.payroll}</label><select id="payroll-country" value={config.payrollCountry} onChange={(e) => state.setPayrollCountry(e.target.value)}><option value="">{copy.countryPlaceholder}</option>{getPayrollCountryOptions(locale).map((country) => <option key={country.code} value={country.code}>{country.label}{country.supported ? '' : ` · ${reviewCopy.payrollAvailability}`}</option>)}</select><p>{copy.payrollNote}</p></>}
    </section>}
    <details id="commitment" className="refine-panel pricing-disclosure commitment-panel" data-testid="commitment-details">
      <summary><span><span className="commitment-title">{copy.commitment}</span><small data-testid="selected-term">{copy.terms[INTENT_TERMS.indexOf(config.billingCycle)]}</small>{discount.label && <small className="commitment-discount">{discount.label}</small>}</span><ChevronDown size={18} aria-hidden/></summary>
      <div className="term-options" role="group" aria-label={copy.commitment}>{INTENT_TERMS.map((id, i) => reviewing && id === "two_year_upfront" && config.billingCycle !== id ? null : <button type="button" key={id} data-testid={`payment-term-${id}`} aria-pressed={config.billingCycle === id} onClick={() => state.setBillingCycle(id)}><span>{copy.terms[i]}</span><strong>{quote.enterprise ? copy.scoped : billingDiscounts[id] > 0 ? `−${new Intl.NumberFormat(locale).format(billingDiscounts[id])}%` : '—'}</strong></button>)}</div>
    </details>
    {config.billingCycle !== 'monthly' && <p className="pricing-caption discount-policy" data-testid="discount-policy">{pricingPolicyCopy[locale].discount.replace('{cap}',String(DISCOUNT_RULES.maxDiscountPercent))}</p>}
    </div><aside className="quote-aside"><BasketSummary compact/><SetupGuide compact/>{quote.enterprise && <EnterprisePanel/>}{live.catalog && <div className="pricing-notes"><p>{copy.intentNote}</p></div>}</aside>
  </div></>;
}
function ExtensionToggle({ name, feature, price, checked, required = false, included = false, onChange }: { included?: boolean; name: string; feature: FeatureHelpId; price: number; checked: boolean; required?: boolean; onChange: () => void }) {
  const { money, messages, copy, journey } = useBuyerFormatting();
  const { quote } = useBuyerQuote();
  const discount = useBuyerDiscount();
  const inputId = useId();
  return <div className={`extension-toggle ${required ? 'is-required' : ''}`}><input id={inputId} type="checkbox" aria-describedby={`${inputId}-price${discount.label ? ` ${inputId}-discount` : ''}`} checked={checked} disabled={required} onChange={onChange}/><div className="extension-name"><label htmlFor={inputId}>{name}{required && <small className="extension-linked">{journey.linked}</small>}{discount.label && <small id={`${inputId}-discount`} className="extension-discount">{discount.label}</small>}</label><FeatureHelp feature={feature} name={name}/></div><strong id={`${inputId}-price`} className={quote.enterprise ? 'is-scoped' : undefined}>{quote.enterprise ? copy.scoped : included ? copy.included : <>+{money(discount.net(price))}<small>{messages.overview.perMonth}</small></>}</strong></div>;
}
function CrewOption({ id, showPrices = true }: { id: typeof CREW_SKU_LIST[number]; showPrices?: boolean }) {
  const { config, state, quote } = useBuyerQuote();
  const { money, copy, messages, locale } = useBuyerFormatting();
  const discount = useBuyerDiscount();
  const inputId = useId();
  const unavailable = crewSkus[id].caps.maxLocations !== null && config.locations > crewSkus[id].caps.maxLocations!;
  const coveringBundle = config.crewSkus.includes(id) ? quote.crew?.lines.find(line => line.id in crewBundles && (crewBundles[line.id as keyof typeof crewBundles].skus.includes(id) || (id === 'crew_scheduling' && crewBundles[line.id as keyof typeof crewBundles].skus.includes('crew_operations')))) : undefined;
  const included = id === 'crew_scheduling' && config.crewSkus.includes('crew_operations');
  return <div className="crew-option"><input id={inputId} type="checkbox" aria-describedby={`${inputId}-price`} checked={config.crewSkus.includes(id)} disabled={included || unavailable} onChange={() => state.toggleCrewSku(id)}/><label htmlFor={inputId}>{crewSkus[id].name}</label><FeatureHelp feature={id} name={crewSkus[id].name}/><small id={`${inputId}-price`}>{included ? copy.included : unavailable ? copy.scoped : !showPrices ? getLocationGateCopy(locale) : quote.enterprise ? copy.scoped : coveringBundle ? localizeBreakdownLabel(coveringBundle.label,locale) : <>{getBuyerClarityCopy(locale).standalone}: {money(discount.net(calculateBandedTotal(crewSkus[id], config.locations)))}{messages.overview.perMonth}</>}</small></div>;
}
function CrewBundleExplanation() {
  const { quote, config } = useBuyerQuote();
  const { locale } = useBuyerFormatting();
  const copy = getBuyerClarityCopy(locale);
  const bundles = quote.crew?.lines.filter(line => line.id in crewBundles) ?? [];
  return <>{bundles.map(line => {
    const extras = additionalBundleCapabilities(line.id as CrewBundleId, config.crewSkus);
    const capabilities = new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(extras.map(id => localizeBreakdownLabel(crewSkus[id].name, locale)));
    return <div key={line.id}>
      <p className="crew-bundle-explanation pricing-caption" data-testid="crew-bundle-explanation">{copy.bundleNote.replace('{bundle}',localizeBreakdownLabel(line.label,locale))}</p>
      {extras.length > 0 && <p className="crew-bundle-explanation pricing-caption" data-testid="crew-bundle-extras">{copy.alsoIncluded.replace('{capabilities}',capabilities)}</p>}
    </div>;
  })}</>;
}
export function EnterprisePanel() {
  const { copy, messages, locale, reviewCopy } = useBuyerFormatting();
  const { config, quote } = useBuyerQuote();
  if(quote.needsCrewSelection) return null;
  const body = quote.employeeLimitExceeded
    ? fillBuyerReviewCopy(reviewCopy.largeWorkforce, { count: new Intl.NumberFormat(locale).format(SELF_SERVE_EMPLOYEE_LIMIT) })
    : copy.enterpriseBody;
  return <div className="enterprise-panel"><div><h2>{copy.enterprise}</h2><p>{body}</p></div><a className="pricing-primary" href={demoUrl(config,locale)} onClick={() => trackPricingEvent('proposal_clicked')}>{messages.overview.contactSales}<ArrowRight size={16}/></a></div>;
}
function LaunchBreakdown() {
  const { quote, config } = useBuyerQuote();
  const { locale, money, copy, messages } = useBuyerFormatting();
  if (!quote.launch) return null;
  const t = launchCopy(locale);
  return <section className="launch-summary" data-testid="launch-summary">
    <h3>{t.title}</h3>
    <p className="pricing-caption">{t.offer}</p>
    {launchRows(quote.launch,locale,copy.bands,messages.overview.perMonth,money,getBuyerClarityCopy(locale).payments[config.billingCycle],quote.paymentAmount,quote.workforceUnknown).map(([label,value]) =>
      <div key={label}><span>{label}</span><bdi>{value}</bdi></div>)}
    {quote.launch.staffUnknown && <p className="pricing-caption">{copy.overage} · {copy.scoped}</p>}
    {quote.launch.credits !== null && <p className="pricing-caption">{t.months} · {messages.overview.aiCredits} · {quote.launch.credits.toLocaleString(locale)}{messages.overview.perMonth}</p>}
  </section>;
}

export function BasketSummary({ compact = false, showReturnsLink = false }: { compact?: boolean; showReturnsLink?: boolean }) {
  const { quote, config, live } = useBuyerQuote();
  const { money, copy, messages, locale } = useBuyerFormatting();
  if (quote.needsCrewSelection) return <p role="status">{copy.chooseCrew}</p>;
  return <div className={`basket-summary ${compact ? 'is-compact' : ''}`}>
    <p className="plan-kicker">{quote.averageMonthlyPerLocation !== null ? config.layer === 'both' ? 'Core + Crew' : config.layer === 'core' ? 'Sundae Core' : 'Sundae Crew' : getBuyerClarityCopy(locale).total} · <Footprint/></p>
    <h2 className="estimate-name"><SelectedPlan/></h2>
    <div className={quote.averageMonthlyPerLocation !== null ? 'basket-total-row' : ''}>
      {quote.averageMonthlyPerLocation !== null && <span>{getBuyerClarityCopy(locale).total}</span>}
      <div className="basket-price" data-testid="basket-total" aria-live="polite" aria-atomic="true">{quote.enterprise ? messages.overview.contactSales : <><bdi dir="ltr">{money(quote.monthly)}</bdi><small>{messages.overview.perMonth}</small></>}</div>
    </div>
    {quote.averageMonthlyPerLocation !== null && <div className="basket-average-secondary"><AveragePrice amount={money(quote.averageMonthlyPerLocation)} locations={config.locations} testId="basket-average"/></div>}
    <p className="pricing-caption">{copy.exclusions}</p>
    <div className="basket-lines">{quote.lines.map((line, i) => <div key={`${line.item}-${i}`}><span>{localizeBreakdownLabel(line.item,locale)}</span><strong>{quote.enterprise ? copy.scoped : <bdi dir="ltr">{money(line.price)}</bdi>}</strong></div>)}
      {quote.discounts.filter((d) => d.amount < 0 && !quote.enterprise).map((d) => <div key={d.name} className="discount-line"><span>{localizeDiscountLine(d,locale,config.locations)}</span><strong><bdi dir="ltr">{money(d.amount)}</bdi></strong></div>)}
      {!quote.enterprise && quote.employeeOverage > 0 && <div><span>{copy.overage}</span><strong>{money(quote.employeeOverage)}</strong></div>}
    </div>
    {!quote.enterprise && <div className="payment-line"><span>{getBuyerClarityCopy(locale).payments[config.billingCycle]}<small>{copy.terms[INTENT_TERMS.indexOf(config.billingCycle)]}</small></span><strong><bdi dir="ltr">{money(quote.paymentAmount)}</bdi></strong></div>}
    <div className="setup-line"><span>{getImplementationPlanningCopy(locale).estimatedSetup}</span><strong>{quote.enterprise || quote.implementation.requiresScoping ? copy.scoped : `${quote.implementation.isFloor ? '≥ ' : ''}${money(quote.implementation.fee)}`}</strong></div>
    {showReturnsLink && <p className="pricing-caption setup-scope-note">{getImplementationPlanningCopy(locale).scopeNote}</p>}
    {(quote.crew || quote.specialistScoping) && <ul className="scope-notes pricing-caption">
      {quote.crew && config.employees !== null && <li>{copy.workforce}: {config.employees}</li>}
      {quote.crew && <li>{quote.enterprise ? <>{copy.overage}: {copy.scoped}</> : <>{quote.includedEmployees} {copy.allowance} · {money(quote.employeeRate)} {copy.perEmployee}</>}</li>}
      {quote.crew && !quote.enterprise && <li>{quote.workforceUnknown ? copy.workforceUnknown : copy.overageNote}</li>}
      {quote.payrollNeedsScoping && <li>{copy.payrollNote} {config.payrollCountry ? formatPayrollCountry(config.payrollCountry, locale) : copy.scoped}</li>}
      {quote.specialistScoping && <li>{copy.specialist}</li>}
    </ul>}
    {showReturnsLink && <a className="roi-summary-link" href="#estimated-returns" onClick={() => document.getElementById('estimated-returns')?.focus({ preventScroll: true })}>{getRoiPresentationCopy(locale).title}<ArrowDown size={16} aria-hidden/></a>}
    {quote.launch && <LaunchBreakdown/>}
    <p className="catalogue-stamp">{reviewing ? launchCopy(locale).title : live.catalog ? `${messages.summary.pricingEffective} ${new Date(live.catalog.effectiveDate).toLocaleDateString(locale,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}` : copy.intentNote}</p>
  </div>;
}

export function PriceDetails({ showPrices = true }: { showPrices?: boolean }) {
  const { config, quote, live } = useBuyerQuote();
  const { copy, money, messages, locale } = useBuyerFormatting();
  const policy = pricingPolicyCopy[locale];
  const banded = [ ...(config.layer !== 'crew' ? [corePackages[config.corePackage], ...config.addOns.filter((id) => !(id === 'foresight_action' && quote.includedForesight)).map((id) => id === 'foresight_action' ? foresightAction : conceptSkus[id])] : []),
    ...(quote.crew?.lines.map((line) => line.id in crewSkus ? crewSkus[line.id as keyof typeof crewSkus] : crewBundles[line.id as keyof typeof crewBundles]).filter((s) => s !== null) ?? []) ];
  if (!showPrices) return <details className="pricing-disclosure price-details"><summary>{copy.details}<ChevronDown size={16} aria-hidden/></summary><p>{getLocationGateCopy(locale)}</p></details>;
  if(quote.enterprise || quote.needsCrewSelection) return null;
  return <details className="pricing-disclosure price-details"><summary>{copy.details}<ChevronDown size={16} aria-hidden/></summary><p>{messages.summary.locationPricingNote}</p>
    <div className="calculation-grid">
    {banded.map((sku) => <section key={sku.id} className="band-detail"><h3>{localizeBreakdownLabel(sku.name,locale)}</h3><div className="band-line"><span>{copy.anchor}</span><strong>{money(sku.firstUnitPrice)}</strong></div>{calculateBandLines(sku,config.locations).map((line) => <div className="band-line" key={line.band.fromUnit}><span>{new Intl.NumberFormat(locale).format(line.units)} × {money(line.band.pricePerUnit)}</span><strong>{money(line.subtotal)}</strong></div>)}
      <div className="band-line calculation-total"><span>{messages.summary.monthlyInvestment}</span><strong>{money(calculateBandedTotal(sku,config.locations))}</strong></div>
      <details><summary>{copy.schedule}</summary>{sku.marginalBands.map((b) => <div className="band-line" key={b.fromUnit}><span>{copy.bands} {b.fromUnit}–{b.toUnit ?? '∞'}</span><span>{money(b.pricePerUnit)}</span></div>)}</details></section>)}
    {quote.core && calculateWatchtowerPrice(config.watchtowerModules,config.locations).modules.map((m) => <section key={m.id} className="band-detail"><h3>{localizeWatchtowerName(m.id,locale)}</h3><div className="band-line"><span>{money(m.basePrice)} + {Math.max(0,config.locations - (watchtower[m.id].includedLocations ?? 1))} × {money(watchtower[m.id].perLocationPrice)}</span><strong>{money(m.totalPrice)}</strong></div></section>)}
    {quote.core && config.crossIntelligence === 'pro' && <section className="band-detail"><h3>{messages.summary.crossIntelligencePro}</h3><div className="band-line"><span>{money(calculateCrossIntelligencePrice('pro',crossIntelligence.pro.includedLocations,config.corePackage))} + {Math.max(0,config.locations - crossIntelligence.pro.includedLocations)} × {money(crossIntelligence.pro.perLocationPrice)}</span><strong>{money(calculateCrossIntelligencePrice('pro',config.locations,config.corePackage))}</strong></div></section>}
    </div>
    <div className="calculation-policies"><details className="pricing-disclosure"><summary>{copy.commitment}<ChevronDown size={16} aria-hidden/></summary><p>{policy.discount.replace('{cap}',String(DISCOUNT_RULES.maxDiscountPercent))}</p><div className="policy-grid"><div>{INTENT_TERMS.map((id,i) => reviewing && id === "two_year_upfront" && config.billingCycle !== id ? null : <div className="band-line" key={id}><span>{copy.terms[i]}</span><strong>{billingDiscounts[id]}%</strong></div>)}</div><div>{volumeDiscounts.tiers.filter((t) => !t.enterpriseOnly).map((t) => <div className="band-line" key={t.min}><span>{copy.bands} {t.min}–{t.max}</span><strong>{t.percent}%</strong></div>)}</div></div></details>
    <details className="pricing-disclosure"><summary>{copy.setup}<ChevronDown size={16} aria-hidden/></summary><p>{reviewing ? getImplementationPlanningCopy(locale).scopeNote : policy.setup}</p>{!reviewing && (!live.catalog || live.policyCoverage?.implementation) && IMPLEMENTATION_CLASS_ORDER.map((id,i) => <div className="band-line" key={id}><span>{policy.classes[i].replace(/^[A-D]\s*[·-]\s*/, '')}</span><strong>{showPrices ? `${implementationClasses[id].isFloor ? '≥ ' : ''}${money(implementationClasses[id].fee)}` : copy.scoped}</strong></div>)}<p>{copy.scoped}</p></details></div>
    {quote.core && <div className="allowance-details"><p>{messages.overview.aiCredits}: {calculateAiCredits(corePackages[config.corePackage],config.locations).toLocaleString(locale)}</p><p>{messages.overview.intelligenceSeats}: {calculateIntelligenceSeats(corePackages[config.corePackage],config.locations)}</p></div>}
  </details>;
}
export function QuoteReview({ comparing = false }: { comparing?: boolean }) {
  const { state, config, quote, live } = useBuyerQuote();
  const { copy, messages, locale } = useBuyerFormatting();
  const [status, setStatus] = useState('');
  const [shareLink, setShareLink] = useState('');
  const [downloading, setDownloading] = useState(false);
  usePricingViewEvent('quote_reviewed', { layer: config.layer, locations: config.locations, monthly: quote.monthly }, !comparing && !quote.needsCrewSelection);
  if (quote.needsCrewSelection) return <PlanChoices/>;
  const url = new URL('/simulator',window.location.origin); url.searchParams.set('lang',locale); url.searchParams.set('cfg',encodePricingIntent(config));
  const share = async () => {
    trackPricingEvent('share_clicked');
    try { await navigator.clipboard.writeText(url.toString()); setShareLink(''); setStatus(copy.copied); trackPricingEvent('share_copied'); } catch { trackPricingEvent('share_fallback'); setShareLink(url.toString()); setStatus(copy.shareError); }
  };
  const download = async () => {
    setDownloading(true); setStatus(''); trackPricingEvent('pdf_clicked');
    try { await downloadBasketPDF(config,quote,url.toString(),live.catalog?.effectiveDate,locale); trackPricingEvent('pdf_downloaded'); } catch { setStatus(copy.pdfError); trackPricingEvent('pdf_failed'); } finally { setDownloading(false); }
  };
  const appUrl = accessRequestUrl(config, locale);
  return <>{comparing
    ? <div className="review-layout"><CostComparison/><BasketSummary compact/></div>
    : <div className="review-layout"><BasketSummary showReturnsLink={config.layer !== 'crew' && !quote.enterprise}/><div className="next-step-panel"><p className="plan-kicker">Sundae</p><h2>{getRoiPresentationCopy(locale).nextTitle}</h2><p>{getRoiPresentationCopy(locale).nextHint}</p>
    {quote.workforceUnknown && !quote.enterprise && <p className="workforce-reminder">{copy.workforceUnknown}</p>}
    <button type="button" className="pricing-secondary edit-estimate" onClick={() => state.setCurrentStep(CUSTOMISE)}>{quote.workforceUnknown && !quote.enterprise ? buyerReviewCopy[locale].addEmployees : copy.refine}</button>
    <a className="pricing-primary" href={demoUrl(config,locale)} onClick={() => trackPricingEvent('demo_clicked')}>{quote.enterprise ? messages.overview.contactSales : messages.header.bookDemo}<ArrowRight size={16}/></a>
    {!quote.enterprise && <a className="pricing-secondary" href={appUrl} onClick={() => trackPricingEvent('onboarding_clicked')}>{getAccessRequestCopy(locale).title}<ArrowRight size={16}/></a>}
    <div className="quote-utilities"><button type="button" onClick={share}><LinkIcon size={16}/>{copy.share}</button><button type="button" disabled={downloading} onClick={download}><Download size={16}/>{downloading ? messages.pdf.generating : getEstimatePrintLabel(locale)}</button></div>
    <p role="status">{status}</p>{shareLink && <input aria-label={copy.shareError} readOnly value={shareLink} onFocus={(e) => e.target.select()}/>}<p className="pricing-caption">{copy.intentNote}</p>
    </div></div>}
    {config.layer !== 'crew' && !quote.enterprise && <Suspense fallback={<p className="pricing-caption">{messages.pdf.generating}</p>}><ROISimulator comparing={comparing}/></Suspense>}
    {!comparing && <SetupGuide compact/>}<PriceDetails/>{quote.enterprise && <EnterprisePanel/>}
  </>;
}
