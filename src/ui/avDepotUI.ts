import { calculateAvDepot } from '../calculators/avDepot';
import { createField, el, formatCurrency, getBoolean, getNumber, resultRow } from './helpers';

export function render(container: HTMLElement): void {
  const form = el('form', { className: 'calc-form' });
  form.append(
    el('p', {
      className: 'hint',
      textContent:
        'Das "Altersvorsorgedepot" war zum Zeitpunkt der Implementierung noch nicht final gesetzlich geregelt — alle Förderwerte sind frei einstellbare Platzhalter.',
    }),
    createField({ id: 'av-contribution', label: 'Eigenbeitrag pro Jahr (€)', value: 2400, min: 0 }),
    createField({ id: 'av-years', label: 'Laufzeit (Jahre)', value: 30, min: 1, max: 60 }),
    createField({ id: 'av-return', label: 'Bruttorendite p.a. (%)', value: 7, step: 0.1 }),
    createField({ id: 'av-ter', label: 'ETF-Kosten (TER, %)', value: 0.2, step: 0.01, min: 0 }),
    el('h3', { textContent: 'Förderung' }),
    createField({ id: 'av-grundzulage', label: 'Grundzulage pro Jahr (€)', value: 175, min: 0 }),
    createField({ id: 'av-kinderzulage', label: 'Kinderzulage pro Kind und Jahr (€)', value: 300, min: 0 }),
    createField({ id: 'av-children', label: 'Anzahl Kinder', value: 0, min: 0 }),
    createField({ id: 'av-minContribution', label: 'Mindesteigenbeitrag für volle Förderung (€/Jahr)', value: 1200, min: 0 }),
    el('h3', { textContent: 'Auszahlungsphase' }),
    createField({ id: 'av-downstreamTax', label: 'Nachgelagerte Besteuerung (volle Auszahlung steuerpflichtig)', type: 'checkbox', value: true }),
    createField({ id: 'av-retirementTaxRate', label: 'Pers. Steuersatz im Ruhestand (%)', value: 25, min: 0, max: 45 }),
    el('h3', { textContent: 'Vergleich: normales ETF-Depot' }),
    createField({ id: 'av-etf-exemption', label: 'Teilfreistellung (%)', value: 30, min: 0, max: 100 }),
    createField({ id: 'av-etf-allowance', label: 'Sparerpauschbetrag p.a. (€)', value: 1000, min: 0 }),
    createField({ id: 'av-etf-capgains', label: 'Abgeltungssteuer (%)', value: 25, min: 0 }),
    createField({ id: 'av-etf-soli', label: 'Solidaritätszuschlag (%)', value: 5.5, min: 0 }),
  );

  const results = el('div', { className: 'results' });
  container.append(form, results);

  function update() {
    const result = calculateAvDepot({
      ownAnnualContribution: getNumber(form, 'av-contribution'),
      years: getNumber(form, 'av-years'),
      annualReturnBeforeCostsPercent: getNumber(form, 'av-return'),
      etfTerPercent: getNumber(form, 'av-ter'),
      subsidy: {
        grundzulagePerYear: getNumber(form, 'av-grundzulage'),
        kinderzulagePerYear: getNumber(form, 'av-kinderzulage'),
        numberOfChildren: getNumber(form, 'av-children'),
        minContributionForFullSubsidy: getNumber(form, 'av-minContribution'),
      },
      withdrawal: {
        fullDownstreamTaxation: getBoolean(form, 'av-downstreamTax'),
        personalIncomeTaxRatePercentInRetirement: getNumber(form, 'av-retirementTaxRate'),
      },
      comparisonEtf: {
        partialExemptionPercent: getNumber(form, 'av-etf-exemption'),
        taxAllowancePerYear: getNumber(form, 'av-etf-allowance'),
        capitalGainsTaxRatePercent: getNumber(form, 'av-etf-capgains'),
        solidarityRatePercent: getNumber(form, 'av-etf-soli'),
      },
    });

    results.replaceChildren(
      resultRow(
        `Günstiger: ${result.betterOption === 'avDepot' ? 'AV-Depot' : 'Normales ETF-Depot'}`,
        `Differenz: ${formatCurrency(result.netPayoutDifference)}`,
        true,
      ),
      el('h3', { textContent: 'AV-Depot' }),
      resultRow('Eigenbeitrag gesamt', formatCurrency(result.avDepot.totalOwnContributions)),
      resultRow('Staatliche Förderung gesamt', formatCurrency(result.avDepot.totalSubsidy)),
      resultRow('Bruttokapital', formatCurrency(result.avDepot.grossFinalCapital)),
      resultRow('Steuer bei Auszahlung', formatCurrency(result.avDepot.tax)),
      resultRow('Netto-Auszahlung', formatCurrency(result.avDepot.netPayout), true),
      el('h3', { textContent: 'Normales ETF-Depot' }),
      resultRow('Eigenbeitrag gesamt', formatCurrency(result.normalDepot.totalOwnContributions)),
      resultRow('Bruttokapital', formatCurrency(result.normalDepot.grossFinalCapital)),
      resultRow('Steuer bei Auszahlung', formatCurrency(result.normalDepot.tax)),
      resultRow('Netto-Auszahlung', formatCurrency(result.normalDepot.netPayout), true),
    );
  }

  form.addEventListener('input', update);
  update();
}
