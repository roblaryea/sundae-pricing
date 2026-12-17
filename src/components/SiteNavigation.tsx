import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLocale } from '../contexts/LocaleContext';
import { getMarketingUrl } from '../config/legal';
import { siteNavLabels, siteNavLinks } from '../lib/siteNavLabels';
// Ordered names from marketing getWebsiteMessages, crewNavLocales,
// operatorNavigationCopy and product-walkthroughs, plus pricing-only az/ru/pap.
import menuCopy from '../lib/siteMenuCopy.json';
import './SiteNavigation.css';

const core = ['Pulse','Benchmarks','Watchtower','Insights','Ask Sundae','Foresight','Profit Recovery'];
const paths = {
  core: ['/product/pulse','/product/benchmarking','/product/watchtower','/product/insights','/product/intelligence','/product/foresight','/product/recovery'],
  crew: ['/crew/scheduling','/crew/time-attendance','/crew/payroll','/crew/people','/crew/people-intelligence','/restaurant-task-management','/restaurant-logbook','/restaurant-tip-management'],
  segments: ['/solutions/multi-location-groups','/solutions/franchises','/solutions/cloud-kitchens','/solutions/hospitality-operators'],
  roles: ['/solutions/regional-managers','/solutions/finance-teams','/solutions/marketing-teams','/solutions/c-suite-executives','/solutions/technology-teams','/solutions/hr-teams'],
  resources: ['/resources/product-walkthroughs','/blog','/docs','/results','/faq','/tools'],
};
type Group = 'products' | 'solutions' | 'resources';
type Props = { mobile?: boolean; isSimulator: boolean; close: () => void };

export function SiteNavigation({ mobile = false, isSimulator, close }: Props) {
  const { locale } = useLocale();
  const labels = siteNavLabels[locale];
  const copy = menuCopy[locale];
  const [active, setActive] = useState<Group | null>(null);
  const nav = useRef<HTMLElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const preview = useRef<Group | null>(null);
  const cancel = useCallback(() => window.clearTimeout(timer.current), []);
  const dismiss = useCallback(() => { cancel(); setActive(null); preview.current = null; }, [cancel]);
  const follow = () => { dismiss(); close(); };
  const mode = mobile ? 'mobile' : 'desktop';

  useEffect(() => {
    const outside = (event: Event) => {
      if (!nav.current?.contains(event.target as Node)) dismiss();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      cancel();
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [cancel,dismiss]);

  const handleKey = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    const group = target.closest<HTMLElement>('[data-menu]')?.dataset.menu as Group | undefined;
    const key = event.key;
    if (key === 'Escape' && active) {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
      nav.current?.querySelector<HTMLButtonElement>(`[data-menu="${active}"] > button`)?.focus();
    } else if (group && (key === 'ArrowUp' || key === 'ArrowDown')) {
      event.preventDefault();
      cancel();
      preview.current = null;
      setActive(group);
      requestAnimationFrame(() => {
        const links = Array.from(nav.current?.querySelectorAll<HTMLAnchorElement>(`[data-menu="${group}"] a`) ?? []);
        const index = links.indexOf(target as HTMLAnchorElement);
        const next = key === 'ArrowDown' ? index + 1 : index < 0 ? -1 : index - 1;
        links.at(next % links.length)?.focus();
      });
    } else if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault();
      dismiss();
      const triggers = Array.from(nav.current?.querySelectorAll<HTMLElement>(':scope > a, :scope > div > button') ?? []);
      const current = triggers.findIndex(item => item === target || item.parentElement?.dataset.menu === group && group !== undefined);
      const forward = (key === 'ArrowRight') !== (document.documentElement.dir === 'rtl');
      triggers.at((current + (forward ? 1 : -1)) % triggers.length)?.focus();
    }
  };

  const linkTo = (href: string, label: string, kind?: string) =>
    <a key={href} href={getMarketingUrl(href,locale)} className={kind} onClick={follow}>
      {label}{kind && <ArrowRight size={17} aria-hidden/>}
    </a>;
  const list = (key: keyof typeof paths) => paths[key].map((path,i) => linkTo(path, key === 'core' ? core[i] : copy[key][i]));

  return <nav ref={nav} aria-label={labels.openMenu} data-site-navigation={mode}
    className={mobile ? 'price-nav-mobile' : 'price-nav-desktop hidden xl:flex'} onKeyDown={handleKey}
    onBlur={event => { if (!mobile && !event.currentTarget.contains(event.relatedTarget)) dismiss(); }}
    onFocus={event => { if (!mobile && active && event.target.closest<HTMLElement>('[data-menu]')?.dataset.menu !== active) dismiss(); }}>
    {siteNavLinks.map(link => {
      const id = link.key;
      if (id === 'pricing') return <Link key={id} to="/" aria-current={isSimulator ? 'location' : 'page'} onClick={follow}>{labels.pricing}</Link>;
      if (id === 'whySundae') return linkTo(link.path,labels[id]);
      const open = active === id;
      const panel = `price-${mode}-${id}`;
      return <div key={id} data-menu={id}
        onPointerEnter={event => {
          if (mobile || event.pointerType !== 'mouse' || open) return;
          cancel();
          timer.current = window.setTimeout(() => { preview.current = id; setActive(id); },150);
        }}
        onPointerLeave={event => {
          cancel();
          if (!mobile && event.pointerType === 'mouse' && open && !event.currentTarget.querySelector('.price-sheet')?.contains(document.activeElement)) dismiss();
        }}>
        <button type="button" aria-controls={panel} aria-expanded={open} onClick={event => {
          cancel();
          const pinned = preview.current === id && event.detail > 0;
          preview.current = null;
          setActive(open && !pinned ? null : id);
        }}>{labels[id]}<ChevronDown size={mobile ? 18 : 14} aria-hidden/></button>
        <div id={panel} className="price-panel" hidden={!open}>
          {open && <div className="price-sheet">
            {linkTo(link.path,labels[id],'price-overview')}
            {id === 'products' && <div className="price-columns">
              <div>{linkTo('/core','Sundae Core','price-product')}{list('core')}</div>
              <div>{linkTo('/crew','Sundae Crew','price-product')}{list('crew')}</div>
            </div>}
            {id === 'solutions' && <div className="price-columns">
              <div><h3>{copy.segment}</h3>{list('segments')}</div>
              <div><h3>{copy.role}</h3>{list('roles')}</div>
            </div>}
            {id === 'resources' && <>{list('resources')}{!mobile && linkTo('/about',labels.about)}</>}
          </div>}
        </div>
      </div>;
    })}
  </nav>;
}
