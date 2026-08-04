import { round2, clampNonNegative } from './types';

/**
 * Das "Altersvorsorgedepot" (staatlich gefördertes ETF-Depot als
 * Riester-Alternative) war zum Zeitpunkt der Implementierung noch nicht final
 * gesetzlich ausgestaltet. Alle Förder- und Besteuerungsparameter sind daher
 * frei konfigurierbar und mit Platzhalter-Annahmen versehen — bitte vor
 * verbindlicher Nutzung mit der dann geltenden Gesetzeslage abgleichen.
 */
export interface AvDepotInput {
  /** Eigenbeitrag pro Jahr in Euro */
  ownAnnualContribution: number;
  years: number;
  annualReturnBeforeCostsPercent: number;
  etfTerPercent: number;
  subsidy: {
    /** Staatliche Grundzulage pro Jahr, sofern Mindesteigenbeitrag erreicht wird */
    grundzulagePerYear: number;
    kinderzulagePerYear?: number;
    numberOfChildren?: number;
    /** Mindesteigenbeitrag, um die volle Förderung zu erhalten */
    minContributionForFullSubsidy?: number;
  };
  withdrawal: {
    /** Nachgelagerte Besteuerung wie bei Riester: die volle Auszahlung ist steuerpflichtig */
    fullDownstreamTaxation: boolean;
    personalIncomeTaxRatePercentInRetirement: number;
  };
  comparisonEtf: {
    partialExemptionPercent: number;
    taxAllowancePerYear: number;
    capitalGainsTaxRatePercent: number;
    solidarityRatePercent: number;
  };
}

export interface AvDepotPayout {
  totalOwnContributions: number;
  grossFinalCapital: number;
  tax: number;
  netPayout: number;
}

export interface AvDepotResult {
  avDepot: AvDepotPayout & { totalSubsidy: number };
  normalDepot: AvDepotPayout;
  betterOption: 'avDepot' | 'normalDepot';
  netPayoutDifference: number;
}

function effectiveAnnualGrowth(annualReturnBeforeCostsPercent: number, terPercent: number): number {
  return (annualReturnBeforeCostsPercent - terPercent) / 100;
}

function simulateAvDepot(input: AvDepotInput): AvDepotPayout & { totalSubsidy: number } {
  const growthRate = effectiveAnnualGrowth(input.annualReturnBeforeCostsPercent, input.etfTerPercent);
  const minContribution = input.subsidy.minContributionForFullSubsidy ?? 0;
  const qualifiesForSubsidy = input.ownAnnualContribution >= minContribution;
  const annualSubsidy = qualifiesForSubsidy
    ? input.subsidy.grundzulagePerYear + (input.subsidy.kinderzulagePerYear ?? 0) * (input.subsidy.numberOfChildren ?? 0)
    : 0;

  let balance = 0;
  let totalOwnContributions = 0;
  let totalSubsidy = 0;

  for (let year = 0; year < input.years; year++) {
    balance += input.ownAnnualContribution + annualSubsidy;
    totalOwnContributions += input.ownAnnualContribution;
    totalSubsidy += annualSubsidy;
    balance *= 1 + growthRate;
  }

  let tax = 0;
  if (input.withdrawal.fullDownstreamTaxation) {
    tax = balance * (input.withdrawal.personalIncomeTaxRatePercentInRetirement / 100);
  }
  const netPayout = balance - tax;

  return {
    totalOwnContributions: round2(totalOwnContributions),
    totalSubsidy: round2(totalSubsidy),
    grossFinalCapital: round2(balance),
    tax: round2(tax),
    netPayout: round2(netPayout),
  };
}

function simulateNormalDepot(input: AvDepotInput): AvDepotPayout {
  const growthRate = effectiveAnnualGrowth(input.annualReturnBeforeCostsPercent, input.etfTerPercent);

  let balance = 0;
  let totalOwnContributions = 0;
  for (let year = 0; year < input.years; year++) {
    balance += input.ownAnnualContribution;
    totalOwnContributions += input.ownAnnualContribution;
    balance *= 1 + growthRate;
  }

  const gain = clampNonNegative(balance - totalOwnContributions);
  const taxableGain = gain * (1 - input.comparisonEtf.partialExemptionPercent / 100);
  const taxableAfterAllowance = clampNonNegative(taxableGain - input.comparisonEtf.taxAllowancePerYear);
  const tax =
    taxableAfterAllowance *
    (input.comparisonEtf.capitalGainsTaxRatePercent / 100) *
    (1 + input.comparisonEtf.solidarityRatePercent / 100);
  const netPayout = balance - tax;

  return {
    totalOwnContributions: round2(totalOwnContributions),
    grossFinalCapital: round2(balance),
    tax: round2(tax),
    netPayout: round2(netPayout),
  };
}

export function calculateAvDepot(input: AvDepotInput): AvDepotResult {
  const avDepot = simulateAvDepot(input);
  const normalDepot = simulateNormalDepot(input);

  return {
    avDepot,
    normalDepot,
    betterOption: avDepot.netPayout > normalDepot.netPayout ? 'avDepot' : 'normalDepot',
    netPayoutDifference: round2(Math.abs(avDepot.netPayout - normalDepot.netPayout)),
  };
}
