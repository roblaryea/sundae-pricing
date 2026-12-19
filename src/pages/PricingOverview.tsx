import { CUSTOMISE, REVIEW, estimateJourney } from '../lib/estimateJourney';
import { Estimate } from '../components/Pricing/Estimate';
import { useBuyerQuote, useBuyerFormatting } from '../hooks/useBuyerQuote';
import { useConfiguration } from '../hooks/useConfiguration';
import { useNavigate } from 'react-router-dom';
import { LivePricingGate } from '../components/shared/LivePricingGate';
import { PlanChoices, PriceDetails } from '../components/Pricing/PricingWorkspace';
import { trackPricingEvent } from '../lib/analytics';
import { usePricingViewEvent, usePricingConfigurationTelemetry } from '../hooks/usePricingTelemetry';
import { focusLocationInput } from '../lib/locationInput';
import { PricingHero } from '../components/Pricing/PricingPending';

export function PricingOverview() {
  const navigate = useNavigate();
  const { state, config, quote, live } = useBuyerQuote();
  const { copy, locale } = useBuyerFormatting();
  const ready = !live.required || live.status === 'ready';
  const pricesVisible = state.locationsConfirmed;
  usePricingViewEvent('first_price_displayed', { layer: config.layer, locations: config.locations, monthly: quote.monthly }, ready && pricesVisible && !quote.needsCrewSelection);
  usePricingConfigurationTelemetry(config, ready && pricesVisible);
  const proceed = (step: number) => { state.recordLocationActivity(); if (!useConfiguration.getState().locationsConfirmed) { focusLocationInput(); return; } if (!state.layer) state.setLayer('core'); state.setCurrentStep(step); trackPricingEvent(step === CUSTOMISE ? 'refinement_started' : 'review_started', { step }); navigate('/simulator'); window.scrollTo(0,0); };
  return <LivePricingGate state={live}><div className="buyer-page">
    <div className="pricing-workbench">
    <div className="pricing-options">
    <PricingHero enterprise={quote.enterprise}/>
    <div id="plan-comparison"><PlanChoices showPrices={pricesVisible}/></div>
    <button type="button" className="compact-refine estimate-skip" disabled={quote.needsCrewSelection} onClick={() => proceed(REVIEW)}>{estimateJourney(locale).skip}</button>
    </div>
    <Estimate proceed={proceed}/>
    </div>
    <PriceDetails showPrices={pricesVisible}/>
    <div className="pricing-notes overview-notes"><p>{copy.scoped} · {copy.intentNote}</p><p>{copy.exclusions}</p></div>
  </div></LivePricingGate>;
}
