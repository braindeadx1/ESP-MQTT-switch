import { calculateSavingsPlan, type SolveFor } from '../calculators/savingsPlan';
import { buildYearlyTable, createField, el, formatCurrency, getBoolean, getNumber, getString, resultRow } from './helpers';

export function render(container: HTMLElement): void {
  const form = el('form', { className: 'calc-form' });
  form.append(
    createField({
      id: 'sp-solveFor',
      label: 'Gesuchte Größe',
      type: 'select',
      value: 'finalCapital',
      options: [
        { value: 'finalCapital', label: 'Endkapital' },
        { value: 'years', label: 'Laufzeit' },
        { value: 'monthlyContribution', label: 'Monatliche Sparrate' },
        { value: 'annualInterestRatePercent', label: 'Zinssatz' },
      ],
      hint: 'Wähle, welche Größe berechnet werden soll — die anderen sind dann die Eingaben.',
    }),
    createField({ id: 'sp-initial', label: 'Startkapital (€)', value: 0, min: 0 }),
    createField({ id: 'sp-monthly', label: 'Monatliche Sparrate (€)', value: 300, min: 0 }),
    createField({ id: 'sp-rate', label: 'Zinssatz p.a. (%)', value: 6, step: 0.1 }),
    createField({ id: 'sp-years', label: 'Laufzeit (Jahre)', value: 20, min: 0, max: 80 }),
    createField({ id: 'sp-target', label: 'Zielkapital (€)', value: 100000, min: 0, hint: 'Nur relevant, wenn oben nicht "Endkapital" gewählt ist.' }),
    createField({ id: 'sp-targetIsNet', label: 'Zielkapital ist Netto (nach Steuern)', type: 'checkbox', value: false }),
    createField({ id: 'sp-tax-apply', label: 'Steuern berücksichtigen', type: 'checkbox', value: true }),
    createField({
      id: 'sp-tax-model',
      label: 'Besteuerungsmodell',
      type: 'select',
      value: 'deferred',
      options: [
        { value: 'deferred', label: 'Erst am Ende (z.B. thesaurierender ETF)' },
        { value: 'annual', label: 'Jährlich (z.B. Tagesgeld)' },
      ],
    }),
    createField({ id: 'sp-tax-allowance', label: 'Sparerpauschbetrag p.a. (€)', value: 1000, min: 0 }),
    createField({ id: 'sp-tax-exemption', label: 'Teilfreistellung (%)', value: 30, min: 0, max: 100 }),
    createField({ id: 'sp-tax-capgains', label: 'Abgeltungssteuer (%)', value: 25, min: 0 }),
    createField({ id: 'sp-tax-soli', label: 'Solidaritätszuschlag (%)', value: 5.5, min: 0 }),
    createField({ id: 'sp-tax-church', label: 'Kirchensteuer (%)', value: 0, min: 0 }),
  );

  const results = el('div', { className: 'results' });
  container.append(form, results);

  function update() {
    const solveFor = getString(form, 'sp-solveFor') as SolveFor;
    try {
      const result = calculateSavingsPlan({
        solveFor,
        initialCapital: getNumber(form, 'sp-initial'),
        monthlyContribution: getNumber(form, 'sp-monthly'),
        annualInterestRatePercent: getNumber(form, 'sp-rate'),
        years: getNumber(form, 'sp-years'),
        targetFinalCapital: solveFor === 'finalCapital' ? undefined : getNumber(form, 'sp-target'),
        targetIsNet: getBoolean(form, 'sp-targetIsNet'),
        tax: {
          apply: getBoolean(form, 'sp-tax-apply'),
          model: getString(form, 'sp-tax-model') as 'deferred' | 'annual',
          taxAllowancePerYear: getNumber(form, 'sp-tax-allowance'),
          partialExemptionPercent: getNumber(form, 'sp-tax-exemption'),
          capitalGainsTaxRatePercent: getNumber(form, 'sp-tax-capgains'),
          solidarityRatePercent: getNumber(form, 'sp-tax-soli'),
          churchTaxRatePercent: getNumber(form, 'sp-tax-church'),
        },
      });

      results.replaceChildren(
        resultRow('Nettoendkapital', formatCurrency(result.netFinalCapital), true),
        resultRow('Bruttoendkapital', formatCurrency(result.grossFinalCapital)),
        resultRow('Eingezahltes Kapital', formatCurrency(result.totalContributions)),
        resultRow('Bruttoertrag', formatCurrency(result.grossGain)),
        resultRow('Gezahlte Steuern', formatCurrency(result.taxPaid)),
        resultRow('Monatliche Sparrate', formatCurrency(result.monthlyContribution)),
        resultRow('Zinssatz p.a.', `${result.annualInterestRatePercent} %`),
        resultRow('Laufzeit', `${result.years.toFixed(1)} Jahre`),
        buildYearlyTable(
          ['Jahr', 'Brutto-Endkapital', 'Einzahlungen', 'Steuer', 'Netto-Endkapital'],
          result.yearlyBreakdown.map((y) => [
            String(y.year),
            formatCurrency(y.grossEndCapital),
            formatCurrency(y.contributionsThisYear),
            formatCurrency(y.taxPaidThisYear),
            formatCurrency(y.netEndCapital),
          ]),
        ),
      );
    } catch (err) {
      results.replaceChildren(el('p', { className: 'error', textContent: err instanceof Error ? err.message : String(err) }));
    }
  }

  form.addEventListener('input', update);
  update();
}
