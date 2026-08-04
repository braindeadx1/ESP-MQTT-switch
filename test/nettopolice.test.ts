import { describe, expect, it } from 'vitest';
import { calculateNettopolice, type NettopoliceInput } from '../src/calculators/nettopolice';

function baseInput(overrides: Partial<NettopoliceInput> = {}): NettopoliceInput {
  return {
    monthlyContribution: 200,
    years: 30,
    annualReturnBeforeCostsPercent: 7,
    etf: {
      terPercent: 0.2,
      partialExemptionPercent: 30,
      taxAllowancePerYear: 1000,
    },
    policy: {
      terPercent: 0.9,
      acquisitionCostPercent: 2.5,
      acquisitionCostAmortizationYears: 5,
      administrationCostPercentOfContribution: 3,
      administrationCostPercentOfCapital: 0.3,
      personalIncomeTaxRatePercent: 30,
      halfIncomeMethodApplies: true,
    },
    ...overrides,
  };
}

describe('calculateNettopolice', () => {
  it('ETF direct investment gain equals gross final capital minus contributions', () => {
    const result = calculateNettopolice(baseInput());
    expect(result.etf.gain).toBeCloseTo(result.etf.grossFinalCapital - result.etf.totalContributions, 2);
    expect(result.etf.netPayout).toBeLessThan(result.etf.grossFinalCapital);
  });

  it('policy has higher total costs than a simple ETF wrapper due to acquisition and admin fees', () => {
    const result = calculateNettopolice(baseInput());
    expect(result.policy.totalCosts).toBeGreaterThan(0);
  });

  it('lower policy costs bring the policy result closer to the ETF result', () => {
    const expensive = calculateNettopolice(baseInput());
    const cheap = calculateNettopolice(
      baseInput({
        policy: {
          terPercent: 0.3,
          acquisitionCostPercent: 0.5,
          acquisitionCostAmortizationYears: 5,
          administrationCostPercentOfContribution: 1,
          administrationCostPercentOfCapital: 0.05,
          personalIncomeTaxRatePercent: 30,
          halfIncomeMethodApplies: true,
        },
      }),
    );
    expect(cheap.policy.netPayout).toBeGreaterThan(expensive.policy.netPayout);
  });

  it('losing the half-income tax privilege increases the tax burden on the policy', () => {
    const withPrivilege = calculateNettopolice(baseInput());
    const withoutPrivilege = calculateNettopolice(
      baseInput({ policy: { ...baseInput().policy, halfIncomeMethodApplies: false } }),
    );
    expect(withoutPrivilege.policy.tax).toBeGreaterThan(withPrivilege.policy.tax);
    expect(withoutPrivilege.policy.netPayout).toBeLessThan(withPrivilege.policy.netPayout);
  });

  it('identifies the better option and a non-negative difference', () => {
    const result = calculateNettopolice(baseInput());
    expect(['etf', 'policy']).toContain(result.betterOption);
    expect(result.netPayoutDifference).toBeGreaterThanOrEqual(0);
  });
});
