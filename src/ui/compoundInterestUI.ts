import { calculateCompoundInterest } from '../calculators/compoundInterest';
import { buildYearlyTable, createField, el, formatCurrency, getNumber, getString, resultRow } from './helpers';

export function render(container: HTMLElement): void {
  const form = el('form', { className: 'calc-form' });
  form.append(
    createField({ id: 'ci-initial', label: 'Startkapital (€)', value: 5000, min: 0 }),
    createField({ id: 'ci-monthly', label: 'Monatliche Sparrate (€)', value: 200, min: 0 }),
    createField({ id: 'ci-rate', label: 'Zinssatz p.a. (%)', value: 7, step: 0.1 }),
    createField({ id: 'ci-years', label: 'Laufzeit (Jahre)', value: 25, min: 0, max: 80 }),
    createField({
      id: 'ci-timing',
      label: 'Einzahlungszeitpunkt',
      type: 'select',
      value: 'end',
      options: [
        { value: 'end', label: 'Am Monatsende' },
        { value: 'start', label: 'Am Monatsanfang' },
      ],
    }),
    createField({
      id: 'ci-compounding',
      label: 'Verzinsung',
      type: 'select',
      value: 'monthly',
      options: [
        { value: 'monthly', label: 'Monatlich' },
        { value: 'annually', label: 'Jährlich' },
      ],
    }),
  );

  const results = el('div', { className: 'results' });
  container.append(form, results);

  function update() {
    const result = calculateCompoundInterest({
      initialCapital: getNumber(form, 'ci-initial'),
      monthlyContribution: getNumber(form, 'ci-monthly'),
      annualInterestRatePercent: getNumber(form, 'ci-rate'),
      years: getNumber(form, 'ci-years'),
      contributionTiming: getString(form, 'ci-timing') as 'start' | 'end',
      compounding: getString(form, 'ci-compounding') as 'monthly' | 'annually',
    });

    results.replaceChildren(
      resultRow('Endkapital', formatCurrency(result.finalCapital), true),
      resultRow('Eingezahltes Kapital', formatCurrency(result.totalContributions)),
      resultRow('Zinsertrag', formatCurrency(result.totalInterest)),
      buildYearlyTable(
        ['Jahr', 'Startkapital', 'Einzahlungen', 'Zinsen', 'Endkapital'],
        result.yearlyBreakdown.map((y) => [
          String(y.year),
          formatCurrency(y.startCapital),
          formatCurrency(y.contributionsThisYear),
          formatCurrency(y.interestThisYear),
          formatCurrency(y.endCapital),
        ]),
      ),
    );
  }

  form.addEventListener('input', update);
  update();
}
