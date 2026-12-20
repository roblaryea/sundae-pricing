import { CUSTOMISE, REVIEW, estimateJourney } from '../../lib/estimateJourney';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { useBuyerFormatting, useBuyerQuote } from '../../hooks/useBuyerQuote';
import { corePackages } from '../../data/pricing';
import { CREW_PRESETS } from '../../lib/crewPricing';
import { getBuyerClarityCopy } from '../../lib/buyerClarityCopy';
import { getLocationGateCopy } from '../../lib/locationGateCopy';
import { getImplementationPlanningCopy } from '../../lib/implementationPlanningCopy';
import { focusLocationInput } from '../../lib/locationInput';
import { INTENT_TERMS } from '../../lib/pricingIntent';
import { localizeBreakdownLabel, localizeTierName } from '../../lib/pricingI18n';
import { localizeDiscountLine } from '../../lib/quoteSummaryCopy';
import { AveragePrice } from './AveragePrice';

export function SelectedPlan() {
  const { config } = useBuyerQuote();
  const { locale } = useBuyerFormatting();
  const crew = CREW_PRESETS.find(p => p.skus.length === config.crewSkus.length && p.skus.every(id => config.crewSkus.includes(id)));
  const coreName = localizeTierName(corePackages[config.corePackage].name, locale);
  const crewName = crew?.label ?? 'Sundae Crew';
  return <bdi>{config.layer === 'core' ? coreName : config.layer === 'crew' ? crewName : `${coreName} + ${crewName}`}</bdi>;
}

export function Footprint() {
  const { config } = useBuyerQuote();
  const { locale, copy, messages } = useBuyerFormatting();
  return <bdi>{config.locations === 1 ? messages.overview.locationOne : `${new Intl.NumberFormat(locale).format(config.locations)} ${copy.bands.toLocaleLowerCase(locale)}`}</bdi>;
}

/** The right column becomes the compact bottom estimate on small screens.
 * All amounts, including one-time setup, come from the active quote. */
export function Estimate({ proceed }: { proceed: (step: number) => void }) {
  const { state, config, quote } = useBuyerQuote();
  const { copy, reviewCopy, money, messages, locale } = useBuyerFormatting();
  const journey = estimateJourney(locale);
  const clarity = getBuyerClarityCopy(locale);
  const visible = state.locationsConfirmed;
  const priced = visible && !quote.needsCrewSelection && !quote.enterprise;
  const setup = quote.implementation.requiresScoping ? copy.scoped
    : `${quote.implementation.isFloor ? '≥ ' : ''}${money(quote.implementation.fee)}`;
  return <aside className={`pricing-decision-bar estimate ${visible ? '' : 'is-location-gated'}`} aria-label={copy.estimate}>
    <div className="decision-price">
      <p className="estimate-label">{copy.estimate}{visible && <> · <Footprint/></>}</p>
      <div className="estimate-name">{quote.needsCrewSelection ? copy.crew : <SelectedPlan/>}{visible && <span className="compact-location"> · <Footprint/></span>}</div>
      {visible ? <>
        <div className="decision-total-row" aria-live="polite" aria-atomic="true">
          <small>{config.layer === 'both' && 'Core + Crew · '}{clarity.total}</small>
          <strong data-testid="decision-total">{quote.needsCrewSelection ? copy.chooseCrew : quote.enterprise ? messages.overview.contactSales : <><bdi>{money(quote.monthly)}</bdi><span>{messages.overview.perMonth}</span></>}</strong>
        </div>
        {quote.averageMonthlyPerLocation !== null && <div className="decision-average">
          <AveragePrice amount={money(quote.averageMonthlyPerLocation)} locations={config.locations} testId="decision-average"/>
        </div>}
        {priced && <div className="estimate-detail">
          <div className="basket-lines">
            {quote.lines.map((line,i) => <div key={i}><span>{localizeBreakdownLabel(line.item,locale)}</span><strong><bdi>{money(line.price)}</bdi></strong></div>)}
            {quote.discounts.filter(d => d.amount < 0).map(d => <div key={d.name} className="discount-line"><span>{localizeDiscountLine(d,locale,config.locations)}</span><strong><bdi>{money(d.amount)}</bdi></strong></div>)}
            {quote.employeeOverage > 0 && <div><span>{copy.overage}</span><strong><bdi>{money(quote.employeeOverage)}</bdi></strong></div>}
          </div>
          {quote.workforceUnknown && <button type="button" className="workforce-prompt" onClick={() => proceed(CUSTOMISE)}>{reviewCopy.addEmployees}<ArrowRight size={14} aria-hidden/></button>}
          {config.billingCycle !== 'monthly' && <div className="payment-line"><span>{clarity.payments[config.billingCycle]}</span><strong><bdi>{money(quote.paymentAmount)}</bdi></strong></div>}
          <div className="setup-line"><span>{getImplementationPlanningCopy(locale).estimatedSetup}</span><strong><bdi>{setup}</bdi></strong></div>
          <p className="pricing-caption">{copy.terms[INTENT_TERMS.indexOf(config.billingCycle)]}</p>
          <p className="pricing-caption">{copy.exclusions}</p>
        </div>}
        {priced && <small className="compact-setup">{copy.setup} · <bdi>{setup}</bdi></small>}
      </> : <button type="button" className="location-gate-message" data-testid="location-gate-message" onClick={focusLocationInput}>{getLocationGateCopy(locale)}<ArrowRight size={16} aria-hidden/></button>}
    </div>
    {/* Committing a fresh count on mouse-down expands the estimate and moves
        the button away before click. Commit on activation instead. */}
    <div className="decision-actions" onMouseDown={event => {
      if (document.activeElement?.id === 'buyer-locations') event.preventDefault();
    }} onClickCapture={() => {
      if (document.activeElement?.id === 'buyer-locations') (document.activeElement as HTMLInputElement).blur();
    }}>
      <button type="button" disabled={quote.needsCrewSelection} className="pricing-primary" onClick={() => proceed(CUSTOMISE)}><SlidersHorizontal size={16} aria-hidden/>{copy.refineCta}<ArrowRight size={16} aria-hidden/></button>
      <button type="button" disabled={quote.needsCrewSelection} className="estimate-skip" onClick={() => proceed(REVIEW)}>{journey.skip}</button>
    </div>
  </aside>;
}
