import { describe, expect, it } from 'vitest';
import { calculateBuBedarf } from '../src/calculators/buBedarf';

describe('calculateBuBedarf', () => {
  it('defaults to 70% of net income as target pension', () => {
    const result = calculateBuBedarf({ netMonthlyIncome: 3000 });
    expect(result.targetMonthlyPension).toBe(2100);
  });

  it('uses fixed expenses as target when they exceed the income-based target', () => {
    const result = calculateBuBedarf({ netMonthlyIncome: 2000, fixedMonthlyExpenses: 1800 });
    expect(result.targetMonthlyPension).toBe(1800);
  });

  it('subtracts existing coverage to compute the gap', () => {
    const result = calculateBuBedarf({
      netMonthlyIncome: 4000,
      existingStatutoryPension: 500,
      existingPrivateDisabilityPension: 800,
    });
    expect(result.existingCoverage).toBe(1300);
    expect(result.monthlyGap).toBeCloseTo(2800 - 1300, 2);
  });

  it('never returns a negative gap when coverage exceeds the target', () => {
    const result = calculateBuBedarf({
      netMonthlyIncome: 2000,
      targetCoveragePercent: 70,
      existingPrivateDisabilityPension: 5000,
    });
    expect(result.monthlyGap).toBe(0);
    expect(result.coverageRatioPercent).toBe(100);
  });

  it('computes a coverage ratio between 0 and 100', () => {
    const result = calculateBuBedarf({ netMonthlyIncome: 3000, existingStatutoryPension: 700 });
    expect(result.coverageRatioPercent).toBeGreaterThan(0);
    expect(result.coverageRatioPercent).toBeLessThan(100);
  });
});
