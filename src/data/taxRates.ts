// UK tax rates for the 2026/27 tax year (6 April 2026 to 5 April 2027). England, Wales and Northern Ireland
// income tax; Scotland sets its own income tax bands. The tax rates page and the sole trader or limited company
// calculator both read from this file, so update the figures here once a year.
//
// SIGN-OFF: drafted 4 Dec 2026 from GOV.UK and Autumn Budget 2025 figures. Barry (FCCA) to check before go-live.
// `checkedBy` is shown on the page; leave it empty until he has.
export const taxYear = {
  label: '2026/27',
  span: '6 April 2026 to 5 April 2027',
  checkedBy: '',
  checkedOn: '',
};

export const incomeTax = {
  personalAllowance: 12570,
  taperStart: 100000, // allowance falls by £1 for every £2 of income above this
  basicBand: 37700, // taxable income taxed at the basic rate (so the higher rate starts at £50,270 of income)
  additionalThreshold: 125140,
  rates: { basic: 0.2, higher: 0.4, additional: 0.45 },
};

export const dividends = {
  allowance: 500,
  rates: { basic: 0.1075, higher: 0.3575, additional: 0.3935 },
};

export const savings = {
  startingRateBand: 5000,
  startingRateLimit: 17570,
  personalSavingsAllowance: { basic: 1000, higher: 500, additional: 0 },
};

export const nationalInsurance = {
  employee: { threshold: 12570, upperLimit: 50270, main: 0.08, upper: 0.02 },
  employer: { threshold: 5000, rate: 0.15, employmentAllowance: 10500 },
  class4: { lowerLimit: 12570, upperLimit: 50270, main: 0.06, upper: 0.02 },
};

export const corporationTax = {
  smallProfitsRate: 0.19,
  mainRate: 0.25,
  lowerLimit: 50000,
  upperLimit: 250000,
  marginalReliefFraction: 3 / 200,
};

export const capitalGains = {
  annualExemptAmount: 3000,
  rates: { basic: 0.18, higher: 0.24 },
  badrRate: 0.18,
  badrLifetimeLimit: 1000000,
};

export const vat = {
  standardRate: 0.2,
  reducedRate: 0.05,
  registrationThreshold: 90000,
  deregistrationThreshold: 88000,
};

export const other = {
  isaAllowance: 20000,
  pensionAnnualAllowance: 60000,
  ihtNilRateBand: 325000,
  ihtResidenceNilRateBand: 175000,
};

// ---------- Calculations used by the sole trader or limited company calculator ----------

export function personalAllowanceFor(income: number): number {
  const { personalAllowance, taperStart } = incomeTax;
  return Math.max(0, personalAllowance - Math.max(0, income - taperStart) / 2);
}

/** Income tax on non-savings, non-dividend income (rUK bands). */
export function incomeTaxOn(income: number, allowance = personalAllowanceFor(income)): number {
  const taxable = Math.max(0, income - allowance);
  const { basicBand, additionalThreshold, rates } = incomeTax;
  const basic = Math.min(taxable, basicBand);
  const higher = Math.min(Math.max(0, taxable - basicBand), additionalThreshold - basicBand);
  const additional = Math.max(0, taxable - additionalThreshold);
  return basic * rates.basic + higher * rates.higher + additional * rates.additional;
}

export function class4On(profit: number): number {
  const { lowerLimit, upperLimit, main, upper } = nationalInsurance.class4;
  return Math.max(0, Math.min(profit, upperLimit) - lowerLimit) * main + Math.max(0, profit - upperLimit) * upper;
}

export function corporationTaxOn(profit: number): number {
  const { smallProfitsRate, mainRate, lowerLimit, upperLimit, marginalReliefFraction } = corporationTax;
  if (profit <= 0) return 0;
  if (profit <= lowerLimit) return profit * smallProfitsRate;
  if (profit >= upperLimit) return profit * mainRate;
  return profit * mainRate - (upperLimit - profit) * marginalReliefFraction;
}

/** Tax on dividends sitting on top of `otherIncome` (salary), with the personal allowance tapered on the total. */
export function dividendTaxOn(dividendAmount: number, otherIncome: number): number {
  if (dividendAmount <= 0) return 0;
  const allowance = personalAllowanceFor(otherIncome + dividendAmount);
  const unusedAllowance = Math.max(0, allowance - otherIncome);
  const taxableOther = Math.max(0, otherIncome - allowance);
  let remaining = Math.max(0, dividendAmount - unusedAllowance);
  let position = taxableOther; // where the dividends start within the taxable bands
  const { basicBand, additionalThreshold } = incomeTax;
  const bands: [number, number][] = [
    [basicBand, dividends.rates.basic],
    [additionalThreshold, dividends.rates.higher],
    [Infinity, dividends.rates.additional],
  ];
  // The £500 dividend allowance is taxed at 0% but still uses up band.
  let allowanceLeft = dividends.allowance;
  let tax = 0;
  for (const [top, rate] of bands) {
    if (remaining <= 0) break;
    const room = Math.max(0, top - position);
    let slice = Math.min(room, remaining);
    position += slice;
    remaining -= slice;
    const free = Math.min(allowanceLeft, slice);
    allowanceLeft -= free;
    slice -= free;
    tax += slice * rate;
  }
  return tax;
}

export interface Comparison {
  profit: number;
  sole: { incomeTax: number; class4: number; totalTax: number; kept: number };
  ltd: {
    salary: number;
    employerNi: number;
    extraCosts: number;
    corporationTax: number;
    dividendsPaid: number;
    dividendTax: number; // includes any income tax on the salary (normally nil)
    retained: number; // left in the company after corporation tax
    totalTax: number; // employer NI + corporation tax + personal tax, this year
    kept: number; // salary + dividends after personal tax
  };
}

/**
 * Sole trader vs limited company for one tax year.
 * Limited company: salary up to the personal allowance (£12,570), employer NI above £5,000 (no Employment
 * Allowance for a one-director company), corporation tax on what is left, then dividends paid out of the
 * after-tax profit, less anything the owner chooses to leave in the company.
 */
export function compare(profit: number, extraCosts: number, leaveIn = 0): Comparison {
  const p = Math.max(0, profit);
  const soleIt = incomeTaxOn(p);
  const soleNi = class4On(p);

  const { threshold, rate } = nationalInsurance.employer;
  // Largest salary up to £12,570 the company can afford once employer NI is added.
  const affordable = p <= threshold ? p : (p + threshold * rate) / (1 + rate);
  const salary = Math.min(incomeTax.personalAllowance, affordable);
  const employerNi = Math.max(0, salary - threshold) * rate;
  const companyProfit = Math.max(0, p - salary - employerNi - Math.max(0, extraCosts));
  const ct = corporationTaxOn(companyProfit);
  const afterCt = companyProfit - ct;
  const dividendsPaid = Math.max(0, afterCt - Math.max(0, leaveIn));
  const retained = afterCt - dividendsPaid;
  const salaryTax = incomeTaxOn(salary, personalAllowanceFor(salary + dividendsPaid));
  const divTax = dividendTaxOn(dividendsPaid, salary);

  return {
    profit: p,
    sole: { incomeTax: soleIt, class4: soleNi, totalTax: soleIt + soleNi, kept: p - soleIt - soleNi },
    ltd: {
      salary, employerNi, extraCosts: Math.max(0, extraCosts), corporationTax: ct, dividendsPaid,
      dividendTax: divTax + salaryTax, retained,
      totalTax: employerNi + ct + divTax + salaryTax,
      kept: salary - salaryTax + dividendsPaid - divTax,
    },
  };
}

// ---------- Rates used by the calculators in src/data/calculators.ts ----------
// Checked on GOV.UK on 9 Dec 2026. Sources:
//  - Company car percentages: HMRC Employment Income Manual EIM24705, "Tax year 2026 to 2027" table.
//  - Car fuel benefit multiplier: "Travel - mileage and fuel rates and allowances" (updated 21 May 2026).
//  - Payroll thresholds, Scottish PAYE bands, Class 1A rate, student loans:
//    "Rates and thresholds for employers 2026 to 2027" (updated 1 Dec 2026).
//  - Inheritance tax: gov.uk/inheritance-tax and "Work out and apply the residence nil rate band".

export const companyCar = {
  zeroEmission: 0.04,
  // CO2 of 1 to 50 g/km: percentage depends on electric-only range in miles. [minimum range, percentage]
  lowEmissionByRange: [[130, 0.04], [70, 0.07], [40, 0.1], [30, 0.14], [0, 0.16]] as [number, number][],
  // 51 g/km and above. [minimum CO2, percentage]; from 75 g/km it rises 1 point per 5 g/km to the maximum.
  bands: [[51, 0.17], [55, 0.18], [60, 0.19], [65, 0.2], [70, 0.21], [75, 0.21]] as [number, number][],
  stepFrom: 75,
  maximum: 0.37, // reached at 155 g/km
  dieselSupplement: 0.04, // not charged on diesels that meet RDE2 (Euro 6d)
  capitalContributionCap: 5000,
  fuelBenefitMultiplier: 29200,
  class1ARate: 0.15,
};

export const payroll = {
  month: { periods: 12, primaryThreshold: 1048, upperEarningsLimit: 4189, secondaryThreshold: 417 },
  week: { periods: 52, primaryThreshold: 242, upperEarningsLimit: 967, secondaryThreshold: 96 },
  // Scottish income tax on earnings: [top of band as taxable income, rate]
  scottishBands: [[3967, 0.19], [16956, 0.2], [31092, 0.21], [62430, 0.42], [125140, 0.45], [Infinity, 0.48]] as [number, number][],
  studentLoan: {
    rate: 0.09,
    plans: {
      plan1: { label: 'Plan 1', month: 2241.66, week: 517.3 },
      plan2: { label: 'Plan 2', month: 2448.75, week: 565.09 },
      plan4: { label: 'Plan 4 (Scotland)', month: 2816.25, week: 649.9 },
      plan5: { label: 'Plan 5', month: 2083.33, week: 480.76 },
    },
    postgraduate: { rate: 0.06, month: 1750, week: 403.84 },
  },
};

export const inheritanceTax = {
  nilRateBand: 325000,
  residenceNilRateBand: 175000,
  taperThreshold: 2000000, // residence band falls by £1 for every £2 of estate above this
  rate: 0.4,
  charityRate: 0.36,
  charityShare: 0.1, // leave at least this share of the baseline amount to charity to get the lower rate
};
