import { describe, expect, it } from 'vitest';
import { calculateCompoundInterest } from '../src/calculators/compoundInterest';

describe('calculateCompoundInterest', () => {
  it('matches the classic annual compound interest formula with no contributions', () => {
    // 10.000 € bei 5% p.a. über 10 Jahre, jährliche Verzinsung, keine Sparraten
    const result = calculateCompoundInterest({
      initialCapital: 10000,
      monthlyContribution: 0,
      annualInterestRatePercent: 5,
      years: 10,
      compounding: 'annually',
    });
    const expected = 10000 * 1.05 ** 10;
    expect(result.finalCapital).toBeCloseTo(expected, 1);
    expect(result.totalContributions).toBe(0);
  });

  it('accumulates monthly contributions with monthly compounding', () => {
    const result = calculateCompoundInterest({
      initialCapital: 0,
      monthlyContribution: 100,
      annualInterestRatePercent: 6,
      years: 20,
      compounding: 'monthly',
    });
    expect(result.totalContributions).toBe(100 * 12 * 20);
    // Bei 6% p.a. über 20 Jahre sollte deutlich mehr als die Einzahlungen herauskommen
    expect(result.finalCapital).toBeGreaterThan(result.totalContributions);
    expect(result.totalInterest).toBeCloseTo(result.finalCapital - result.totalContributions, 1);
  });

  it('contributions at period start earn more interest than at period end', () => {
    const base = {
      initialCapital: 1000,
      monthlyContribution: 50,
      annualInterestRatePercent: 4,
      years: 5,
      compounding: 'monthly' as const,
    };
    const start = calculateCompoundInterest({ ...base, contributionTiming: 'start' });
    const end = calculateCompoundInterest({ ...base, contributionTiming: 'end' });
    expect(start.finalCapital).toBeGreaterThan(end.finalCapital);
  });

  it('produces a yearly breakdown with the correct number of years', () => {
    const result = calculateCompoundInterest({
      initialCapital: 500,
      monthlyContribution: 10,
      annualInterestRatePercent: 3,
      years: 7,
    });
    expect(result.yearlyBreakdown).toHaveLength(7);
    expect(result.yearlyBreakdown[6]?.endCapital).toBe(result.finalCapital);
  });

  it('throws for negative years', () => {
    expect(() =>
      calculateCompoundInterest({
        initialCapital: 100,
        monthlyContribution: 0,
        annualInterestRatePercent: 1,
        years: -1,
      }),
    ).toThrow();
  });
});
