import { useState } from 'react';
import { useBuyerFormatting, useBuyerQuote } from '../../hooks/useBuyerQuote';
import { estimateJourney } from '../../lib/estimateJourney';
import { getRoiPresentationCopy } from '../../lib/roiPresentationCopy';
import { getBuyerClarityCopy } from '../../lib/buyerClarityCopy';
import { Footprint } from './Estimate';

export function CostComparison() {
  const { state, quote, config } = useBuyerQuote();
  const { locale, money, copy, messages } = useBuyerFormatting();
  const ui = getRoiPresentationCopy(locale);
  const labels = estimateJourney(locale);
  const [draft, setDraft] = useState(() => String(state.roiInputs.replaceableSystemsSpend || ''));
  const spend = state.roiInputs.replaceableSystemsSpend ?? 0;
  const delta = Math.round((quote.monthly - spend) * 100) / 100;
  if (quote.enterprise) return <section className="refine-panel"><h2>{copy.enterprise}</h2><p>{copy.enterpriseBody}</p></section>;
  return <section className="refine-panel spend-comparison" data-testid="spend-comparison">
    <p className="pricing-eyebrow">USD · <Footprint/></p>
    <h2>{labels.current}</h2>
    <p id="spend-note">{ui.cashNote}</p>
    <label htmlFor="current-spend">{ui.tools}</label>
    <input id="current-spend" type="number" inputMode="decimal" min="0" max="100000000" step="0.01"
      aria-describedby="spend-note" value={draft} placeholder="0.00" onChange={e => {
        const value = e.currentTarget.value;
        setDraft(value);
        state.setROIInputs({ replaceableSystemsSpend: e.currentTarget.validity.valid ? Number(value) : 0 });
      }} onBlur={e => {
        if (!e.currentTarget.validity.valid) setDraft('');
      }}/>
    <dl aria-live="polite">
      <div><dt>Sundae · {getBuyerClarityCopy(locale).total}</dt><dd><bdi>{money(quote.monthly)}</bdi></dd></div>
      <div><dt>{labels.change}</dt><dd data-testid="spend-difference">{draft && Number(draft) === spend
        ? <bdi dir="ltr">{delta > 0 ? '+' : ''}{money(delta)}{messages.overview.perMonth}</bdi> : '—'}</dd></div>
    </dl>
    <p>{copy.exclusions}</p>
    {config.layer !== 'crew' && <a href="#estimated-returns" className="value-link">{ui.title} ↓</a>}
    {quote.workforceUnknown && <p>{copy.workforceUnknown}</p>}
  </section>;
}
