import './style.css';
import { render as renderCompoundInterest } from './ui/compoundInterestUI';
import { render as renderSavingsPlan } from './ui/savingsPlanUI';
import { render as renderNettoGehalt } from './ui/nettoGehaltUI';
import { render as renderNettopolice } from './ui/nettopoliceUI';
import { render as renderBuBedarf } from './ui/buBedarfUI';
import { render as renderAvDepot } from './ui/avDepotUI';

interface Tab {
  id: string;
  label: string;
  render: (container: HTMLElement) => void;
}

const tabs: Tab[] = [
  { id: 'compound-interest', label: 'Zinseszins', render: renderCompoundInterest },
  { id: 'savings-plan', label: 'Sparplan', render: renderSavingsPlan },
  { id: 'netto-gehalt', label: 'Brutto-Netto', render: renderNettoGehalt },
  { id: 'nettopolice', label: 'Nettopolice', render: renderNettopolice },
  { id: 'bu-bedarf', label: 'BU-Bedarf', render: renderBuBedarf },
  { id: 'av-depot', label: 'AV-Depot', render: renderAvDepot },
];

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app root element not found');

const nav = document.createElement('nav');
nav.className = 'tabs';

const panels = document.createElement('div');
panels.className = 'panels';

for (const tab of tabs) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = tab.label;
  button.dataset.tabId = tab.id;
  nav.append(button);

  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.id = `panel-${tab.id}`;
  panels.append(panel);
}

app.append(nav, panels);

const renderedTabs = new Set<string>();

function activateTab(tabId: string) {
  for (const button of nav.querySelectorAll<HTMLButtonElement>('button')) {
    button.classList.toggle('active', button.dataset.tabId === tabId);
  }
  for (const panel of panels.querySelectorAll<HTMLElement>('.panel')) {
    panel.classList.toggle('active', panel.id === `panel-${tabId}`);
  }
  if (!renderedTabs.has(tabId)) {
    const tab = tabs.find((t) => t.id === tabId);
    const panel = document.getElementById(`panel-${tabId}`);
    if (tab && panel) {
      tab.render(panel);
      renderedTabs.add(tabId);
    }
  }
}

nav.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest('button');
  if (button?.dataset.tabId) activateTab(button.dataset.tabId);
});

const firstTab = tabs[0];
if (firstTab) activateTab(firstTab.id);
