import { describe, expect, it } from 'vitest';
import { calculateNetSalary } from '../src/calculators/nettoGehalt';
import { TAX_YEAR_2025 } from '../src/calculators/taxData/2025';

describe('calculateNetSalary', () => {
  it('pays no income tax below the Grundfreibetrag', () => {
    const result = calculateNetSalary({
      grossAnnualSalary: TAX_YEAR_2025.incomeTax.grundfreibetrag - 1000,
      taxClass: 1,
      isChurchMember: false,
    });
    expect(result.incomeTax).toBe(0);
    expect(result.solidaritySurcharge).toBe(0);
  });

  it('net salary is always less than or equal to gross salary', () => {
    for (const gross of [0, 15000, 35000, 60000, 90000, 150000, 300000]) {
      const result = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 1, isChurchMember: false });
      expect(result.netAnnualSalary).toBeLessThanOrEqual(gross + 0.01);
      expect(result.netAnnualSalary).toBeGreaterThanOrEqual(0);
    }
  });

  it('income tax increases monotonically with gross salary (progressive tariff)', () => {
    const incomes = [20000, 40000, 60000, 80000, 120000, 250000, 400000];
    let previousTax = -1;
    for (const gross of incomes) {
      const result = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 1, isChurchMember: false });
      expect(result.incomeTax).toBeGreaterThan(previousTax);
      previousTax = result.incomeTax;
    }
  });

  it('caps pension and unemployment insurance at the contribution ceiling (BBG)', () => {
    const belowBbg = calculateNetSalary({ grossAnnualSalary: TAX_YEAR_2025.sv.rvBbgJahr, taxClass: 1, isChurchMember: false });
    const aboveBbg = calculateNetSalary({ grossAnnualSalary: TAX_YEAR_2025.sv.rvBbgJahr + 50000, taxClass: 1, isChurchMember: false });
    expect(aboveBbg.pensionInsurance).toBeCloseTo(belowBbg.pensionInsurance, 2);
    expect(aboveBbg.unemploymentInsurance).toBeCloseTo(belowBbg.unemploymentInsurance, 2);
  });

  it('tax class 3 (splitting) results in less income tax than tax class 1 for mid/high income', () => {
    const gross = 70000;
    const class1 = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 1, isChurchMember: false });
    const class3 = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 3, isChurchMember: false });
    expect(class3.incomeTax).toBeLessThan(class1.incomeTax);
  });

  it('tax class 5 approximation results in more income tax than tax class 1 for the same income', () => {
    const gross = 70000;
    const class1 = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 1, isChurchMember: false });
    const class5 = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 5, isChurchMember: false });
    expect(class5.incomeTax).toBeGreaterThan(class1.incomeTax);
  });

  it('tax class 6 results in more income tax than tax class 1 for the same income', () => {
    const gross = 40000;
    const class1 = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 1, isChurchMember: false });
    const class6 = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 6, isChurchMember: false });
    expect(class6.incomeTax).toBeGreaterThan(class1.incomeTax);
  });

  it('church tax adds additional deductions when isChurchMember is true', () => {
    const gross = 50000;
    const withoutChurch = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 1, isChurchMember: false });
    const withChurch = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 1, isChurchMember: true, churchTaxRatePercent: 9 });
    expect(withChurch.churchTax).toBeGreaterThan(0);
    expect(withChurch.netAnnualSalary).toBeLessThan(withoutChurch.netAnnualSalary);
  });

  it('childless surcharge increases care insurance contribution', () => {
    const gross = 50000;
    const withChildren = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 1, isChurchMember: false, isChildlessOver23: false });
    const childless = calculateNetSalary({ grossAnnualSalary: gross, taxClass: 1, isChurchMember: false, isChildlessOver23: true });
    expect(childless.careInsurance).toBeGreaterThan(withChildren.careInsurance);
  });
});
