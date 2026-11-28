import { money, share } from './model.mjs';
import { compareSpending, outcomeUrl, spendingLevels } from './drilldown.mjs';

const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const date = value => safe(String(value || '').slice(0, 10));
const vendorMoney = value => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 2,
}).format(Number(value) || 0);
const metricValue = (value, type) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return safe(value);
  if (type === 'Percent') return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 }).format(number * 100)}%`;
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(number);
};
const metricChange = (current, previous, type) => {
  const difference = Number(current) - Number(previous);
  if (!Number.isFinite(difference)) return 'Unavailable';
  const amount = type === 'Percent' ? difference * 100 : difference;
  const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(Math.abs(amount));
  return `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${formatted}${type === 'Percent' ? ' pp' : ''}`;
};
const metricPercentChange = (current, previous) => {
  const currentValue = Number(current);
  const previousValue = Number(previous);
  if (!Number.isFinite(currentValue) || !Number.isFinite(previousValue) || previousValue === 0) return null;
  const change = 100 * (currentValue - previousValue) / Math.abs(previousValue);
  const formatted = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
    .format(Number(Math.abs(change).toPrecision(12)));
  return `${change > 0 ? '+' : change < 0 ? '−' : ''}${formatted}%`;
};
const infoTip = (label, content) => `<details class="info-tip" data-info-key="${safe(label)}"><summary aria-label="About ${safe(label)}">i</summary><div>${safe(content)}</div></details>`;
const priorLine = (item, fiscalYear) => item.previous === null ? 'Prior year unavailable' :
  `FY${safe(Number(fiscalYear) - 1)} ${money(item.previous)} · ${item.change >= 0 ? '+' : ''}${money(item.change)} change`;

function branchColumn(data, previousData, group, fundCode, path, depth, animate = false) {
  const prefix = path.slice(0, depth);
  const branch = compareSpending(data, previousData, group, fundCode, prefix);
  const level = spendingLevels[depth];
  const selectedCode = path[depth];
  const ancestor = depth < path.length;
  const entries = branch.entries;
  const maxAmount = Math.max(1, ...entries.map(item => Math.abs(item.amount)));
  const rows = entries.map(item => {
    const current = item.code === selectedCode;
    const className = ancestor ? `branch-item ${current ? 'is-selected' : 'is-muted'}` : 'branch-item is-next';
    const action = ancestor
      ? `data-branch-depth="${depth}" data-branch-code="${safe(item.code)}" data-focus-key="${depth}:${safe(item.code)}"${current ? ' aria-current="step"' : ''}`
      : `data-next-code="${safe(item.code)}"`;
    const scale = depth === 0 ? Math.max(1, Math.abs(branch.total)) : maxAmount;
    return `<li><button type="button" class="${className}" ${action}><span class="branch-bar" style="--flow-width:${Math.max(2, 100 * Math.abs(item.amount) / scale)}%"></span><span class="branch-row"><span class="branch-name">${safe(item.label)}${depth === 0 ? '' : `<small title="${safe(item.code)}">${safe(item.code)}</small>`}</span><strong>${money(item.amount)}<small>${share(item.amount, branch.total)}</small></strong><span class="branch-arrow" aria-hidden="true">${current ? '' : '→'}</span></span><span class="branch-compare">${priorLine(item, data.fiscalYear)}</span></button></li>`;
  }).join('');
  const key = safe(JSON.stringify([group, fundCode, depth, prefix]));
  return `<section class="branch-column ${ancestor ? 'is-ancestor' : `is-entering${animate ? ' is-animated' : ''}`}" data-branch-level="${depth}" data-branch-key="${key}" aria-label="${safe(level.name)}"><header class="branch-column-head"><span><strong>${safe(level.name)}</strong><small>${depth === 0 && !path.length ? `FY${safe(data.fiscalYear)} amount / share` : `Level ${depth + 1} of ${spendingLevels.length}`}</small></span><p>${depth === 0 && !path.length ? 'Bars show each area’s share of recorded spending.' : safe(level.description)}</p></header><ul>${rows}</ul></section>`;
}

function vendorSection(state) {
  const status = state.vendorStatus || 'idle';
  let content = '<p>Choose a sub-object to inspect public vendor payments.</p>';
  if (status === 'loading') content = '<p role="status">Loading vendor payments…</p>';
  if (status === 'error') content = '<p role="alert">Vendor payments are unavailable right now. The accounting total above is still available.</p><button type="button" data-retry-vendors>Retry</button>';
  if (status === 'ready') content = state.vendors?.length
    ? `<ol class="vendor-list">${state.vendors.map(row => `<li><button type="button" data-vendor="${safe(row.vendor)}" aria-pressed="${state.selectedVendor === row.vendor}"><span>${safe(row.vendor || 'Unnamed payee')}${row.as_of ? `<small>Source date ${date(row.as_of)}</small>` : ''}</span><strong>${vendorMoney(row.paid)}</strong></button></li>`).join('')}</ol>
      ${state.vendorHasMore ? '<button type="button" class="load-more" data-more-vendors>Show more payees</button>' : ''}`
    : '<p>No public paid vendor vouchers match this exact path.</p>';
  let selected = '';
  if (state.selectedVendor) {
    let vouchers = '<p>Select a payee to load its public voucher records.</p>';
    if (state.voucherStatus === 'loading') vouchers = '<p role="status">Loading voucher records…</p>';
    if (state.voucherStatus === 'error') vouchers = '<p role="alert">Voucher records are unavailable right now.</p><button type="button" data-retry-vouchers>Retry</button>';
    if (state.voucherStatus === 'ready') vouchers = state.vouchers?.length
      ? `<ol class="voucher-list">${state.vouchers.map(row => `<li><div><strong>${safe(row.voucher || 'Voucher number unavailable')}</strong>${row.contract_title ? `<span>${safe(row.contract_title)}</span>` : ''}${row.contract_number ? `<small>Contract ${safe(row.contract_number)}</small>` : ''}${row.purchase_order ? `<small>Purchase order ${safe(row.purchase_order)}</small>` : ''}${row.data_as_of ? `<small>Source date ${date(row.data_as_of)}</small>` : ''}</div><strong>${vendorMoney(row.vouchers_paid)}</strong></li>`).join('')}</ol>${state.voucherHasMore ? '<button type="button" class="load-more" data-more-vouchers>Show more vouchers</button>' : ''}`
      : '<p>No individual voucher records were returned for this payee.</p>';
    let comparison = '<p>Prior-year paid vouchers unavailable.</p>';
    if (state.priorVendorStatus === 'loading') comparison = '<p role="status">Loading FY2024 paid vouchers…</p>';
    if (state.priorVendorStatus === 'ready') {
      const change = Number(state.selectedVendorPaid) - Number(state.previousVendorPaid);
      comparison = `<div class="vendor-comparison"><span>FY2025 paid vouchers <strong>${vendorMoney(state.selectedVendorPaid)}</strong></span><span>FY2024 paid vouchers <strong>${vendorMoney(state.previousVendorPaid)}</strong></span><span>Change <strong>${change > 0 ? '+' : ''}${vendorMoney(change)}</strong></span></div>`;
    }
    selected = `<div class="vendor-detail"><h4>${safe(state.selectedVendor)}</h4><p>Individual public payment records for this payee and spending path.</p>${comparison}${vouchers}</div>`;
  }
  return `<section class="related-card vendor-section" aria-labelledby="vendor-heading"><div class="related-heading"><h3 id="vendor-heading">Paid vendor vouchers</h3>${infoTip('paid vendor vouchers', 'Named payees are a subset of spending. These payments have their own accounting basis and may not equal the recorded spending above.')}</div>
    ${content}${selected}<a href="https://data.sf.gov/d/n9pm-xkyq" target="_blank" rel="noopener noreferrer">Vendor payment source ↗</a></section>`;
}

function outcomeSection(state, fiscalYear, departmentCode) {
  const url = outcomeUrl(fiscalYear, departmentCode);
  let content = '<p>Choose a department to see its published measures.</p>';
  if (departmentCode && !url) content = '<p>No explicit city scorecard match is available for this department.</p>';
  if (url && state.outcomeStatus === 'loading') content = '<p role="status">Loading department measures…</p>';
  if (url && state.outcomeStatus === 'error') content = '<p role="alert">Department measures are unavailable right now.</p><button type="button" data-retry-outcomes>Retry</button>';
  if (url && state.outcomeStatus === 'ready') content = state.outcomes?.length
    ? `<ul class="outcome-list">${state.outcomes.map(row => {
      const percentChange = row.previous ? metricPercentChange(row.actual, row.previous.actual) : null;
      return `<li><span class="outcome-title">${safe(row.measure_title)}</span>
        <div class="outcome-values"><strong>${metricValue(row.actual, row.measure_data_type)}</strong><span class="metric-change">${row.previous ? `Change ${metricChange(row.actual, row.previous.actual, row.measure_data_type)}` : 'Change unavailable'}</span><span class="metric-percent">${percentChange ? `${percentChange} vs FY${safe(Number(fiscalYear) - 1)}` : 'Percent change unavailable'}</span></div>
        <div class="outcome-context"><small>FY${safe(fiscalYear)} · observed ${date(row.calendar_month)}</small><small>FY${safe(Number(fiscalYear) - 1)} · ${row.previous ? `${metricValue(row.previous.actual, row.measure_data_type)} · observed ${date(row.previous.calendar_month)}` : 'No prior observation'}</small></div>
        ${row.measure_description || row.measure_methodology ? `<details class="measure-method"><summary>Definition and method</summary>${row.measure_description ? `<p>${safe(row.measure_description)}</p>` : ''}${row.measure_methodology ? `<p>${safe(row.measure_methodology)}</p>` : ''}</details>` : ''}
      </li>`;
    }).join('')}</ul>`
    : `<p>No measures with an observation date in FY${safe(fiscalYear)} are published for this department.</p>`;
  return `<section class="related-card" aria-labelledby="outcome-heading"><div class="related-heading"><h3 id="outcome-heading">Related department outcomes</h3>${infoTip('related department outcomes', "These measures describe the department, not the effect of this particular program, sub-object, or vendor payment. Reporting periods vary; check each measure's definition. Percentage change is relative to the prior value; percent measures show absolute change in percentage points. A zero or missing prior value has no percentage change.")}</div>
    ${content}<a href="https://data.sf.gov/d/kc49-udxn" target="_blank" rel="noopener noreferrer">Scorecard source ↗</a></section>`;
}

export function renderDrilldown(data, group, fundCode, state = {}, previousData = null) {
  const path = state.path || [];
  const selected = compareSpending(data, previousData, group, fundCode, path);
  const crumb = `<nav class="drill-breadcrumb" aria-label="Spending path"><button type="button" data-depth="-1">All spending</button>${selected.breadcrumbs.map((part, index) => `<span aria-hidden="true">›</span><button type="button" data-depth="${index}">${safe(part.label)}</button>`).join('')}</nav>`;
  const firstVisibleDepth = Math.max(0, path.length - 2);
  const options = `<div class="branch-flow${path.length ? '' : ' is-root'}" aria-label="Spending classification path">${Array.from({ length: path.length - firstVisibleDepth }, (_, offset) => branchColumn(data, previousData, group, fundCode, path, firstVisibleDepth + offset)).join('')}${selected.level
    ? branchColumn(data, previousData, group, fundCode, path, path.length, state.animate)
    : `<section class="branch-column is-entering${state.animate ? ' is-animated' : ''} branch-payees" data-branch-level="${spendingLevels.length}" aria-label="Payees"><header class="branch-column-head"><span>Payees</span><p>Entities named on public paid vouchers.</p></header><p>See paid vendors below the flow.</p></section>`}</div>`;
  const level = selected.level ? safe(selected.level.name) : 'Payees and vouchers';
  const related = path.length >= 2
    ? `<div class="related-grid">${outcomeSection(state, data.fiscalYear, selected.departmentCode)}</div>`
    : '';
  const prior = selected.previous === null ? 'Prior-year spending unavailable' :
    `FY${safe(Number(data.fiscalYear) - 1)} ${money(selected.previous)} · change ${selected.change >= 0 ? '+' : ''}${money(selected.change)}`;
  return `<section class="zoom-chart drilldown${path.length ? '' : ' is-root'}" id="spending-drilldown" aria-labelledby="drill-heading"><div class="drill-head"><div><p class="step">${path.length ? `Spending path · level ${path.length} of ${spendingLevels.length}` : `${selected.entries.length} spending areas · FY${safe(data.fiscalYear)}`}</p><h2 id="drill-heading" tabindex="-1">${safe(selected.breadcrumbs.at(-1)?.label || 'Spending areas')}</h2></div><span>${path.length ? `Next: ${level}` : 'Select an area to see its departments'}</span></div>
    ${crumb}<div class="drill-total"><span>${path.length ? 'Recorded spending in this path' : 'Recorded spending'}</span><strong>${money(selected.total)}</strong><small>${prior}</small></div>
    <div class="zoom-workspace">${selected.level ? '' : vendorSection(state)}${related}
      <details class="classification-list" data-info-key="classification-list"><summary>Browse categories as a list</summary>${options}</details>
    </div></section>`;
}
