import { useId, useState, type ReactNode } from 'react';
import { ArrowRight, ChevronDown, Globe2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { rememberPricingStepForReturn } from '../lib/pricingNavigationHistory';
import { LEGAL, getMarketingUrl } from '../config/legal';
import { localeNames, supportedLocales, useLocale, type PricingLocale } from '../contexts/LocaleContext';
import { Logo } from './Brand/Logo';
import { siteNavLabels } from '../lib/siteNavLabels';
import { core, paths } from '../lib/siteMenu';
import menuCopy from '../lib/siteMenuCopy.json';
import { siteAccessibilityCopy } from '../lib/siteAccessibilityCopy';
import { brandClauses } from '../lib/brandSignature';
import './SiteFooter.css';

function FooterGroup({ label, href, children }: { label: string; href?: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const parent = href && <a href={href}>{label}<ArrowRight size={15} aria-hidden/></a>;
  return <section>
    <h3>{parent || label}</h3>
    <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>
      {label}<ChevronDown size={18} aria-hidden/>
    </button>
    <div id={id} data-expanded={expanded}>
      {parent && <div className="footer-parent">{parent}</div>}
      {children}
    </div>
  </section>;
}

export function SiteFooter() {
  const { messages, locale, setLocale } = useLocale();
  const chromeCopy = siteAccessibilityCopy[locale];
  const labels = siteNavLabels[locale];
  const [headline, tagline, outcome] = brandClauses[locale];
  const url = (path: string) => getMarketingUrl(path, locale);
  const list = (group: keyof typeof paths) => <ul>{paths[group].map((path, i) =>
    <li key={path}><a href={url(path)}>{group === 'core' ? core[i] : menuCopy[locale][group][i]}</a></li>
  )}</ul>;

  return (
    <footer onClickCapture={rememberPricingStepForReturn} className="pricing-footer">
      <div className="footer-inner">
        <div className="footer-signature">
          <a href={url('/')} aria-label={chromeCopy.home}><Logo size="lg"/></a>
          <p><span>{headline}</span>{' '}<span>{tagline}</span>{' '}<em>{outcome}</em></p>
          <div className="footer-social">
              <a
                href="https://x.com/sundae_io"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sundae · X"
              >
                <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/company/sundae-io/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sundae · LinkedIn"
              >
                <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/@Sundae_io"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Sundae · YouTube"
              >
                <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
          </div>
        </div>
        <nav aria-label={chromeCopy.footer} className="footer-directory">
          <FooterGroup label="Sundae Core" href={url('/core')}>{list('core')}</FooterGroup>
          <FooterGroup label="Sundae Crew" href={url('/crew')}>{list('crew')}</FooterGroup>
          <FooterGroup label={labels.solutions} href={url('/solutions')}>{list('segments')}{list('roles')}</FooterGroup>
          <FooterGroup label={labels.resources} href={url('/resources')}>{list('resources')}</FooterGroup>
          <FooterGroup label={locale === 'en' ? 'Company' : labels.about}>
            <a href={url('/why-sundae')}>{labels.whySundae}</a>
            <a href={url('/about')}>{labels.about}</a>
            <a href={url('/contact')}>{messages.footer.contact}</a>
            <a href={url('/demo')}>{messages.footer.demo}</a>
          </FooterGroup>
          <FooterGroup label={locale === 'en' ? 'Product' : labels.products} href={url('/product')}>
            <Link to="/">{labels.pricing}</Link>
            <Link to="/simulator">{messages.header.simulator}</Link>
            <a href={url('/core')}>Sundae Core</a>
            <a href={url('/crew')}>Sundae Crew</a>
          </FooterGroup>
        </nav>
        <div className="footer-legal">
          <label><Globe2 size={15} aria-hidden/>
            <select aria-label={chromeCopy.language} value={locale} onChange={event => setLocale(event.target.value as PricingLocale)}>
              {supportedLocales.map(value => <option key={value} value={value}>{localeNames[value]}</option>)}
            </select>
          </label>
          <p>&copy; {new Date().getFullYear()} {LEGAL.legalName}</p>
          <div><a href={url('/privacy')}>{messages.footer.privacy}</a><a href={url('/terms')}>{messages.footer.terms}</a></div>
        </div>
      </div>
    </footer>
  );
}
