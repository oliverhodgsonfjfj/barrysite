// Calculations behind the company car, corporation tax, payslip and inheritance tax calculators.
// Every rate comes from ./taxRates so the yearly update happens in one file.
import { incomeTax, nationalInsurance, corporationTax, companyCar, payroll, inheritanceTax, incomeTaxOn, personalAllowanceFor } from './taxRates';

const pos = (n: number) => Math.max(0, Number.isFinite(n) ? n : 0);

// ---------- Company car ----------

export type CarFuel = 'petrol' | 'diesel' | 'diesel-rde2' | 'electric';

/** Appropriate percentage for a company car, 2026/27 (EIM24705). */
export function carPercentage(fuel: CarFuel, co2: number, electricRange = 0): number {
  const c = fuel === 'electric' ? 0 : Math.floor(pos(co2));
  let pct: number;
  if (c === 0) pct = companyCar.zeroEmission;
  else if (c <= 50) pct = companyCar.lowEmissionByRange.find(([min]) => pos(electricRange) >= min)![1];
  else if (c < companyCar.stepFrom) pct = [...companyCar.bands].reverse().find(([min]) => c >= min)![1];
  else pct = 0.21 + Math.floor((c - companyCar.stepFrom) / 5) / 100;
  if (fuel === 'diesel' && c > 0) pct += companyCar.dieselSupplement;
  return Math.min(companyCar.maximum, Math.round(pct * 100) / 100);
}

export interface CarInput {
  listPrice: number; capitalContribution: number; fuel: CarFuel; co2: number; electricRange: number;
  privateUseContribution: number; fuelProvided: boolean; taxRate: number;
}

export function carBenefit(i: CarInput) {
  const percentage = carPercentage(i.fuel, i.co2, i.electricRange);
  const contribution = Math.min(pos(i.capitalContribution), companyCar.capitalContributionCap);
  const priceForTax = pos(pos(i.listPrice) - contribution);
  const car = pos(priceForTax * percentage - pos(i.privateUseContribution));
  // Electricity is not a fuel for this charge, so a fully electric car has no fuel benefit.
  const fuel = i.fuelProvided && i.fuel !== 'electric' ? companyCar.fuelBenefitMultiplier * percentage : 0;
  const total = car + fuel;
  return { percentage, priceForTax, carBenefit: car, fuelBenefit: fuel, total, employeeTax: total * i.taxRate, class1A: total * companyCar.class1ARate };
}

// ---------- Corporation tax ----------

/** Corporation tax for one accounting period, with limits shared between associated companies and scaled for short periods. */
export function corporationTaxDetail(profit: number, associatedCompanies = 0, months = 12) {
  const p = pos(profit);
  const share = (Math.min(12, Math.max(1, months)) / 12) / (1 + Math.floor(pos(associatedCompanies)));
  const lower = corporationTax.lowerLimit * share;
  const upper = corporationTax.upperLimit * share;
  const { smallProfitsRate, mainRate, marginalReliefFraction } = corporationTax;
  let tax: number, marginalRelief = 0, band: 'small' | 'marginal' | 'main';
  if (p <= lower) { tax = p * smallProfitsRate; band = 'small'; }
  else if (p >= upper) { tax = p * mainRate; band = 'main'; }
  else { marginalRelief = (upper - p) * marginalReliefFraction; tax = p * mainRate - marginalRelief; band = 'marginal'; }
  return { profit: p, lower, upper, tax, marginalRelief, band, effectiveRate: p > 0 ? tax / p : 0, afterTax: p - tax };
}

// ---------- Payslip ----------

export interface TaxCode { ok: boolean; scottish: boolean; kind: 'allowance' | 'flat' | 'none'; allowance: number; flatRate: number; standard: boolean }

/** Reads the common PAYE tax codes: 1257L, K codes, 0T, BR, D0, D1, NT, with an S or C prefix. */
export function parseTaxCode(raw: string): TaxCode {
  let code = (raw || '').toUpperCase().replace(/\s+/g, '').replace(/(W1|M1|X)$/, '');
  const base: TaxCode = { ok: true, scottish: false, kind: 'allowance', allowance: incomeTax.personalAllowance, flatRate: 0, standard: false };
  if (/^[SC]/.test(code)) { base.scottish = code[0] === 'S'; code = code.slice(1); }
  let m: RegExpMatchArray | null;
  if (code === 'NT') return { ...base, kind: 'none', allowance: 0 };
  if (code === '0T') return { ...base, allowance: 0 };
  if (!base.scottish && (code === 'BR' || code === 'D0' || code === 'D1')) {
    const r = incomeTax.rates;
    return { ...base, kind: 'flat', allowance: 0, flatRate: code === 'BR' ? r.basic : code === 'D0' ? r.higher : r.additional };
  }
  if ((m = code.match(/^K(\d{1,5})$/))) return { ...base, allowance: -Number(m[1]) * 10 };
  if ((m = code.match(/^(\d{1,5})[LMNT]$/))) return { ...base, allowance: Number(m[1]) * 10 + 9, standard: code === '1257L' };
  return { ...base, ok: false, standard: true };
}

function bandedTax(taxable: number, bands: [number, number][]): number {
  let tax = 0, floor = 0;
  for (const [top, rate] of bands) {
    if (taxable <= floor) break;
    tax += (Math.min(taxable, top) - floor) * rate;
    floor = top;
  }
  return tax;
}

export type LoanPlan = 'none' | keyof typeof payroll.studentLoan.plans;
export interface PayslipInput {
  annualGross: number; frequency: 'month' | 'week'; taxCode: string; scottish: boolean;
  pensionPercent: number; loanPlan: LoanPlan; postgraduateLoan: boolean;
}

/**
 * Estimated payslip. Income tax is worked out on the yearly figure and spread evenly; National Insurance and
 * student loans are worked out on each pay period with HMRC's weekly or monthly thresholds. Pension is treated
 * as a "net pay" workplace scheme: taken before income tax, but National Insurance is still due on it.
 */
export function payslip(i: PayslipInput) {
  const f = payroll[i.frequency];
  const gross = pos(i.annualGross);
  const code = parseTaxCode(i.taxCode);
  const scottish = i.scottish || code.scottish;
  const pension = gross * Math.min(100, pos(i.pensionPercent)) / 100;
  const taxablePay = gross - pension;

  // On the standard 1257L code we taper the allowance above £100,000 ourselves, as HMRC would by changing the code.
  const allowance = code.standard ? personalAllowanceFor(taxablePay) : code.allowance;
  const taxable = pos(taxablePay - allowance);
  let tax = 0;
  if (code.kind === 'flat') tax = taxablePay * code.flatRate;
  else if (code.kind === 'allowance') tax = scottish ? bandedTax(taxable, payroll.scottishBands) : incomeTaxOn(taxablePay, allowance);

  const pay = gross / f.periods;
  const { main, upper } = nationalInsurance.employee;
  const niPeriod = pos(Math.min(pay, f.upperEarningsLimit) - f.primaryThreshold) * main + pos(pay - f.upperEarningsLimit) * upper;
  const employerNiPeriod = pos(pay - f.secondaryThreshold) * nationalInsurance.employer.rate;
  const sl = payroll.studentLoan;
  const plan = i.loanPlan === 'none' ? null : sl.plans[i.loanPlan];
  const loanPeriod = plan ? Math.floor(pos(pay - plan[i.frequency]) * sl.rate) : 0;
  const pgPeriod = i.postgraduateLoan ? Math.floor(pos(pay - sl.postgraduate[i.frequency]) * sl.postgraduate.rate) : 0;

  const year = {
    gross, pension, tax, ni: niPeriod * f.periods, studentLoan: (loanPeriod + pgPeriod) * f.periods,
    employerNi: employerNiPeriod * f.periods, takeHome: 0,
  };
  year.takeHome = gross - pension - tax - year.ni - year.studentLoan;
  const period = Object.fromEntries(Object.entries(year).map(([k, v]) => [k, v / f.periods])) as typeof year;
  return { year, period, periods: f.periods, allowance, scottish, codeOk: code.ok, tapered: code.standard && allowance < incomeTax.personalAllowance };
}

// ---------- Inheritance tax ----------

export interface IhtInput {
  estate: number; // everything owned, less debts and funeral costs
  toSpouse: number; // left to a husband, wife or civil partner (exempt)
  toCharity: number; // left to charity (exempt)
  homeToDescendants: number; // value of the home left to children or grandchildren
  widowed: boolean; // late spouse's unused thresholds are transferred in full
}

/**
 * Inheritance tax on death, simple case. Residence nil rate band: lower of the home's value and the band,
 * tapered above £2 million. 36% rate: charity gift is at least 10% of the baseline amount, which is the
 * estate after the spouse exemption and nil rate band but before the charity gift and the residence band
 * (IHTA 1984 Sch 1A para 5; HMRC manual IHTM45002).
 */
export function inheritanceTaxOn(i: IhtInput) {
  const t = inheritanceTax;
  const estate = pos(i.estate);
  const toSpouse = Math.min(pos(i.toSpouse), estate);
  const toCharity = Math.min(pos(i.toCharity), estate - toSpouse);
  const chargeable = estate - toSpouse - toCharity;
  const multiple = i.widowed ? 2 : 1;
  const nilRateBand = t.nilRateBand * multiple;
  const maxResidence = pos(t.residenceNilRateBand * multiple - pos(estate - t.taperThreshold) / 2);
  const residenceBand = Math.min(maxResidence, pos(i.homeToDescendants), chargeable);
  const taxable = pos(chargeable - residenceBand - nilRateBand);
  const baseline = pos(estate - toSpouse - nilRateBand);
  const charityNeeded = baseline * t.charityShare;
  const reduced = toCharity > 0 && baseline > 0 && toCharity >= charityNeeded;
  const rate = reduced ? t.charityRate : t.rate;
  const tax = taxable * rate;
  return { estate, toSpouse, toCharity, chargeable, nilRateBand, residenceBand, maxResidence, taxable, rate, reduced, charityNeeded, tax, passedOn: estate - tax, effectiveRate: estate > 0 ? tax / estate : 0 };
}
