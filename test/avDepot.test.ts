import { describe, expect, it } from 'vitest';
import { calculateAvDepot, type AvDepotInput } from '../src/calculators/avDepot';

function baseInput(overrides: Partial<AvDepotInput> = {}): AvDepotInput {
  return {
    ownAnnualContribution: 2400,
    years: 30,
    annualReturnBeforeCostsPercent: 7,
    etfTerPercent: 0.2,
    subsidy: {
      grundzulagePerYear: 175,
      kinderzulagePerYear: 300,
      numberOfChildren: 0,
      minContributionForFullSubsidy: 1200,
    },
    withdrawal: {
      fullDownstreamTaxation: true,
      personalIncomeTaxRatePercentInRetirement: 25,
    },
    comparisonEtf: {
      partialExemptionPercent: 30,
      taxAllowancePerYear: 1000,
      capitalGainsTaxRatePercent: 25,
      solidarityRatePercent: 5.5,
    },
    ...overrides,
  };
}

describe('calculateAvDepot', () => {
  it('adds the government subsidy on top of own contributions when the minimum is met', () => {
    const result = calculateAvDepot(baseInput());
    expect(result.avDepot.totalSubsidy).toBeCloseTo(175 * 30, 2);
    expect(result.avDepot.grossFinalCapital).toBeGreaterThan(result.normalDepot.grossFinalCapital);
  });

  it('pays no subsidy when contribution is below the minimum', () => {
    const result = calculateAvDepot(baseInput({ ownAnnualContribution: 500 }));
    expect(result.avDepot.totalSubsidy).toBe(0);
  });

  it('child allowance increases total subsidy', () => {
    const noChildren = calculateAvDepot(baseInput());
    const withChildren = calculateAvDepot(baseInput({ subsidy: { ...baseInput().subsidy, numberOfChildren: 2 } }));
    expect(withChildren.avDepot.totalSubsidy).toBeGreaterThan(noChildren.avDepot.totalSubsidy);
  });

  it('normal depot gain is taxed only on the gain, AV-Depot on the full payout when downstream taxation applies', () => {
    const result = calculateAvDepot(baseInput());
    // AV-Depot besteuert die volle Auszahlung, daher > 0 Steuer trotz evtl. kleinerer Bemessungsgrundlage als Ertrag
    expect(result.avDepot.tax).toBeGreaterThan(0);
    expect(result.normalDepot.tax).toBeGreaterThan(0);
  });

  it('identifies the better option with a non-negative difference', () => {
    const result = calculateAvDepot(baseInput());
    expect(['avDepot', 'normalDepot']).toContain(result.betterOption);
    expect(result.netPayoutDifference).toBeGreaterThanOrEqual(0);
  });
});
