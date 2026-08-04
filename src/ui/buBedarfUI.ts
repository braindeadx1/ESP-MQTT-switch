import { calculateBuBedarf } from '../calculators/buBedarf';
import { createField, el, formatCurrency, formatPercent, getNumber, resultRow } from './helpers';

export function render(container: HTMLElement): void {
  const form = el('form', { className: 'calc-form' });
  form.append(
    createField({ id: 'bu-income', label: 'Aktuelles Nettoeinkommen (mtl., €)', value: 3000, min: 0 }),
    createField({ id: 'bu-coverage', label: 'Zielabsicherungsgrad (%)', value: 70, min: 0, max: 100, hint: 'Faustregel angelehnt an DIN 77230: 70–80 % des Nettoeinkommens.' }),
    createField({ id: 'bu-expenses', label: 'Monatliche Fixkosten (€, optional)', value: 0, min: 0 }),
    createField({ id: 'bu-statutory', label: 'Gesetzliche Erwerbsminderungsrente (mtl., €)', value: 0, min: 0 }),
    createField({ id: 'bu-private', label: 'Bestehende private BU-/EU-Rente (mtl., €)', value: 0, min: 0 }),
    createField({ id: 'bu-other', label: 'Sonstiges Einkommen im BU-Fall (mtl., €)', value: 0, min: 0 }),
  );

  const results = el('div', { className: 'results' });
  container.append(form, results);

  function update() {
    const result = calculateBuBedarf({
      netMonthlyIncome: getNumber(form, 'bu-income'),
      targetCoveragePercent: getNumber(form, 'bu-coverage'),
      fixedMonthlyExpenses: getNumber(form, 'bu-expenses') || undefined,
      existingStatutoryPension: getNumber(form, 'bu-statutory'),
      existingPrivateDisabilityPension: getNumber(form, 'bu-private'),
      otherMonthlyIncomeInDisabilityCase: getNumber(form, 'bu-other'),
    });

    results.replaceChildren(
      resultRow('Empfohlene BU-Rente (Lücke)', formatCurrency(result.monthlyGap), true),
      resultRow('Zielabsicherung', formatCurrency(result.targetMonthlyPension)),
      resultRow('Bereits vorhandene Absicherung', formatCurrency(result.existingCoverage)),
      resultRow('Deckungsgrad', formatPercent(result.coverageRatioPercent, 0)),
    );
  }

  form.addEventListener('input', update);
  update();
}
