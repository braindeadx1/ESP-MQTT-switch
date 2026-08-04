import { calculateNettopolice } from '../calculators/nettopolice';
import { createField, el, formatCurrency, getBoolean, getNumber, resultRow } from './helpers';

export function render(container: HTMLElement): void {
  const form = el('form', { className: 'calc-form' });
  form.append(
    createField({ id: 'np-monthly', label: 'Monatlicher Beitrag (€)', value: 200, min: 0 }),
    createField({ id: 'np-years', label: 'Laufzeit (Jahre)', value: 30, min: 1, max: 60 }),
    createField({ id: 'np-return', label: 'Bruttorendite p.a. (%)', value: 7, step: 0.1 }),
    el('h3', { textContent: 'Direktanlage (ETF-Depot)' }),
    createField({ id: 'np-etf-ter', label: 'ETF-Kosten (TER, %)', value: 0.2, step: 0.01, min: 0 }),
    createField({ id: 'np-etf-exemption', label: 'Teilfreistellung (%)', value: 30, min: 0, max: 100 }),
    createField({ id: 'np-etf-allowance', label: 'Sparerpauschbetrag p.a. (€)', value: 1000, min: 0 }),
    el('h3', { textContent: 'Nettopolice (ETF-Rentenversicherung)' }),
    createField({ id: 'np-policy-ter', label: 'Fondskosten in der Police (%)', value: 0.9, step: 0.01, min: 0 }),
    createField({ id: 'np-policy-acq', label: 'Abschlusskosten (% der Beitragssumme)', value: 2.5, step: 0.1, min: 0 }),
    createField({ id: 'np-policy-acqYears', label: 'Verrechnungszeitraum Abschlusskosten (Jahre)', value: 5, min: 1 }),
    createField({ id: 'np-policy-adminContrib', label: 'Laufende Kosten (% vom Beitrag)', value: 3, step: 0.1, min: 0 }),
    createField({ id: 'np-policy-adminCapital', label: 'Laufende Kosten (% vom Guthaben p.a.)', value: 0.3, step: 0.01, min: 0 }),
    createField({ id: 'np-policy-halfIncome', label: 'Halbeinkünfteverfahren anwendbar (≥12 Jahre, Auszahlung ≥62)', type: 'checkbox', value: true }),
    createField({ id: 'np-policy-taxRate', label: 'Pers. Steuersatz in Auszahlungsphase (%)', value: 30, min: 0, max: 45 }),
    el('h3', { textContent: 'Allgemein' }),
    createField({ id: 'np-capgains', label: 'Abgeltungssteuer (%)', value: 25, min: 0 }),
    createField({ id: 'np-soli', label: 'Solidaritätszuschlag (%)', value: 5.5, min: 0 }),
  );

  const results = el('div', { className: 'results' });
  container.append(form, results);

  function update() {
    const result = calculateNettopolice({
      monthlyContribution: getNumber(form, 'np-monthly'),
      years: getNumber(form, 'np-years'),
      annualReturnBeforeCostsPercent: getNumber(form, 'np-return'),
      etf: {
        terPercent: getNumber(form, 'np-etf-ter'),
        partialExemptionPercent: getNumber(form, 'np-etf-exemption'),
        taxAllowancePerYear: getNumber(form, 'np-etf-allowance'),
      },
      policy: {
        terPercent: getNumber(form, 'np-policy-ter'),
        acquisitionCostPercent: getNumber(form, 'np-policy-acq'),
        acquisitionCostAmortizationYears: getNumber(form, 'np-policy-acqYears'),
        administrationCostPercentOfContribution: getNumber(form, 'np-policy-adminContrib'),
        administrationCostPercentOfCapital: getNumber(form, 'np-policy-adminCapital'),
        personalIncomeTaxRatePercent: getNumber(form, 'np-policy-taxRate'),
        halfIncomeMethodApplies: getBoolean(form, 'np-policy-halfIncome'),
      },
      capitalGainsTaxRatePercent: getNumber(form, 'np-capgains'),
      solidarityRatePercent: getNumber(form, 'np-soli'),
    });

    results.replaceChildren(
      resultRow(
        `Günstiger: ${result.betterOption === 'etf' ? 'Direktanlage (ETF-Depot)' : 'Nettopolice'}`,
        `Differenz: ${formatCurrency(result.netPayoutDifference)}`,
        true,
      ),
      el('h3', { textContent: 'Direktanlage (ETF-Depot)' }),
      resultRow('Eingezahlt', formatCurrency(result.etf.totalContributions)),
      resultRow('Bruttokapital', formatCurrency(result.etf.grossFinalCapital)),
      resultRow('Ertrag', formatCurrency(result.etf.gain)),
      resultRow('Steuer', formatCurrency(result.etf.tax)),
      resultRow('Netto-Auszahlung', formatCurrency(result.etf.netPayout), true),
      el('h3', { textContent: 'Nettopolice' }),
      resultRow('Eingezahlt', formatCurrency(result.policy.totalContributions)),
      resultRow('Kosten gesamt', formatCurrency(result.policy.totalCosts)),
      resultRow('Bruttokapital', formatCurrency(result.policy.grossFinalCapital)),
      resultRow('Ertrag', formatCurrency(result.policy.gain)),
      resultRow('Steuer', formatCurrency(result.policy.tax)),
      resultRow('Netto-Auszahlung', formatCurrency(result.policy.netPayout), true),
    );
  }

  form.addEventListener('input', update);
  update();
}
