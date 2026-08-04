import { describe, expect, it } from 'vitest';
import { calculateSavingsPlan } from '../src/calculators/savingsPlan';

describe('calculateSavingsPlan', () => {
  it('calculates gross final capital without tax', () => {
    const result = calculateSavingsPlan({
      solveFor: 'finalCapital',
      initialCapital: 0,
      monthlyContribution: 200,
      annualInterestRatePercent: 7,
      years: 25,
    });
    expect(result.totalContributions).toBe(200 * 12 * 25);
    expect(result.grossFinalCapital).toBeGreaterThan(result.totalContributions);
    expect(result.netFinalCapital).toBe(result.grossFinalCapital);
    expect(result.taxPaid).toBe(0);
  });

  it('applies deferred tax with Sparerpauschbetrag and Teilfreistellung', () => {
    const result = calculateSavingsPlan({
      solveFor: 'finalCapital',
      initialCapital: 0,
      monthlyContribution: 500,
      annualInterestRatePercent: 6,
      years: 20,
      tax: {
        apply: true,
        model: 'deferred',
        taxAllowancePerYear: 1000,
        partialExemptionPercent: 30,
        capitalGainsTaxRatePercent: 25,
        solidarityRatePercent: 5.5,
      },
    });
    expect(result.taxPaid).toBeGreaterThan(0);
    expect(result.netFinalCapital).toBeLessThan(result.grossFinalCapital);
    expect(result.netFinalCapital).toBeCloseTo(result.grossFinalCapital - result.taxPaid, 2);
  });

  it('annual taxation pays tax every year and reduces compounding vs. deferred', () => {
    const base = {
      solveFor: 'finalCapital' as const,
      initialCapital: 10000,
      monthlyContribution: 100,
      annualInterestRatePercent: 5,
      years: 15,
    };
    const deferred = calculateSavingsPlan({
      ...base,
      tax: { apply: true, model: 'deferred', taxAllowancePerYear: 0, capitalGainsTaxRatePercent: 25, solidarityRatePercent: 5.5 },
    });
    const annual = calculateSavingsPlan({
      ...base,
      tax: { apply: true, model: 'annual', taxAllowancePerYear: 0, capitalGainsTaxRatePercent: 25, solidarityRatePercent: 5.5 },
    });
    expect(annual.netFinalCapital).toBeLessThan(deferred.netFinalCapital);
    const yearsWithTax = annual.yearlyBreakdown.filter((y) => y.taxPaidThisYear > 0);
    expect(yearsWithTax.length).toBeGreaterThan(1);
  });

  it('solves for required monthly contribution to hit a target', () => {
    const target = 100000;
    const result = calculateSavingsPlan({
      solveFor: 'monthlyContribution',
      initialCapital: 0,
      monthlyContribution: 0,
      annualInterestRatePercent: 5,
      years: 15,
      targetFinalCapital: target,
    });
    expect(result.grossFinalCapital).toBeCloseTo(target, 0);
    expect(result.monthlyContribution).toBeGreaterThan(0);
  });

  it('solves for required years to hit a target', () => {
    // Da die Laufzeit intern auf ganze Monate gerundet wird, kann das Ergebnis
    // um bis zu einen Monatsbeitrag+Zins vom exakten Ziel abweichen.
    const target = 50000;
    const result = calculateSavingsPlan({
      solveFor: 'years',
      initialCapital: 1000,
      monthlyContribution: 150,
      annualInterestRatePercent: 4,
      years: 0,
      targetFinalCapital: target,
    });
    expect(Math.abs(result.grossFinalCapital - target)).toBeLessThan(500);
    expect(result.years).toBeGreaterThan(0);
  });

  it('solves for required interest rate to hit a target', () => {
    const target = 80000;
    const result = calculateSavingsPlan({
      solveFor: 'annualInterestRatePercent',
      initialCapital: 5000,
      monthlyContribution: 200,
      annualInterestRatePercent: 0,
      years: 20,
      targetFinalCapital: target,
    });
    expect(result.grossFinalCapital).toBeCloseTo(target, 0);
  });

  it('throws when solving without a target', () => {
    expect(() =>
      calculateSavingsPlan({
        solveFor: 'years',
        initialCapital: 0,
        monthlyContribution: 100,
        annualInterestRatePercent: 5,
        years: 0,
      }),
    ).toThrow();
  });

  it('throws when target is unreachable within bounds', () => {
    expect(() =>
      calculateSavingsPlan({
        solveFor: 'monthlyContribution',
        initialCapital: 0,
        monthlyContribution: 0,
        annualInterestRatePercent: 1,
        years: 1,
        targetFinalCapital: 1_000_000_000,
      }),
    ).toThrow();
  });
});
