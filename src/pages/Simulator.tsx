import { PLAN, CUSTOMISE, VALUE, REVIEW, estimateJourney } from '../lib/estimateJourney';
import { getPricingReturnStep } from '../lib/pricingNavigationHistory';
import { useBuyerQuote, useBuyerFormatting } from '../hooks/useBuyerQuote';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PlanChoices, RefineNeeds, QuoteReview } from '../components/Pricing/PricingWorkspace';
import { LivePricingGate } from '../components/shared/LivePricingGate';
import { decodePricingIntent } from '../lib/pricingIntent';
import { useConfiguration } from '../hooks/useConfiguration';
import { usePricingViewEvent, usePricingConfigurationTelemetry } from '../hooks/usePricingTelemetry';

export function Simulator() {
  const { state, config, live, quote } = useBuyerQuote();
  const { copy, messages, locale, money } = useBuyerFormatting();
  const [invalidLink] = useState(() => { const raw = new URLSearchParams(window.location.search).get('cfg'); return Boolean(raw && !decodePricingIntent(raw)); });
  const initialized = useRef(false);
  const region = useRef<HTMLDivElement>(null);
  const step = quote.needsCrewSelection ? PLAN : Math.min(REVIEW, Math.max(PLAN, state.currentStep));
  const ready = (!live.required || live.status === 'ready') && !new URLSearchParams(window.location.search).has('cfg');
  usePricingConfigurationTelemetry(config, ready);
  usePricingViewEvent('simulator_started', {}, ready);
  usePricingViewEvent('configuration_link_invalid', {}, ready && invalidLink);
  usePricingViewEvent('step_viewed', { step }, ready, String(step));
  const compare = quote.enterprise ? copy.details : estimateJourney(locale).compare;
  const names = [copy.choose, copy.refine, compare, copy.review];
  const next = [copy.refineCta, compare, copy.reviewCta];
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const raw = new URLSearchParams(window.location.search).get('cfg');
    if (raw) {
      const intent = decodePricingIntent(raw);
      if (intent) useConfiguration.setState({ ...intent, currentStep: REVIEW, locationsConfirmed: true, locationsLastActiveAt: Date.now() });
      const url = new URL(window.location.href); url.searchParams.delete('cfg');
      window.history.replaceState(window.history.state,'',url.pathname + url.search);
    } else {
      const returnStep = getPricingReturnStep();
      if (returnStep !== null) useConfiguration.getState().setCurrentStep(returnStep);
    }
  },[]);
  useEffect(() => {
    region.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  },[step]);
  return <LivePricingGate state={live}><div className="buyer-page simulator-page">
    <nav className="buyer-progress" aria-label={messages.header.simulator}>{names.map((name,i) => <button type="button" key={i} disabled={i > 0 && quote.needsCrewSelection} aria-current={step === i ? 'step' : undefined} onClick={() => state.setCurrentStep(i)}><span>{`0${i+1}`}</span>{name}</button>)}</nav>
    {invalidLink && <p className="intent-warning" role="alert">{copy.intentError}</p>}
    <div ref={region} tabIndex={-1} data-testid="step-region" className="buyer-step"><div className="section-title step-title"><p className="pricing-eyebrow">{messages.header.simulator} / 0{step+1}</p><h1>{names[step]}</h1></div>
      {step === PLAN ? <PlanChoices/> : step === CUSTOMISE ? <RefineNeeds/> : <QuoteReview comparing={step === VALUE}/>}
    </div>
    <div className={`step-actions ${step === REVIEW ? 'is-review' : ''}`}>
      <button className="pricing-secondary" type="button" disabled={step === PLAN} onClick={() => state.setCurrentStep(step - 1)}><ArrowLeft size={16}/>{messages.simulator.back}</button>
      {step < REVIEW && <>
        <strong className="running-price" aria-live="polite">{quote.needsCrewSelection ? copy.chooseCrew : quote.enterprise ? messages.overview.contactSales : <><bdi dir="ltr">{money(quote.monthly)}</bdi>{messages.overview.perMonth}</>}</strong>
        {step === CUSTOMISE && <button type="button" className="estimate-skip" onClick={() => state.setCurrentStep(REVIEW)}>{estimateJourney(locale).skip}</button>}
        <button className="pricing-primary" type="button" disabled={quote.needsCrewSelection} onClick={() => state.setCurrentStep(step + 1)}>{next[step]}<ArrowRight size={16}/></button>
      </>}
    </div>
  </div></LivePricingGate>;
}
