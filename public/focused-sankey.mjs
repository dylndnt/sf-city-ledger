import { money } from './model.mjs';
import { compareSpending, spendingLevels } from './drilldown.mjs';

const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const sum = values => values.reduce((total, value) => total + value, 0);
const exactMoney = cents => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2,
}).format(cents / 100);
const signedMoney = cents => cents === 0 ? 'no change' : `${cents > 0 ? '+' : '−'}${money(Math.abs(cents))}`;
const comparison = (entry, previousYear) => entry.previous === null
  ? 'Prior-year amount unavailable'
  : `FY${previousYear} ${money(entry.previous)} · ${signedMoney(entry.change)}${entry.previous > 0 ? ` · ${entry.change > 0 ? '+' : ''}${((entry.change / entry.previous) * 100).toFixed(1)}%` : ''}`;

function lines(label, limit = 26) {
  const result = [];
  let line = '';
  for (const word of label.split(' ')) {
    if (line && `${line} ${word}`.length > limit) {
      result.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) result.push(line);
  return result;
}

function ribbon(x0, x1, y0, y1, thickness) {
  const mid = (x0 + x1) / 2;
  return `M ${x0} ${y0} C ${mid} ${y0}, ${mid} ${y1}, ${x1} ${y1}
    L ${x1} ${y1 + thickness} C ${mid} ${y1 + thickness}, ${mid} ${y0 + thickness}, ${x0} ${y0 + thickness} Z`;
}

function siblingRail(data, previousData, group, fundCode, path) {
  const depth = path.length - 1;
  const siblings = compareSpending(data, previousData, group, fundCode, path.slice(0, -1)).entries;
  return `<div class="focus-rail" aria-label="${safe(spendingLevels[depth].name)} choices">
    <div class="focus-rail-title"><strong>${safe(spendingLevels[depth].name)}</strong><span>${safe(spendingLevels[depth].description)}</span></div>
    <div class="focus-sibling-list">${siblings.map(item => `<button type="button" class="focus-sibling${item.code === path[depth] ? ' is-current' : ''}"
      data-branch-depth="${depth}" data-branch-code="${safe(item.code)}"${item.code === path[depth] ? ' aria-current="step"' : ''}>
      <span>${safe(item.label)}</span><strong>${money(item.amount)}</strong></button>`).join('')}</div>
  </div>`;
}

function splitDiagram(selected, fiscalYear) {
  const entries = selected.entries;
  const positive = sum(entries.map(entry => Math.max(0, entry.amount)));
  const scale = 310 / Math.max(1, positive);
  const children = entries.map(entry => {
    const labelLines = lines(entry.label);
    return { ...entry, labelLines, thickness: Math.max(0, entry.amount) * scale,
      height: Math.max(58 + (labelLines.length - 1) * 14, Math.max(0, entry.amount) * scale) };
  });
  const contentHeight = sum(children.map(child => child.height)) + Math.max(0, children.length - 1) * 10;
  const height = Math.max(610, contentHeight + 90);
  let cursor = (height - contentHeight) / 2;
  for (const child of children) { child.y = cursor; cursor += child.height + 10; }
  const parentY = 75;
  let sourceOffset = 0;
  const ribbons = children.map(child => {
    if (child.thickness <= 0) return '';
    const y0 = parentY + sourceOffset;
    const y1 = child.y + (child.height - child.thickness) / 2;
    sourceOffset += child.thickness;
    return `<path class="focus-ribbon" d="${ribbon(250, 565, y0, y1, child.thickness)}"
      data-flow="true" data-amount="${safe(exactMoney(child.amount))}"
      data-route="${safe(`${selected.breadcrumbs.at(-1).label} → ${child.label}`)}" tabindex="0"
      aria-label="${safe(`${selected.breadcrumbs.at(-1).label} to ${child.label}: ${exactMoney(child.amount)}`)}"/>`;
  }).join('');
  const nodes = children.map(child => {
    const labelY = child.y + 17;
    const amountY = labelY + child.labelLines.length * 14;
    return `<g class="focus-child" data-next-code="${safe(child.code)}" role="button" tabindex="0"
      aria-label="Open ${safe(child.label)}: ${safe(exactMoney(child.amount))}">
      <rect class="focus-child-hit" x="559" y="${child.y}" width="286" height="${child.height}" rx="8"/>
      <rect class="focus-child-bar" x="565" y="${child.y + (child.height - Math.max(4, child.thickness)) / 2}"
        width="8" height="${Math.max(4, child.thickness)}" rx="4"/>
      <text class="focus-child-name" x="586" y="${labelY}">${child.labelLines.map((line, index) =>
        `<tspan x="586" dy="${index ? 14 : 0}">${safe(line)}</tspan>`).join('')}</text>
      <text class="focus-child-value" x="586" y="${amountY}">${money(child.amount)}</text>
      <text class="focus-child-prior" x="586" y="${amountY + 14}">${safe(comparison(child, Number(fiscalYear) - 1))}</text>
    </g>`;
  }).join('');
  const parentLines = lines(selected.breadcrumbs.at(-1).label, 22);
  return `<svg class="focus-desktop-svg" viewBox="0 0 850 ${height}" role="group" aria-label="${safe(selected.breadcrumbs.at(-1).label)} spending split into ${entries.length} ${safe(selected.level.name.toLowerCase())} categories" xmlns="http://www.w3.org/2000/svg">
    <text class="focus-column-heading" x="24" y="31">SELECTED ${safe(spendingLevels[selected.breadcrumbs.length - 1].name.toUpperCase())}</text>
    <text class="focus-column-heading" x="565" y="31">${safe(selected.level.name.toUpperCase())}</text>
    <g class="focus-ribbons">${ribbons}</g>
    <g class="focus-parent"><rect x="24" y="${parentY}" width="226" height="310" rx="12"/>
      <text class="focus-parent-name" x="43" y="${parentY + 30}">${parentLines.map((line, index) =>
        `<tspan x="43" dy="${index ? 19 : 0}">${safe(line)}</tspan>`).join('')}</text>
      <text class="focus-parent-value" x="43" y="${parentY + 278}">${money(selected.total)}</text>
    </g>
    <g class="focus-children">${nodes}</g>
  </svg>`;
}

function splitDiagramMobile(selected, fiscalYear) {
  const entries = selected.entries;
  const positive = sum(entries.map(entry => Math.max(0, entry.amount)));
  const scale = 210 / Math.max(1, positive);
  const children = entries.map(entry => {
    const labelLines = lines(entry.label, 17);
    return { ...entry, labelLines, thickness: Math.max(0, entry.amount) * scale,
      height: Math.max(70 + (labelLines.length - 1) * 13, Math.max(0, entry.amount) * scale) };
  });
  const contentHeight = sum(children.map(child => child.height)) + Math.max(0, children.length - 1) * 8;
  const height = Math.max(590, contentHeight + 72);
  let y = 56;
  let sourceOffset = 0;
  const ribbons = [];
  const nodes = [];
  for (const child of children) {
    if (child.thickness > 0) {
      ribbons.push(`<path class="focus-ribbon" d="${ribbon(80, 110, 70 + sourceOffset,
        y + (child.height - child.thickness) / 2, child.thickness)}" data-flow="true"
        data-amount="${safe(exactMoney(child.amount))}"
        data-route="${safe(`${selected.breadcrumbs.at(-1).label} → ${child.label}`)}" tabindex="0"/>`);
      sourceOffset += child.thickness;
    }
    const labelY = y + 15;
    const amountY = labelY + child.labelLines.length * 13;
    const prior = child.previous === null ? 'Prior year unavailable' : `FY${Number(fiscalYear) - 1} ${money(child.previous)}`;
    const change = child.previous === null ? '' : `${signedMoney(child.change)}${child.previous > 0 ? ` · ${child.change > 0 ? '+' : ''}${((child.change / child.previous) * 100).toFixed(1)}%` : ''}`;
    nodes.push(`<g class="focus-mobile-child" data-next-code="${safe(child.code)}" role="button" tabindex="0"
      aria-label="Open ${safe(child.label)}: ${safe(exactMoney(child.amount))}">
      <rect class="focus-mobile-hit" x="105" y="${y}" width="172" height="${child.height}" rx="7"/>
      <rect class="focus-mobile-bar" x="110" y="${y + (child.height - Math.max(4, child.thickness)) / 2}"
        width="6" height="${Math.max(4, child.thickness)}" rx="3"/>
      <text class="focus-mobile-name" x="126" y="${labelY}">${child.labelLines.map((line, index) =>
        `<tspan x="126" dy="${index ? 13 : 0}">${safe(line)}</tspan>`).join('')}</text>
      <text class="focus-mobile-value" x="126" y="${amountY}">${money(child.amount)}</text>
      <text class="focus-mobile-prior" x="126" y="${amountY + 12}">${safe(prior)}</text>
      <text class="focus-mobile-prior" x="126" y="${amountY + 24}">${safe(change)}</text>
    </g>`);
    y += child.height + 8;
  }
  return `<svg class="focus-mobile-svg" viewBox="0 0 280 ${height}" role="group"
    aria-label="${safe(selected.breadcrumbs.at(-1).label)} spending split into ${entries.length} ${safe(selected.level.name.toLowerCase())} categories" xmlns="http://www.w3.org/2000/svg">
    <text class="focus-column-heading" x="8" y="30">SELECTED</text>
    <text class="focus-column-heading" x="110" y="30">${safe(selected.level.name.toUpperCase())}</text>
    <g class="focus-ribbons">${ribbons.join('')}</g>
    <g class="focus-mobile-parent"><rect x="8" y="70" width="72" height="210" rx="10"/>
      <text x="16" y="97">${money(selected.total)}</text></g>
    <g class="focus-children">${nodes.join('')}</g>
  </svg>`;
}

export function renderFocusedSankey(data, group, fundCode, path, previousData = null) {
  if (!path.length) throw new Error('select a spending area first');
  const selected = compareSpending(data, previousData, group, fundCode, path);
  const level = selected.level?.name ?? 'Payees and vouchers';
  const prior = comparison({ previous: selected.previous, change: selected.change }, Number(data.fiscalYear) - 1);
  const diagram = selected.level ? splitDiagram(selected, data.fiscalYear) + splitDiagramMobile(selected, data.fiscalYear)
    : `<div class="focus-payee-destination"><strong>Payees and vouchers</strong><span>Paid voucher records appear below for this detailed cost.</span><button type="button" data-scroll-payees>See paid vendors ↓</button></div>`;
  const breadcrumbs = `<nav class="focus-breadcrumb" aria-label="Spending path"><button type="button" data-depth="-1">All spending</button>${selected.breadcrumbs.map((item, index) =>
    `<span aria-hidden="true">›</span><button type="button" data-depth="${index}"${index === path.length - 1 ? ' aria-current="page"' : ''}>${safe(item.label)}</button>`).join('')}</nav>`;
  return `<figure class="focused-sankey" data-focus-depth="${path.length}"
    data-focus-key="${safe(encodeURIComponent(JSON.stringify([group, fundCode, path])))}">
    <header class="focus-header"><div><p>Spending flow · level ${path.length} of ${spendingLevels.length}</p>
      <h2 class="focus-heading" tabindex="-1">${safe(selected.breadcrumbs.at(-1).label)}</h2>
      ${breadcrumbs}<span class="focus-comparison"><small>Recorded spending</small>${money(selected.total)} <span>· ${safe(prior)}</span></span></div>
      <button type="button" data-depth="-1">View full flow ↖</button></header>
    <div class="focus-guide"><span>${safe(spendingLevels[path.length - 1].name)} → ${safe(level)}</span>
      <span>${selected.level ? 'Select a branch to continue' : 'Vendor payments are listed below'}</span></div>
    <div class="focus-chart">${siblingRail(data, previousData, group, fundCode, path)}
      <div class="focus-canvas">${selected.level ? '<button class="focus-jump" type="button" data-jump-branches>See next categories ↓</button>' : ''}
      <div class="focus-canvas-scroll">${diagram}</div></div></div>
    <div class="flow-tooltip" aria-hidden="true" hidden><strong data-tooltip-amount></strong><span data-tooltip-route></span></div>
    <figcaption>Ribbon width shows positive recorded spending. Negative entries remain labeled in their category. Voucher payments use a separate source and may not equal this total.</figcaption>
  </figure>`;
}
