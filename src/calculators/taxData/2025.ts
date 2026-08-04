/**
 * Näherungswerte für das Steuer-/Sozialversicherungsjahr 2025 (§32a EStG,
 * Sozialversicherungs-Rechengrößenverordnung). Diese Werte wurden ohne
 * Internetzugriff aus Trainingswissen rekonstruiert und sollten vor
 * verbindlicher Nutzung gegen eine offizielle Quelle (z.B. den
 * BMF-Lohn- und Einkommensteuerrechner) geprüft werden. Für ein neueres
 * Steuerjahr einfach eine weitere Datei nach diesem Schema anlegen.
 */
export interface TaxYearConstants {
  year: number;
  /** Arbeitnehmer-Pauschbetrag (Werbungskostenpauschale) */
  arbeitnehmerPauschbetrag: number;
  /** Sonderausgaben-Pauschbetrag */
  sonderausgabenPauschbetrag: number;
  /** Entlastungsbetrag für Alleinerziehende (Steuerklasse 2), erstes Kind */
  entlastungsbetragAlleinerziehendErstesKind: number;
  /** Zusätzlicher Entlastungsbetrag je weiterem Kind */
  entlastungsbetragAlleinerziehendWeiteresKind: number;
  /** Kinderfreibetrag je Kind und Elternteil (nur relevant für Soli/Kirchensteuer-Basis) */
  kinderfreibetragProElternteil: number;
  incomeTax: {
    grundfreibetrag: number;
    zone2End: number;
    zone3End: number;
    zone4End: number;
    zone2: { a: number; b: number };
    zone3: { a: number; b: number; c: number };
    zone4: { rate: number; subtract: number };
    zone5: { rate: number; subtract: number };
  };
  soli: {
    ratePercent: number;
    freigrenzeSingle: number;
    milderungsFactor: number;
  };
  sv: {
    kvBeitragssatzPercent: number;
    kvZusatzbeitragDurchschnittPercent: number;
    kvPvBbgJahr: number;
    pvBeitragssatzPercent: number;
    pvKinderlosenZuschlagPercent: number;
    pvSachsenArbeitnehmerZuschlagPercent: number;
    rvBeitragssatzPercent: number;
    rvBbgJahr: number;
    alvBeitragssatzPercent: number;
  };
}

export const TAX_YEAR_2025: TaxYearConstants = {
  year: 2025,
  arbeitnehmerPauschbetrag: 1230,
  sonderausgabenPauschbetrag: 36,
  entlastungsbetragAlleinerziehendErstesKind: 4260,
  entlastungsbetragAlleinerziehendWeiteresKind: 240,
  kinderfreibetragProElternteil: 4791,
  incomeTax: {
    grundfreibetrag: 12096,
    zone2End: 17443,
    zone3End: 68480,
    zone4End: 277825,
    zone2: { a: 932.3, b: 1400 },
    zone3: { a: 176.64, b: 2397, c: 1015.13 },
    zone4: { rate: 0.42, subtract: 10911.92 },
    zone5: { rate: 0.45, subtract: 19246.67 },
  },
  soli: {
    ratePercent: 5.5,
    freigrenzeSingle: 18130,
    milderungsFactor: 11.9,
  },
  sv: {
    kvBeitragssatzPercent: 14.6,
    kvZusatzbeitragDurchschnittPercent: 2.5,
    kvPvBbgJahr: 66150,
    pvBeitragssatzPercent: 3.6,
    pvKinderlosenZuschlagPercent: 0.6,
    pvSachsenArbeitnehmerZuschlagPercent: 0.5,
    rvBeitragssatzPercent: 18.6,
    rvBbgJahr: 96600,
    alvBeitragssatzPercent: 2.6,
  },
};
