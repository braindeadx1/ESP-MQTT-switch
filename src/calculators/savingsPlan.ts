import { round2 } from './types';

export type SolveFor = 'finalCapital' | 'years' | 'monthlyContribution' | 'annualInterestRatePercent';

export interface TaxOptions {
  apply: boolean;
  /**
   * 'deferred': Steuer fällt erst am Laufzeitende auf den gesamten Ertrag an
   * (typisch für thesaurierende ETFs ohne Berücksichtigung der Vorabpauschale).
   * 'annual': Erträge werden jährlich besteuert (typisch für Tagesgeld/Festgeld
   * oder als vereinfachte Näherung für die Vorabpauschale).
   */
  model?: 'deferred' | 'annual';
  /** Sparerpauschbetrag pro Jahr, Default 1000 € (Einzelveranlagung, Stand 2023+) */
  taxAllowancePerYear?: number;
  /** Teilfreistellung in %, z.B. 30 für Aktienfonds mit >=51% Aktienquote */
  partialExemptionPercent?: number;
  /** Abgeltungssteuer in %, Default 25 */
  capitalGainsTaxRatePercent?: number;
  /** Solidaritätszuschlag in % auf die Abgeltungssteuer, Default 5.5 */
  solidarityRatePercent?: number;
  /** Kirchensteuer in % auf die Abgeltungssteuer, Default 0 */
  churchTaxRatePercent?: number;
}

export interface SavingsPlanInput {
  solveFor: SolveFor;
  initialCapital: number;
  /** Nur benötigt, wenn solveFor !== 'monthlyContribution' */
  monthlyContribution: number;
  /** Nur benötigt, wenn solveFor !== 'annualInterestRatePercent' */
  annualInterestRatePercent: number;
  /** Nur benötigt, wenn solveFor !== 'years' */
  years: number;
  /** Erforderlich, wenn solveFor !== 'finalCapital' */
  targetFinalCapital?: number;
  /** Bezieht sich targetFinalCapital auf den Netto- (nach Steuern) oder Bruttowert? Default: gross */
  targetIsNet?: boolean;
  tax?: TaxOptions;
}

export interface YearlyTaxBreakdown {
  year: number;
  grossEndCapital: number;
  contributionsThisYear: number;
  grossGainThisYear: number;
  taxPaidThisYear: number;
  netEndCapital: number;
}

export interface SavingsPlanResult {
  initialCapital: number;
  monthlyContribution: number;
  annualInterestRatePercent: number;
  years: number;
  totalContributions: number;
  grossFinalCapital: number;
  grossGain: number;
  taxPaid: number;
  netFinalCapital: number;
  yearlyBreakdown: YearlyTaxBreakdown[];
}

const DEFAULT_TAX: Required<TaxOptions> = {
  apply: false,
  model: 'deferred',
  taxAllowancePerYear: 1000,
  partialExemptionPercent: 0,
  capitalGainsTaxRatePercent: 25,
  solidarityRatePercent: 5.5,
  churchTaxRatePercent: 0,
};

function effectiveMonthlyRate(annualInterestRatePercent: number): number {
  return (1 + annualInterestRatePercent / 100) ** (1 / 12) - 1;
}

function taxOnGain(gain: number, allowanceRemaining: number, tax: Required<TaxOptions>): { tax: number; allowanceUsed: number } {
  if (gain <= 0) return { tax: 0, allowanceUsed: 0 };
  const taxableGain = gain * (1 - tax.partialExemptionPercent / 100);
  const allowanceUsed = Math.min(allowanceRemaining, taxableGain);
  const taxableAfterAllowance = taxableGain - allowanceUsed;
  const capGainsTax = taxableAfterAllowance * (tax.capitalGainsTaxRatePercent / 100);
  const soli = capGainsTax * (tax.solidarityRatePercent / 100);
  const church = capGainsTax * (tax.churchTaxRatePercent / 100);
  return { tax: capGainsTax + soli + church, allowanceUsed };
}

/** Simuliert einen Sparplan monatlich und wendet optional Steuern an. */
function simulate(
  initialCapital: number,
  monthlyContribution: number,
  annualInterestRatePercent: number,
  years: number,
  tax: Required<TaxOptions>,
): SavingsPlanResult {
  const monthlyRate = effectiveMonthlyRate(annualInterestRatePercent);
  const totalMonths = Math.max(0, Math.round(years * 12));

  let grossBalance = initialCapital;
  let netBalance = initialCapital;
  let totalContributions = 0;
  let totalTax = 0;
  const yearlyBreakdown: YearlyTaxBreakdown[] = [];

  const fullYears = Math.floor(totalMonths / 12);
  const remainderMonths = totalMonths - fullYears * 12;
  const yearBoundaries = Array(fullYears).fill(12);
  if (remainderMonths > 0) yearBoundaries.push(remainderMonths);

  let month = 0;
  for (let yearIndex = 0; yearIndex < yearBoundaries.length; yearIndex++) {
    const monthsThisYear = yearBoundaries[yearIndex] ?? 0;
    const netStartOfYear = netBalance;
    let contributionsThisYear = 0;

    for (let m = 0; m < monthsThisYear; m++) {
      grossBalance += monthlyContribution;
      grossBalance *= 1 + monthlyRate;
      netBalance += monthlyContribution;
      netBalance *= 1 + monthlyRate;
      contributionsThisYear += monthlyContribution;
      month++;
    }
    totalContributions += contributionsThisYear;

    let taxPaidThisYear = 0;
    if (tax.apply && tax.model === 'annual') {
      const gainThisYear = netBalance - netStartOfYear - contributionsThisYear;
      const { tax: taxDue } = taxOnGain(gainThisYear, tax.taxAllowancePerYear, tax);
      taxPaidThisYear = taxDue;
      netBalance -= taxDue;
      totalTax += taxDue;
    }

    yearlyBreakdown.push({
      year: yearIndex + 1,
      grossEndCapital: round2(grossBalance),
      contributionsThisYear: round2(contributionsThisYear),
      grossGainThisYear: round2(grossBalance - (yearIndex === 0 ? initialCapital : yearlyBreakdown[yearIndex - 1]!.grossEndCapital) - contributionsThisYear),
      taxPaidThisYear: round2(taxPaidThisYear),
      netEndCapital: round2(netBalance),
    });
  }
  void month;

  const grossGain = grossBalance - initialCapital - totalContributions;

  if (tax.apply && tax.model === 'deferred') {
    const { tax: taxDue } = taxOnGain(grossGain, tax.taxAllowancePerYear, tax);
    totalTax = taxDue;
    netBalance = grossBalance - taxDue;
    const last = yearlyBreakdown[yearlyBreakdown.length - 1];
    if (last) {
      last.taxPaidThisYear = round2(taxDue);
      last.netEndCapital = round2(netBalance);
    }
  } else if (!tax.apply) {
    netBalance = grossBalance;
    totalTax = 0;
    for (const y of yearlyBreakdown) {
      y.taxPaidThisYear = 0;
      y.netEndCapital = y.grossEndCapital;
    }
  }

  return {
    initialCapital: round2(initialCapital),
    monthlyContribution: round2(monthlyContribution),
    annualInterestRatePercent: round2(annualInterestRatePercent),
    years,
    totalContributions: round2(totalContributions),
    grossFinalCapital: round2(grossBalance),
    grossGain: round2(grossGain),
    taxPaid: round2(totalTax),
    netFinalCapital: round2(netBalance),
    yearlyBreakdown,
  };
}

/**
 * Bisektion für eine monoton steigende Funktion f über [low, high].
 * Liegt der Zielwert bereits unterhalb von f(low), ist "low" die Lösung
 * (z.B. 0 € Sparrate reicht schon aus). Liegt er oberhalb von f(high), ist
 * das Ziel mit den gegebenen Grenzen nicht erreichbar.
 */
function bisect(f: (x: number) => number, low: number, high: number, target: number, tolerance = 0.01, maxIterations = 200): number {
  let lo = low;
  let hi = high;
  const fLo = f(lo) - target;
  const fHi = f(hi) - target;

  if (fLo >= 0) return lo;
  if (fHi <= 0) throw new Error('Ziel ist mit den gegebenen Grenzen nicht erreichbar (Zielwert übersteigt das Maximum).');

  for (let i = 0; i < maxIterations; i++) {
    const mid = (lo + hi) / 2;
    const fMid = f(mid) - target;
    if (Math.abs(fMid) < tolerance) return mid;
    if (fMid < 0) {
      lo = mid;
    } else {
      hi = mid;
    }
    if (hi - lo < 1e-9) break;
  }
  return (lo + hi) / 2;
}

export function calculateSavingsPlan(input: SavingsPlanInput): SavingsPlanResult {
  const tax: Required<TaxOptions> = { ...DEFAULT_TAX, ...input.tax };
  const targetIsNet = input.targetIsNet ?? false;

  const evaluate = (years: number, monthlyContribution: number, annualInterestRatePercent: number) =>
    simulate(input.initialCapital, monthlyContribution, annualInterestRatePercent, years, tax);
  const objective = (result: SavingsPlanResult) => (targetIsNet ? result.netFinalCapital : result.grossFinalCapital);

  if (input.solveFor === 'finalCapital') {
    return evaluate(input.years, input.monthlyContribution, input.annualInterestRatePercent);
  }

  if (input.targetFinalCapital === undefined) {
    throw new Error('targetFinalCapital ist erforderlich, wenn solveFor nicht "finalCapital" ist.');
  }
  const target = input.targetFinalCapital;

  if (input.solveFor === 'years') {
    const years = bisect(
      (y) => objective(evaluate(y, input.monthlyContribution, input.annualInterestRatePercent)),
      0,
      100,
      target,
    );
    return evaluate(years, input.monthlyContribution, input.annualInterestRatePercent);
  }

  if (input.solveFor === 'monthlyContribution') {
    const contribution = bisect(
      (c) => objective(evaluate(input.years, c, input.annualInterestRatePercent)),
      0,
      1_000_000,
      target,
    );
    return evaluate(input.years, contribution, input.annualInterestRatePercent);
  }

  // solveFor === 'annualInterestRatePercent'
  const rate = bisect(
    (r) => objective(evaluate(input.years, input.monthlyContribution, r)),
    -50,
    100,
    target,
  );
  return evaluate(input.years, input.monthlyContribution, rate);
}
