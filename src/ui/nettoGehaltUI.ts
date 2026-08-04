import { calculateNetSalary, type TaxClass } from '../calculators/nettoGehalt';
import { createField, el, formatCurrency, getBoolean, getNumber, getString, resultRow } from './helpers';

export function render(container: HTMLElement): void {
  const form = el('form', { className: 'calc-form' });
  form.append(
    createField({ id: 'ng-gross', label: 'Bruttojahresgehalt (€)', value: 55000, min: 0 }),
    createField({
      id: 'ng-class',
      label: 'Steuerklasse',
      type: 'select',
      value: '1',
      options: [1, 2, 3, 4, 5, 6].map((n) => ({ value: String(n), label: `Steuerklasse ${n}` })),
    }),
    createField({ id: 'ng-children', label: 'Anzahl Kinder', value: 0, min: 0 }),
    createField({ id: 'ng-childless', label: 'Kinderlos und über 23 (PV-Zuschlag)', type: 'checkbox', value: false }),
    createField({ id: 'ng-saxony', label: 'Beschäftigt in Sachsen', type: 'checkbox', value: false }),
    createField({ id: 'ng-church', label: 'Kirchensteuerpflichtig', type: 'checkbox', value: false }),
    createField({
      id: 'ng-churchRate',
      label: 'Kirchensteuersatz',
      type: 'select',
      value: '9',
      options: [
        { value: '9', label: '9 % (die meisten Bundesländer)' },
        { value: '8', label: '8 % (Bayern, Baden-Württemberg)' },
      ],
    }),
  );

  const results = el('div', { className: 'results' });
  const disclaimer = el('p', {
    className: 'hint',
    textContent:
      'Näherungsrechnung auf Basis der Steuer-/SV-Werte 2025 (Grundtarif §32a EStG, vereinfachte Vorsorgepauschale, Steuerklasse V/VI approximiert). Kein Ersatz für eine offizielle Gehaltsabrechnung.',
  });
  container.append(form, disclaimer, results);

  function update() {
    const result = calculateNetSalary({
      grossAnnualSalary: getNumber(form, 'ng-gross'),
      taxClass: Number(getString(form, 'ng-class')) as TaxClass,
      isChurchMember: getBoolean(form, 'ng-church'),
      churchTaxRatePercent: Number(getString(form, 'ng-churchRate')) as 8 | 9,
      numberOfChildren: getNumber(form, 'ng-children'),
      isChildlessOver23: getBoolean(form, 'ng-childless'),
      isInSaxony: getBoolean(form, 'ng-saxony'),
    });

    results.replaceChildren(
      resultRow('Netto pro Monat', formatCurrency(result.netMonthlySalary), true),
      resultRow('Netto pro Jahr', formatCurrency(result.netAnnualSalary), true),
      resultRow('Zu versteuerndes Einkommen', formatCurrency(result.taxableIncome)),
      resultRow('Einkommensteuer', formatCurrency(result.incomeTax)),
      resultRow('Solidaritätszuschlag', formatCurrency(result.solidaritySurcharge)),
      resultRow('Kirchensteuer', formatCurrency(result.churchTax)),
      resultRow('Rentenversicherung', formatCurrency(result.pensionInsurance)),
      resultRow('Krankenversicherung', formatCurrency(result.healthInsurance)),
      resultRow('Pflegeversicherung', formatCurrency(result.careInsurance)),
      resultRow('Arbeitslosenversicherung', formatCurrency(result.unemploymentInsurance)),
      resultRow('Steuern gesamt', formatCurrency(result.totalTaxes)),
      resultRow('Sozialabgaben gesamt', formatCurrency(result.totalSocialContributions)),
    );
  }

  form.addEventListener('input', update);
  update();
}
