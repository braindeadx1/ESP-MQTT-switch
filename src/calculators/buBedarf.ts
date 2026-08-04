import { round2, clampNonNegative } from './types';

export interface BuBedarfInput {
  /** Aktuelles monatliches Nettoeinkommen */
  netMonthlyIncome: number;
  /**
   * Zielabsicherungsgrad in % des Nettoeinkommens. Übliche Faustregel
   * (angelehnt an DIN 77230, "Basis-Finanzanalyse"): 70–80%.
   */
  targetCoveragePercent?: number;
  /** Monatliche Fixkosten (Miete/Kredite/Lebenshaltung). Falls angegeben, wird
   *  der höhere Wert aus einkommens- und ausgabenbasierter Bedarfsermittlung genommen. */
  fixedMonthlyExpenses?: number;
  /** Gesetzliche Erwerbsminderungsrente, die im Ernstfall zu erwarten ist */
  existingStatutoryPension?: number;
  /** Bereits bestehende private BU-/EU-Renten */
  existingPrivateDisabilityPension?: number;
  /** Sonstiges Einkommen im BU-Fall (z.B. Mieteinnahmen, Partnereinkommen-Anteil) */
  otherMonthlyIncomeInDisabilityCase?: number;
}

export interface BuBedarfResult {
  targetMonthlyPension: number;
  existingCoverage: number;
  monthlyGap: number;
  coverageRatioPercent: number;
}

export function calculateBuBedarf(input: BuBedarfInput): BuBedarfResult {
  const targetCoveragePercent = input.targetCoveragePercent ?? 70;
  const incomeBasedTarget = input.netMonthlyIncome * (targetCoveragePercent / 100);
  const targetMonthlyPension = input.fixedMonthlyExpenses
    ? Math.max(incomeBasedTarget, input.fixedMonthlyExpenses)
    : incomeBasedTarget;

  const existingCoverage =
    (input.existingStatutoryPension ?? 0) +
    (input.existingPrivateDisabilityPension ?? 0) +
    (input.otherMonthlyIncomeInDisabilityCase ?? 0);

  const monthlyGap = clampNonNegative(targetMonthlyPension - existingCoverage);
  const coverageRatioPercent = targetMonthlyPension > 0 ? Math.min(100, (existingCoverage / targetMonthlyPension) * 100) : 100;

  return {
    targetMonthlyPension: round2(targetMonthlyPension),
    existingCoverage: round2(existingCoverage),
    monthlyGap: round2(monthlyGap),
    coverageRatioPercent: round2(coverageRatioPercent),
  };
}
