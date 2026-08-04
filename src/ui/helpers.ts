export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Record<string, unknown> = {},
  children: (Node | string)[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const child of children) node.append(child);
  return node;
}

const currencyFormatter = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 });
const numberFormatter = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

export function formatPercent(value: number, digits = 1): string {
  return `${numberFormatter.format(Number(value.toFixed(digits)))} %`;
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldConfig {
  id: string;
  label: string;
  type?: 'number' | 'checkbox' | 'select';
  value?: number | boolean | string;
  step?: number | 'any';
  min?: number;
  max?: number;
  options?: SelectOption[];
  hint?: string;
}

export function createField(cfg: FieldConfig): HTMLDivElement {
  const wrapper = el('div', { className: cfg.type === 'checkbox' ? 'field field-checkbox' : 'field' });
  let input: HTMLElement;

  if (cfg.type === 'checkbox') {
    input = el('input', { type: 'checkbox', id: cfg.id, checked: Boolean(cfg.value) });
    const label = el('label', { htmlFor: cfg.id, textContent: cfg.label });
    wrapper.append(input, label);
  } else if (cfg.type === 'select') {
    const label = el('label', { htmlFor: cfg.id, textContent: cfg.label });
    const select = el('select', { id: cfg.id });
    for (const opt of cfg.options ?? []) {
      const optionEl = el('option', { value: opt.value, textContent: opt.label }) as HTMLOptionElement;
      if (String(cfg.value) === opt.value) optionEl.selected = true;
      select.append(optionEl);
    }
    wrapper.append(label, select);
    input = select;
  } else {
    const label = el('label', { htmlFor: cfg.id, textContent: cfg.label });
    input = el('input', {
      type: 'number',
      id: cfg.id,
      value: String(cfg.value ?? ''),
      step: String(cfg.step ?? 'any'),
    });
    if (cfg.min !== undefined) (input as HTMLInputElement).min = String(cfg.min);
    if (cfg.max !== undefined) (input as HTMLInputElement).max = String(cfg.max);
    wrapper.append(label, input);
  }

  if (cfg.hint) wrapper.append(el('p', { className: 'hint', textContent: cfg.hint }));
  return wrapper;
}

export function getNumber(root: ParentNode, id: string): number {
  const input = root.querySelector<HTMLInputElement>('#' + id);
  return input ? Number(input.value) || 0 : 0;
}

export function getBoolean(root: ParentNode, id: string): boolean {
  const input = root.querySelector<HTMLInputElement>('#' + id);
  return input ? input.checked : false;
}

export function getString(root: ParentNode, id: string): string {
  const input = root.querySelector<HTMLInputElement | HTMLSelectElement>('#' + id);
  return input ? input.value : '';
}

export function resultRow(label: string, value: string, emphasize = false): HTMLDivElement {
  return el('div', { className: emphasize ? 'result-row result-row-strong' : 'result-row' }, [
    el('span', { className: 'result-label', textContent: label }),
    el('span', { className: 'result-value', textContent: value }),
  ]);
}

export function buildYearlyTable(headers: string[], rows: string[][]): HTMLDivElement {
  const wrapper = el('div', { className: 'table-wrapper' });
  const table = el('table');
  const thead = el('thead');
  thead.append(el('tr', {}, headers.map((h) => el('th', { textContent: h }))));
  const tbody = el('tbody');
  for (const row of rows) {
    tbody.append(el('tr', {}, row.map((cell) => el('td', { textContent: cell }))));
  }
  table.append(thead, tbody);
  wrapper.append(table);
  return wrapper;
}
