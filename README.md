# Finanz-Rechner

Eigenständige, für den privaten Gebrauch neu implementierte Sammlung von Finanzrechnern,
inspiriert von der Rechner-Auswahl auf [finanzfluss.de](https://finanzfluss.de). Der Code
ist unabhängig neu geschrieben (keine Übernahme aus dem AGPL-3.0-lizenzierten
[finanzfluss/calculators](https://github.com/finanzfluss/calculators)-Repo) und basiert auf
öffentlich dokumentierten Finanz- und Steuerformeln (Stand Steuerjahr 2025).

## Enthaltene Rechner

1. **Zinseszins-Rechner** – Kapitalentwicklung mit Zinseszinseffekt
2. **Sparplan-Rechner** – löst nach Endkapital, Laufzeit, Sparrate oder Zinssatz auf, inkl. Abgeltungssteuer & Sparerpauschbetrag
3. **Brutto-Netto-Rechner** – deutsches Nettogehalt nach Steuerklasse, Bundesland, Sozialversicherung
4. **Nettopolice-Rechner** – ETF-Rentenversicherung vs. Direktanlage
5. **BU-Bedarfsrechner** – Berufsunfähigkeits-Absicherungsbedarf (angelehnt an DIN 77230)
6. **AV-Depot-Rechner** – gefördertes Altersvorsorgedepot vs. normales ETF-Depot

## Nutzung

```bash
npm install
npm run dev      # Web-UI unter http://localhost:5173
npm test         # Testsuite (Vitest)
npm run build    # Typecheck + Produktions-Build
```

## Hinweis

Alle steuer- und sozialversicherungsrechtlichen Werte sind Näherungen auf Basis der
2025 gültigen Sätze und Grenzwerte (§32a EStG, Beitragsbemessungsgrenzen etc.). Für
verbindliche Berechnungen (z. B. Gehaltsabrechnung, Versicherungsbedarf) immer einen
Steuerberater bzw. unabhängigen Versicherungsberater konsultieren. Keine Gewähr für
Richtigkeit oder Vollständigkeit.
