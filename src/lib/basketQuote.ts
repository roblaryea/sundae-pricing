import { reviewing, terms, launchSetup } from "./launchReview";
import { corePackages, detectClientType, requiresEnterpriseQuote } from '../data/pricing';
import { calculateFullPrice, applyDiscounts, resolveImplementationFee } from './pricingEngine';
import { computeCrewQuote } from './crewPricing';
import { crewSkus } from '../data/pricing';
import { SELF_SERVE_EMPLOYEE_LIMIT } from './pricingIntent';
import type { PricingIntent } from './pricingIntent';

/** One calculation for overview, review, PDF, demo and share. No eligibility grants. */
export function calculateBasketQuote(config: PricingIntent) {
  const profile = { type: detectClientType(config.locations), isEarlyAdopter: false, isFranchise: false, brandCount: 1, billingCycle: config.billingCycle };
  const core = config.layer === 'crew' ? null : calculateFullPrice({
    layer: 'core', corePackage: config.corePackage, locations: config.locations,
    addOns: config.addOns, watchtower: config.watchtowerModules,
    crossIntelligence: config.crossIntelligence === 'none' ? undefined : config.crossIntelligence,
    clientProfile: profile,
  });
  const crewLimitExceeded = config.layer !== 'core' && config.crewSkus.some((id) => {
    const limit = crewSkus[id].caps.maxLocations;
    return limit !== null && config.locations > limit;
  });
  // Never price only part of an estate when a saved/shared plan becomes
  // ineligible. All buyer actions require an eligible Crew selection first.
  const crew = config.layer === 'core' || crewLimitExceeded ? null : computeCrewQuote(config.crewSkus, config.locations);
  const allowance = crew?.employeeAllowancePerLocation ?? 0;
  const rate = crew ? Math.max(0, ...crew.selectedSkus.map((id) => crewSkus[id].caps.perEmployeeOverageUsd)) : 0;
  const includedEmployees = allowance * config.locations;
  const excessEmployees = crew && config.employees !== null ? Math.max(0, config.employees - includedEmployees) : 0;
  // Employee expansions are not discounted; backend pools slots and charges once.
  const employeeOverage = excessEmployees * rate;
  const subtotal = (core?.subtotal ?? 0) + (crew?.monthly ?? 0);
  const net = applyDiscounts(subtotal, profile, config.locations);
  const monthly = Math.round((net.total + employeeOverage) * 100) / 100;
  const implementation = resolveImplementationFee([...(core ? [core.implementation.classId] : []), ...(crew ? [crew.implementation.classId] : [])]);
  const specialistScoping = config.addOns.some((id) => id.startsWith('concept_'));
  const payrollNeedsScoping = Boolean(crew?.selectedSkus.includes('crew_payroll'));
  const employeeLimitExceeded = Boolean(crew && config.employees !== null && config.employees > SELF_SERVE_EMPLOYEE_LIMIT);
  const enterprise = requiresEnterpriseQuote(config.locations) || employeeLimitExceeded;
  const needsCrewSelection = config.layer !== 'core' && (config.crewSkus.length === 0 || crewLimitExceeded);
  const setup = reviewing && !enterprise && !needsCrewSelection
    ? launchSetup(core ? config.corePackage : null, crew, config.locations) : null;
  if (reviewing && !enterprise && !needsCrewSelection && !setup) implementation.requiresScoping = true;
  if (setup) Object.assign(implementation,{fee:setup.fee,requiresScoping:false,isFloor:false});
  // The default quote rolls remaining sites out on conversion. Never infer an
  // employee distribution for a partial estate from a group-wide headcount.
  const initialCore = setup && core && setup.initial < config.locations
    ? calculateFullPrice({ layer:'core', corePackage:config.corePackage, locations:setup.initial,
      addOns:config.addOns, watchtower:config.watchtowerModules,
      crossIntelligence:config.crossIntelligence==='none'?undefined:config.crossIntelligence, clientProfile:profile })
    : core;
  const options = initialCore ? initialCore.subtotal - initialCore.breakdown[0].price : 0;
  const optionCharge = Math.round(options*terms.launchEligibleAddonPercentOfList)/100;
  const staffUnknown = Boolean(crew && (config.employees === null || setup?.initial !== config.locations));
  const months = terms.launchCalendarMonths;
  const launch = setup && config.billingCycle !== 'two_year_upfront' ? {
    ...setup, months, optionCharge, staffUnknown,
    credits: initialCore ? Math.floor(initialCore.aiCreditsTotal*terms.launchCreditGrantPercent/100) : null,
    monthly: optionCharge + (staffUnknown ? 0 : employeeOverage),
    total: Math.round((setup.fee + months*(optionCharge+(staffUnknown?0:employeeOverage)) + terms.paidCalendarMonths*monthly)*100)/100,
  } : null;
  const cadenceMonths = config.billingCycle === 'two_year_upfront' ? 24 : config.billingCycle === 'annual_upfront' ? (launch ? terms.paidCalendarMonths : 12) : config.billingCycle === 'annual_quarterly' ? 3 : 1;
  return {
    launch, core, crew, subtotal, monthly, annual: monthly * 12,
    averageMonthlyPerLocation: config.locations > 1 && !enterprise && !needsCrewSelection ? Math.round(monthly / config.locations * 100) / 100 : null,
    cadenceMonths, paymentAmount: Math.round(monthly * 100) * cadenceMonths / 100,
    discounts: net.discounts, implementation,
    includedEmployees, excessEmployees, employeeOverage, employeeRate: rate,
    workforceUnknown: Boolean(crew && config.employees === null), specialistScoping, payrollNeedsScoping,
    enterprise, employeeLimitExceeded, needsCrewSelection, crewLimitExceeded,
    includedForesight: config.layer !== 'crew' && corePackages[config.corePackage].includesForesight === true,
    lines: [ ...(core?.breakdown ?? []), ...(crew?.lines.map((l) => ({ item: l.label, price: l.monthly })) ?? []) ],
  };
}
export type BasketQuote = ReturnType<typeof calculateBasketQuote>;
