import { round2, clampNonNegative } from './types';
import { TAX_YEAR_2025, type TaxYearConstants } from './taxData/2025';

export type TaxClass = 1 | 2 | 3 | 4 | 5 | 6;

export interface NetSalaryInput {
  /** Bruttojahresgehalt in Euro */
  grossAnnualSalary: number;
  taxClass: TaxClass;
  isChurchMember: boolean;
  /** 8 (Bayern/Baden-Württemberg) oder 9 (übrige Bundesländer). Default 9. */
  churchTaxRatePercent?: 8 | 9;
  /** Anzahl Kinder (wirkt sich auf Soli-/Kirchensteuer-Basis und Steuerklasse 2 aus) */
  numberOfChildren?: number;
  /** Kinderlos und älter als 23 -> Pflegeversicherungs-Zuschlag */
  isChildlessOver23?: boolean;
  /** Sachsen hat eine abweichende Aufteilung des Pflegeversicherungsbeitrags */
  isInSaxony?: boolean;
  taxYear?: TaxYearConstants;
}

export interface NetSalaryResult {
  grossAnnualSalary: number;
  taxableIncome: number;
  incomeTax: number;
  solidaritySurcharge: number;
  churchTax: number;
  pensionInsurance: number;
  healthInsurance: number;
  careInsurance: number;
  unemploymentInsurance: number;
  totalTaxes: number;
  totalSocialContributions: number;
  netAnnualSalary: number;
  netMonthlySalary: number;
}

/** Einkommensteuer nach Grundtarif, §32a Abs. 1 EStG. zvE wird auf volle Euro abgerundet. */
function grundtarif(zuVersteuerndesEinkommen: number, c: TaxYearConstants['incomeTax']): number {
  const zvE = Math.floor(clampNonNegative(zuVersteuerndesEinkommen));
  if (zvE <= c.grundfreibetrag) return 0;
  if (zvE <= c.zone2End) {
    const y = (zvE - c.grundfreibetrag) / 10000;
    return (c.zone2.a * y + c.zone2.b) * y;
  }
  if (zvE <= c.zone3End) {
    const z = (zvE - c.zone2End) / 10000;
    return (c.zone3.a * z + c.zone3.b) * z + c.zone3.c;
  }
  if (zvE <= c.zone4End) {
    return c.zone4.rate * zvE - c.zone4.subtract;
  }
  return c.zone5.rate * zvE - c.zone5.subtract;
}

/** Splittingtarif für Ehegatten, §32a Abs. 5 EStG: 2 x Grundtarif auf die Hälfte des zvE. */
function splittingtarif(zuVersteuerndesEinkommen: number, c: TaxYearConstants['incomeTax']): number {
  return 2 * grundtarif(zuVersteuerndesEinkommen / 2, c);
}

/**
 * Näherung für Steuerklasse V über die sogenannte Vervielfältigungsmethode
 * (§39b Abs. 2 Satz 7 EStG, vereinfacht): ESt(1,25 x zvE) - ESt(0,25 x zvE).
 * Dies bildet die stärkere Progression von Steuerklasse V nach, ohne das
 * Einkommen des Ehepartners zu kennen. Für exakte Werte bitte einen
 * offiziellen Lohnsteuerrechner verwenden.
 */
function steuerklasse5Approx(zuVersteuerndesEinkommen: number, c: TaxYearConstants['incomeTax']): number {
  return grundtarif(zuVersteuerndesEinkommen * 1.25, c) - grundtarif(zuVersteuerndesEinkommen * 0.25, c);
}

function solidaritySurcharge(incomeTax: number, s: TaxYearConstants['soli']): number {
  if (incomeTax <= s.freigrenzeSingle) return 0;
  const full = incomeTax * (s.ratePercent / 100);
  const milderung = (incomeTax - s.freigrenzeSingle) * (s.milderungsFactor / 100);
  return Math.min(full, milderung);
}

export function calculateNetSalary(input: NetSalaryInput): NetSalaryResult {
  const c = input.taxYear ?? TAX_YEAR_2025;
  const gross = clampNonNegative(input.grossAnnualSalary);
  const numberOfChildren = input.numberOfChildren ?? 0;

  const kvBase = Math.min(gross, c.sv.kvPvBbgJahr);
  const healthInsuranceRate = (c.sv.kvBeitragssatzPercent + c.sv.kvZusatzbeitragDurchschnittPercent) / 2 / 100;
  const healthInsurance = kvBase * healthInsuranceRate;

  const pvEmployeeRatePercent =
    c.sv.pvBeitragssatzPercent / 2 + (input.isInSaxony ? c.sv.pvSachsenArbeitnehmerZuschlagPercent : 0) +
    (input.isChildlessOver23 ? c.sv.pvKinderlosenZuschlagPercent : 0);
  const careInsurance = kvBase * (pvEmployeeRatePercent / 100);

  const rvBase = Math.min(gross, c.sv.rvBbgJahr);
  const pensionInsurance = rvBase * (c.sv.rvBeitragssatzPercent / 2 / 100);
  const unemploymentInsurance = rvBase * (c.sv.alvBeitragssatzPercent / 2 / 100);

  // Vorsorgepauschale (vereinfacht): tatsächlich gezahlte RV-/KV-/PV-Beiträge
  // mindern das zu versteuernde Einkommen beim Lohnsteuerabzug.
  const vorsorgepauschale = pensionInsurance + healthInsurance + careInsurance;

  let taxableIncome: number;
  let incomeTax: number;

  if (input.taxClass === 6) {
    // Keine Pauschbeträge, kein Entlastungsbetrag.
    taxableIncome = clampNonNegative(gross - vorsorgepauschale);
    incomeTax = grundtarif(taxableIncome, c.incomeTax);
  } else {
    let deduction = c.arbeitnehmerPauschbetrag + c.sonderausgabenPauschbetrag + vorsorgepauschale;
    if (input.taxClass === 2) {
      deduction +=
        c.entlastungsbetragAlleinerziehendErstesKind +
        Math.max(0, numberOfChildren - 1) * c.entlastungsbetragAlleinerziehendWeiteresKind;
    }
    taxableIncome = clampNonNegative(gross - deduction);

    if (input.taxClass === 3) {
      incomeTax = splittingtarif(taxableIncome, c.incomeTax);
    } else if (input.taxClass === 5) {
      incomeTax = steuerklasse5Approx(taxableIncome, c.incomeTax);
    } else {
      incomeTax = grundtarif(taxableIncome, c.incomeTax);
    }
  }
  incomeTax = clampNonNegative(incomeTax);

  // Kinderfreibeträge mindern nur die Bemessungsgrundlage für Soli/Kirchensteuer, nicht die Lohnsteuer selbst.
  const kinderfreibetragBasis = clampNonNegative(taxableIncome - numberOfChildren * c.kinderfreibetragProElternteil * 2);
  const fiktiveEstFuerZuschlagsteuern =
    input.taxClass === 3
      ? splittingtarif(kinderfreibetragBasis, c.incomeTax)
      : input.taxClass === 5
        ? steuerklasse5Approx(kinderfreibetragBasis, c.incomeTax)
        : grundtarif(kinderfreibetragBasis, c.incomeTax);

  const soli = solidaritySurcharge(fiktiveEstFuerZuschlagsteuern, c.soli);
  const churchTaxRate = input.isChurchMember ? (input.churchTaxRatePercent ?? 9) : 0;
  const churchTax = input.isChurchMember ? fiktiveEstFuerZuschlagsteuern * (churchTaxRate / 100) : 0;

  const totalTaxes = incomeTax + soli + churchTax;
  const totalSocialContributions = pensionInsurance + healthInsurance + careInsurance + unemploymentInsurance;
  const netAnnualSalary = gross - totalTaxes - totalSocialContributions;

  return {
    grossAnnualSalary: round2(gross),
    taxableIncome: round2(taxableIncome),
    incomeTax: round2(incomeTax),
    solidaritySurcharge: round2(soli),
    churchTax: round2(churchTax),
    pensionInsurance: round2(pensionInsurance),
    healthInsurance: round2(healthInsurance),
    careInsurance: round2(careInsurance),
    unemploymentInsurance: round2(unemploymentInsurance),
    totalTaxes: round2(totalTaxes),
    totalSocialContributions: round2(totalSocialContributions),
    netAnnualSalary: round2(netAnnualSalary),
    netMonthlySalary: round2(netAnnualSalary / 12),
  };
}
