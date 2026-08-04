import { round2 } from './types';

export interface CompoundInterestInput {
  /** Startkapital in Euro */
  initialCapital: number;
  /** Monatliche Sparrate in Euro (kann 0 sein) */
  monthlyContribution: number;
  /** Nomineller Jahreszins in Prozent, z.B. 7 für 7% */
  annualInterestRatePercent: number;
  /** Laufzeit in Jahren */
  years: number;
  /** Werden Einzahlungen zu Beginn oder Ende der Periode geleistet */
  contributionTiming?: 'start' | 'end';
  /** Verzinsungsintervall */
  compounding?: 'monthly' | 'annually';
}

export interface YearlyBreakdown {
  year: number;
  startCapital: number;
  contributionsThisYear: number;
  interestThisYear: number;
  endCapital: number;
}

export interface CompoundInterestResult {
  finalCapital: number;
  totalContributions: number;
  totalInterest: number;
  yearlyBreakdown: YearlyBreakdown[];
}

/**
 * Effektiver Periodenzins wird so aus dem nominellen Jahreszins abgeleitet,
 * dass beide Compounding-Modi (monatlich/jährlich) denselben effektiven
 * Jahreszins ergeben.
 */
function periodRateFor(annualInterestRatePercent: number, periodsPerYear: number): number {
  const annualRate = annualInterestRatePercent / 100;
  return (1 + annualRate) ** (1 / periodsPerYear) - 1;
}

export function calculateCompoundInterest(input: CompoundInterestInput): CompoundInterestResult {
  const {
    initialCapital,
    monthlyContribution,
    annualInterestRatePercent,
    years,
    contributionTiming = 'end',
    compounding = 'monthly',
  } = input;

  if (years < 0) throw new Error('years must be >= 0');

  const periodsPerYear = compounding === 'monthly' ? 12 : 1;
  const contributionPerPeriod = compounding === 'monthly' ? monthlyContribution : monthlyContribution * 12;
  const rate = periodRateFor(annualInterestRatePercent, periodsPerYear);
  const totalPeriods = Math.round(years * periodsPerYear);

  let balance = initialCapital;
  let totalContributions = 0;
  const yearlyBreakdown: YearlyBreakdown[] = [];

  for (let year = 1; year <= Math.ceil(years); year++) {
    const startCapital = balance;
    let contributionsThisYear = 0;
    const periodsThisYear = Math.min(periodsPerYear, totalPeriods - (year - 1) * periodsPerYear);

    for (let p = 0; p < periodsThisYear; p++) {
      if (contributionTiming === 'start') {
        balance += contributionPerPeriod;
        contributionsThisYear += contributionPerPeriod;
        balance *= 1 + rate;
      } else {
        balance *= 1 + rate;
        balance += contributionPerPeriod;
        contributionsThisYear += contributionPerPeriod;
      }
    }

    totalContributions += contributionsThisYear;
    const interestThisYear = balance - startCapital - contributionsThisYear;

    yearlyBreakdown.push({
      year,
      startCapital: round2(startCapital),
      contributionsThisYear: round2(contributionsThisYear),
      interestThisYear: round2(interestThisYear),
      endCapital: round2(balance),
    });
  }

  const totalInterest = balance - initialCapital - totalContributions;

  return {
    finalCapital: round2(balance),
    totalContributions: round2(totalContributions),
    totalInterest: round2(totalInterest),
    yearlyBreakdown,
  };
}
