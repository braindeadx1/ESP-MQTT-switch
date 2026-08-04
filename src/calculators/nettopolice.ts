import { round2, clampNonNegative } from './types';

export interface EtfDirectOptions {
  /** Laufende ETF-Kosten (TER) in % p.a. */
  terPercent: number;
  /** Teilfreistellung in %, z.B. 30 für Aktienfonds mit >=51% Aktienquote */
  partialExemptionPercent: number;
  /** Sparerpauschbetrag pro Jahr in Euro, Default 1000 */
  taxAllowancePerYear: number;
}

export interface NetPolicyOptions {
  /** Laufende Fondskosten innerhalb der Police in % p.a. */
  terPercent: number;
  /** Abschlusskosten in % der gesamten Beitragssumme über die Laufzeit */
  acquisitionCostPercent: number;
  /** Zeitraum in Jahren, über den die Abschlusskosten verrechnet (gezillmert) werden */
  acquisitionCostAmortizationYears: number;
  /** Laufende Verwaltungskosten in % des Beitrags */
  administrationCostPercentOfContribution: number;
  /** Laufende Verwaltungskosten in % des Fondsguthabens p.a. */
  administrationCostPercentOfCapital: number;
  /** Persönlicher Einkommensteuersatz für die Auszahlungsphase (Halbeinkünfteverfahren) in % */
  personalIncomeTaxRatePercent: number;
  /**
   * Greift das Halbeinkünfteverfahren (Vertrag >=12 Jahre gehalten und
   * Auszahlung nicht vor dem 62. Lebensjahr)? Falls nein, wird der Ertrag
   * wie bei der Direktanlage voll mit Abgeltungssteuer belastet.
   */
  halfIncomeMethodApplies: boolean;
}

export interface NettopoliceInput {
  monthlyContribution: number;
  years: number;
  /** Angenommene Bruttorendite vor Kosten, in % p.a. */
  annualReturnBeforeCostsPercent: number;
  etf: EtfDirectOptions;
  policy: NetPolicyOptions;
  capitalGainsTaxRatePercent?: number;
  solidarityRatePercent?: number;
}

export interface PayoutBreakdown {
  totalContributions: number;
  grossFinalCapital: number;
  gain: number;
  tax: number;
  netPayout: number;
}

export interface NettopoliceResult {
  etf: PayoutBreakdown;
  policy: PayoutBreakdown & { totalCosts: number };
  betterOption: 'etf' | 'policy';
  netPayoutDifference: number;
}

function effectiveMonthlyRate(annualRatePercent: number): number {
  return (1 + annualRatePercent / 100) ** (1 / 12) - 1;
}

function simulateEtfDirect(input: NettopoliceInput): PayoutBreakdown {
  const { monthlyContribution, years, annualReturnBeforeCostsPercent, etf } = input;
  const netReturnPercent = annualReturnBeforeCostsPercent - etf.terPercent;
  const monthlyRate = effectiveMonthlyRate(netReturnPercent);
  const totalMonths = Math.round(years * 12);

  let balance = 0;
  let totalContributions = 0;
  for (let m = 0; m < totalMonths; m++) {
    balance += monthlyContribution;
    balance *= 1 + monthlyRate;
    totalContributions += monthlyContribution;
  }

  const gain = clampNonNegative(balance - totalContributions);
  const taxableGain = gain * (1 - etf.partialExemptionPercent / 100);
  const taxableAfterAllowance = clampNonNegative(taxableGain - etf.taxAllowancePerYear);
  const capGainsTaxRate = input.capitalGainsTaxRatePercent ?? 25;
  const soliRate = input.solidarityRatePercent ?? 5.5;
  const tax = taxableAfterAllowance * (capGainsTaxRate / 100) * (1 + soliRate / 100);
  const netPayout = balance - tax;

  return {
    totalContributions: round2(totalContributions),
    grossFinalCapital: round2(balance),
    gain: round2(gain),
    tax: round2(tax),
    netPayout: round2(netPayout),
  };
}

function simulateNetPolicy(input: NettopoliceInput): PayoutBreakdown & { totalCosts: number } {
  const { monthlyContribution, years, annualReturnBeforeCostsPercent, policy } = input;
  const netReturnPercent = annualReturnBeforeCostsPercent - policy.terPercent;
  const monthlyRate = effectiveMonthlyRate(netReturnPercent);
  const totalMonths = Math.round(years * 12);

  const totalPremiumSum = monthlyContribution * 12 * years;
  const totalAcquisitionCost = totalPremiumSum * (policy.acquisitionCostPercent / 100);
  const amortizationMonths = Math.max(1, Math.round(policy.acquisitionCostAmortizationYears * 12));
  const monthlyAcquisitionDeduction = totalAcquisitionCost / amortizationMonths;
  const capitalCostMonthlyRate = policy.administrationCostPercentOfCapital / 100 / 12;

  let balance = 0;
  let totalContributions = 0;
  let totalCosts = 0;

  for (let m = 0; m < totalMonths; m++) {
    totalContributions += monthlyContribution;
    const adminCostOfContribution = monthlyContribution * (policy.administrationCostPercentOfContribution / 100);
    const acquisitionDeduction = m < amortizationMonths ? monthlyAcquisitionDeduction : 0;
    const netContribution = clampNonNegative(monthlyContribution - adminCostOfContribution - acquisitionDeduction);
    totalCosts += adminCostOfContribution + acquisitionDeduction;

    balance += netContribution;
    const capitalCost = balance * capitalCostMonthlyRate;
    balance -= capitalCost;
    totalCosts += capitalCost;
    balance *= 1 + monthlyRate;
  }

  const gain = clampNonNegative(balance - totalContributions);
  let tax: number;
  if (policy.halfIncomeMethodApplies) {
    const taxableGain = gain * 0.5;
    tax = taxableGain * (policy.personalIncomeTaxRatePercent / 100);
  } else {
    const capGainsTaxRate = input.capitalGainsTaxRatePercent ?? 25;
    const soliRate = input.solidarityRatePercent ?? 5.5;
    tax = gain * (capGainsTaxRate / 100) * (1 + soliRate / 100);
  }
  const netPayout = balance - tax;

  return {
    totalContributions: round2(totalContributions),
    grossFinalCapital: round2(balance),
    gain: round2(gain),
    tax: round2(tax),
    netPayout: round2(netPayout),
    totalCosts: round2(totalCosts),
  };
}

export function calculateNettopolice(input: NettopoliceInput): NettopoliceResult {
  const etfResult = simulateEtfDirect(input);
  const policyResult = simulateNetPolicy(input);

  return {
    etf: etfResult,
    policy: policyResult,
    betterOption: policyResult.netPayout > etfResult.netPayout ? 'policy' : 'etf',
    netPayoutDifference: round2(Math.abs(policyResult.netPayout - etfResult.netPayout)),
  };
}
