// Run from the project root with jsdom 29 available via NODE_PATH or installed locally:
// npm install --no-save --package-lock=false jsdom@29
// node --test scripts/pricing-interactions.mjs
//
// Run the React entry point in a fresh DOM per visit. The published catalog fixture
// replaces HTTP. Viewport values select the corresponding controls in the DOM.
// Browser rendering, responsive layout and native modal behavior need visual-matrix.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'

const { JSDOM, VirtualConsole } = createRequire(import.meta.url)('jsdom')
const catalog = readFileSync('__tests__/fixtures/published-policy-20261010.json', 'utf8')
const origin = 'https://pricing.sundae.io'
const { outputFiles } = await build({
  entryPoints: ['src/main.tsx'], bundle: true, write: false, format: 'iife',
  target: 'es2022', jsx: 'automatic', loader: { '.css': 'empty' },
  define: {
    'process.env.NODE_ENV': '"production"',
    'import.meta.env': JSON.stringify({ MODE: 'test', VITE_PRICING_CATALOG_URL: origin, VITE_REQUIRE_LIVE_PRICING: 'true' }),
  },
})

const id = name => `[data-testid="${name}"]`
const total = id('decision-total')
const basket = id('basket-total')
const locationInput = id('location-count')
const step = index => `.buyer-progress button:nth-child(${index})[aria-current="step"]`

async function visit(t, { mobile, theme, path = '/', offline = false }) {
  const errors = []
  const requests = []
  const virtualConsole = new VirtualConsole()
    .on('jsdomError', e => errors.push(e.cause?.stack || e.stack))
    .on('error', (...args) => errors.push(args.join(' ')))
  const { window: w } = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: new URL(path, origin).href, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole,
  })
  const doc = w.document
  let reduceMotion = false
  t.after(() => {
    w.close()
    assert.deepEqual(errors, [])
    assert.deepEqual(requests, [origin + '/api/pricing/catalog/active'])
  })
  Object.assign(w, {
    TextEncoder, TextDecoder, Request, Response, Headers, structuredClone,
    innerWidth: mobile ? 390 : 1280, innerHeight: mobile ? 844 : 720,
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    scrollTo() {},
    matchMedia(query) {
      if (query.includes('prefers-reduced-motion: reduce')) return { matches: reduceMotion }
      const width = query.match(/(min|max)-width:\s*(\d+)px/)
      const matches = width ? (width[1] === 'min' ? w.innerWidth >= +width[2] : w.innerWidth <= +width[2])
        : query.includes('prefers-color-scheme: ' + theme)
      return { media: query, matches, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }
    },
    async fetch(url) {
      const { origin, pathname } = new URL(url)
      requests.push(origin + pathname)
      return new Response(offline ? null : catalog, { status: offline ? 503 : 200 })
    },
  })
  w.HTMLElement.prototype.scrollIntoView = () => {}
  w.HTMLDialogElement.prototype.showModal ??= function () { this.open = true }
  w.HTMLDialogElement.prototype.close ??= function () { this.open = false }
  w.localStorage.setItem('sundae-theme', theme)
  w.eval(outputFiles[0].text)

  const find = selector => doc.querySelector(selector)
  function get(selector) {
    const element = find(selector)
    assert.ok(element, 'Missing ' + selector)
    return element
  }
  async function wait(selector) {
    const end = Date.now() + 4000
    while (!find(selector)) {
      if (errors.length || Date.now() >= end) {
        assert.fail(`Waiting for ${selector}: ${errors.join('\n') || doc.body.textContent.slice(0, 500)}`)
      }
      await delay(10)
    }
    return get(selector)
  }
  async function click(selector) {
    const element = get(selector)
    assert.ok(!element.disabled, selector + ' disabled')
    element.click()
    await delay(0)
  }
  async function select(selector, value) {
    const control = get(selector)
    control.value = value
    assert.equal(control.value, value)
    control.dispatchEvent(new w.Event('change', { bubbles: true }))
    await delay(0)
  }
  async function enterNumber(selector, count) {
    const input = get(selector)
    input.focus()
    // Use the native setter to emulate a keystroke without changing React's value tracker.
    const { set } = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value')
    set.call(input, String(count))
    input.dispatchEvent(new w.Event('input', { bubbles: true }))
    await delay(0)
    input.blur()
    await delay(0)
  }
  const locations = count => enterNumber(locationInput, count)
  const core = name => mobile ? select(id('mobile-core-plan'), name) : click(id('select-' + name))
  const text = selector => get(selector).textContent.trim()
  const url = selector => new URL(get(selector).href)
  await wait('html.' + theme + ' header')
  const motion = reduced => { reduceMotion = reduced }
  return { w, doc, find, get, wait, click, select, locations, enterNumber, core, text, url, motion }
}

for (const mobile of [true, false]) for (const theme of ['light', 'dark']) {
  const viewport = mobile ? '390x844' : '1280x720'
  const variant = { mobile, theme }
  test(`${viewport} ${theme} • consent, theme, Core comparison, refinement, review and handoff`, async t => {
    const { w, doc, find, get, wait, click, select, locations, enterNumber, core, text, url, motion } = await visit(t, variant)
    await wait('.pricing-workbench ' + locationInput)
    await click('.pricing-cookie-banner button')
    assert.equal(w.localStorage.getItem('sundae_cookie_consent'), 'declined')
    assert.equal(find('.pricing-cookie-banner'), null)
    const menu = '#pricing-site-menu'
    const opener = '[aria-controls="pricing-site-menu"]'
    if (mobile) {
      await click(opener)
      assert.equal(get(opener).getAttribute('aria-expanded'), 'true')
      assert.ok(get(menu).open)
      assert.equal(doc.body.style.overflow, 'hidden')
    }
    const toggle = (mobile ? menu : 'header') + ' ' + id('theme-toggle')
    for (const choice of [theme === 'light' ? 'dark' : 'light', theme]) {
      await click(toggle)
      assert.ok(doc.documentElement.classList.contains(choice))
      assert.equal(get(toggle).getAttribute('aria-pressed'), String(choice === 'dark'))
      assert.equal(w.localStorage.getItem('sundae-theme'), choice)
      assert.ok(doc.cookie.includes('sundae_theme=' + choice))
    }
    if (mobile) {
      await click(menu + ' button[aria-label="Close menu"]')
      assert.ok(!get(menu).open)
      assert.equal(doc.body.style.overflow, '')
    }
    const demo = mobile ? '.mobile-demo' : 'header a[href*="/demo"]'
    assert.ok(!url(demo).searchParams.has('cfg'))
    await click('.decision-actions .pricing-primary')
    assert.equal(doc.activeElement, get(locationInput))
    await locations(0)
    assert.equal(find(total), null)
    await locations(5)
    await wait(total)
    await core('core_margin')
    assert.match(text(total), /\$2,630/)
    assert.match(text('.estimate-name'), /Margin.*5 locations/i)
    assert.match(text(id('decision-average')), /\$526/)
    await click(id('plan-comparison-details') + ' summary')
    if (mobile) {
      await select(id('comparison-plan'), 'core_growth')
      assert.match(text('.compare-pair > div:last-child bdi'), /\$2,965/)
      assert.match(text(total), /\$2,630/)
      assert.match(text('.estimate-name'), /Margin/)
      await click('.compare-apply')
    } else {
      assert.ok(doc.querySelectorAll('.comparison-table td[data-package="core_growth"]').length > 1)
      await core('core_growth')
    }
    assert.match(text(total), /\$2,965/)
    assert.match(text('.estimate-name'), /Growth/)
    await core('core_margin')
    await click(mobile ? '.compact-refine' : '.decision-actions .pricing-secondary')
    await wait(step(2))
    assert.equal(w.location.pathname, '/simulator')
    const model = id('business-model-hotel_fb')
    const delta = id('model-delta-hotel_fb')
    assert.match(text(delta), /\+\$735/)
    await click(model)
    assert.match(text(delta), /[-−]\$735/)
    assert.match(text(basket), /\$3,365/)
    await click(model)
    assert.match(text(basket), /\$2,630/)
    await click(model)
    await click('.step-actions .pricing-primary')
    await wait(step(3))
    assert.match(text(basket), /\$3,365/)
    await wait(id('roi-workspace'))
    const assumptions = get(id('roi-assumptions'))
    let behavior
    assumptions.scrollIntoView = options => { behavior = options.behavior }
    for (const reduced of [true, false]) {
      motion(reduced)
      assumptions.open = false
      await click('.roi-adjust-link')
      assert.ok(assumptions.open)
      assert.equal(doc.activeElement, assumptions.querySelector('summary'))
      assert.equal(behavior, reduced ? 'instant' : 'smooth')
    }
    const firstYear = text(id('roi-first-year-net'))
    await enterNumber(id('roi-setup-input'), 7777)
    assert.notEqual(text(id('roi-first-year-net')), firstYear)
    assert.match(text(basket), /\$3,365/)
    const cfg = url(demo).searchParams.get('cfg')
    const intent = JSON.parse(Buffer.from(cfg, 'base64url').toString())
    assert.equal(intent.locations, 5)
    assert.equal(intent.corePackage, 'core_margin')
    assert.deepEqual(intent.operatingModels, ['hotel_fb'])
    for (const [selector, path] of [['.pricing-primary', '/demo'], ['.pricing-secondary', '/get-started']]) {
      const handoff = url('.next-step-panel ' + selector)
      assert.equal(handoff.pathname, path)
      assert.equal(handoff.searchParams.get('source'), 'pricing-configurator')
      assert.equal(handoff.searchParams.get('cfg'), cfg)
    }
    await click('.quote-utilities button')
    const share = new URL((await wait('.next-step-panel input[readonly]')).value)
    assert.equal(share.pathname, '/simulator')
    assert.equal(share.searchParams.get('cfg'), cfg)
    await click('.start-over')
    await wait('.pricing-workbench ' + locationInput)
    assert.equal(get(locationInput).value, '')
    assert.equal(find(total), null)
    const reopened = await visit(t, { ...variant, path: share.href })
    await reopened.wait(step(3))
    assert.match(reopened.text(basket), /\$3,365/)
    assert.ok(!reopened.w.location.search.includes('cfg='))
  })
  test(`${viewport} ${theme} • Crew headcount, payroll, combined basket, term discount and locale`, async t => {
    const { doc, wait, click, select, locations, enterNumber, core, text, url } = await visit(t, variant)
    await wait('.pricing-workbench ' + locationInput)
    await click('.pricing-cookie-banner button')
    await click(id('pricing-tab-crew'))
    await locations(3)
    if (mobile) await select(id('mobile-crew-plan'), 'operating_suite')
    else await click(id('preset-operating_suite'))
    assert.match(text(total), /\$697/)
    await click(mobile ? '.compact-refine' : '.decision-actions .pricing-secondary')
    await wait(step(2))
    await enterNumber('#buyer-employees', 65)
    await select('#payroll-country', 'AE')
    await click('.step-actions .pricing-primary')
    await wait(step(3))
    assert.match(text(basket), /\$712/)
    assert.match(text(id('step-region')), /United Arab Emirates/)
    await click('[data-pricing-utilities] a')
    await wait('.pricing-workbench ' + locationInput)
    assert.match(text(total), /\$712/)
    await click(id('pricing-tab-both'))
    await core('core_margin')
    assert.match(text(id('selected-plan-summary')), /\$2,140/)
    await click(id('edit-crew-plan'))
    assert.match(text(id('selected-plan-summary')), /\$712/)
    assert.match(text(total), /\$2,852/)
    if (mobile) await click('[aria-controls="pricing-site-menu"]')
    const locale = mobile ? '#pricing-site-menu select' : 'header select'
    await select(locale, 'ar')
    await wait('html[dir="rtl"][lang="ar"]')
    assert.ok(doc.cookie.includes('sundae_locale=ar'))
    await select(locale, 'en')
    await wait('html[dir="ltr"][lang="en"]')
    if (mobile) await click('#pricing-site-menu button[aria-label="Close menu"]')
    await click(mobile ? '.compact-refine' : '.decision-actions .pricing-secondary')
    await wait(step(2))
    await enterNumber('#buyer-employees', 60)
    assert.match(text(basket), /\$2,837/)
    await click(id('commitment-details') + ' summary')
    await click(id('payment-term-annual_upfront'))
    await click('.step-actions .pricing-primary')
    await wait(step(3))
    assert.match(text(basket), /\$2,496\.56/)
    assert.match(text(id('step-region')), /\$29,958\.72/)
    const cfg = url('.next-step-panel .pricing-primary').searchParams.get('cfg')
    const intent = JSON.parse(Buffer.from(cfg, 'base64url').toString())
    assert.equal(intent.layer, 'both')
    assert.equal(intent.employees, 60)
    assert.equal(intent.payrollCountry, 'AE')
    assert.equal(intent.billingCycle, 'annual_upfront')
  })

  test(`${viewport} ${theme} • invalid share URL, 250-location proposal and recovery`, async t => {
    const { w, wait, click, text, find, locations, url } = await visit(t, { ...variant, path: '/simulator?cfg=bad!' })
    await wait('.intent-warning[role="alert"]')
    assert.ok(!w.location.search.includes('cfg='))
    await wait(step(1))
    await locations(250)
    await click('.buyer-progress button:nth-child(3)')
    await wait(step(3))
    assert.match(text(basket), /Contact Sales/i)
    assert.equal(find('.next-step-panel .pricing-secondary'), null)
    assert.equal(url('.next-step-panel .pricing-primary').pathname, '/demo')
    assert.equal(find(id('roi-workspace')), null)
    await click('.start-over')
    await wait('.pricing-workbench ' + locationInput)
    await locations(1)
    await click('.decision-actions .pricing-primary')
    await wait(step(3))
    assert.match(text(basket), /\$/)
    assert.equal(url('.next-step-panel .pricing-secondary').pathname, '/get-started')
  })

  test(`${viewport} ${theme} • catalog failure suppresses prices and configuration links`, async t => {
    const { wait, find, text, url } = await visit(t, { ...variant, offline: true })
    await wait('main button:enabled')
    assert.match(text('main h1'), /temporarily unavailable/i)
    assert.match(text('main button'), /Try again/i)
    assert.equal(find(total), null)
    assert.ok(!url('.mobile-demo').searchParams.has('cfg'))
  })
}

for (const mobile of [true,false]) test(`${mobile ? 'Drawer' : 'Desktop'} navigation • overview links, keyboard order, dismissal and RTL`, async t => {
  const { w, doc, get, wait, click, select, locations, text, url } = await visit(t,{mobile,theme:mobile?'light':'dark'})
  await wait(locationInput)
  await locations(5)
  const before = text(total)
  if (mobile) await click('[aria-controls="pricing-site-menu"]')
  const nav = '[data-site-navigation="' + (mobile ? 'mobile' : 'desktop') + '"]'
  const group = key => nav + ' [data-menu="' + key + '"]'
  const trigger = key => group(key) + ' > button'
  const press = async (element,key) => {
    element.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}))
    await delay(35)
  }
  for (const [key,overview,child] of [['products','/product','/crew/payroll'],['solutions','/solutions','/solutions/hr-teams'],['resources','/resources','/resources/product-walkthroughs']]) {
    const opener = get(trigger(key))
    opener.focus()
    await press(opener,'ArrowDown')
    assert.equal(opener.getAttribute('aria-expanded'),'true')
    assert.equal(doc.activeElement,get(group(key)+' .price-overview'))
    assert.equal(url(group(key)+' .price-overview').pathname,overview)
    assert.ok(get(group(key)+' a[href$="'+child+'"]'))
    await press(doc.activeElement,'ArrowUp')
    assert.equal(doc.activeElement,[...get(group(key)).querySelectorAll('a')].at(-1))
    await press(doc.activeElement,'Escape')
    assert.equal(doc.activeElement,opener)
    assert.equal(opener.getAttribute('aria-expanded'),'false')
  }
  await click(trigger('products'))
  await click(trigger('solutions'))
  assert.equal(get(trigger('products')).getAttribute('aria-expanded'),'false')
  assert.equal(get(trigger('solutions')).getAttribute('aria-expanded'),'true')
  await select(mobile?'#pricing-site-menu select':'header select','ar')
  await click(trigger('resources'))
  assert.equal(url(group('resources')+' .price-overview').pathname,'/ar/resources')
  await press(get(trigger('resources')),'ArrowRight')
  assert.equal(doc.activeElement,get(nav+' > a[href$="/ar/why-sundae"]'))
  await select(mobile?'#pricing-site-menu select':'header select','en')
  assert.equal(text(total),before)
})
