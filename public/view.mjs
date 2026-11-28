import { fundOrder } from './model.mjs';
import { renderSankey } from './sankey.mjs';
import { renderFocusedSankey } from './focused-sankey.mjs';
import { renderDrilldown } from './drilldown-view.mjs';

const safe = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export function render(data, group = 'All city funds', fundCode = '', _detailsOpen = false, explorer = {}, previousData = null) {
  const path = explorer.path || [];
  const groupFunds = data.funds.filter(fund => fund.fundGroup === group);
  const picker = group === 'All city funds' ? '' : `<label class="scope-control">Individual fund
    <select id="fund-select"><option value="">All funds in ${safe(group)}</option>${groupFunds
      .sort((a, b) => a.fund.localeCompare(b.fund))
      .map(fund => `<option value="${safe(fund.fundCode)}" ${fundCode === fund.fundCode ? 'selected' : ''}>${safe(fund.fund)} (${safe(fund.fundCode)})</option>`).join('')}
    </select></label>`;
  return `<div class="masthead"><span>The City Ledger</span><span class="masthead-right">San Francisco</span></div>
    <section class="chart-shell" aria-label="Explore San Francisco spending"><header class="chart-intro"><div class="hero-heading"><h1>San Francisco spending, FY${safe(data.fiscalYear)}</h1></div><div class="hero-aside"><p>Explore revenue and city funds, then select a spending area to see the departments and costs behind it.</p><div class="source-meta"><span>Data as of <time datetime="${safe(data.dataAsOf.slice(0, 10))}">${safe(data.dataAsOf.slice(0, 10))}</time></span><a href="${safe(data.sourceUrl)}" target="_blank" rel="noopener noreferrer">Controller's source data ↗</a></div></div></header>
    <div class="chart-toolbar"><div class="scope-controls"><label class="scope-control">Fund view<select id="group-select"><option value="All city funds" ${group === 'All city funds' ? 'selected' : ''}>All city funds</option>${fundOrder.map(name => `<option value="${safe(name)}" ${group === name ? 'selected' : ''}>${safe(name)}</option>`).join('')}</select></label>${picker}</div><details class="chart-help" data-info-key="chart"><summary>About the figures</summary><div>Revenue and spending are separate accounting views; the ribbons do not trace a specific dollar to a payment. FY${safe(Number(data.fiscalYear) - 1)} comparisons use the same classification and selected fund scope. Paid vouchers and department measures use separate sources.</div></details></div>
    <div class="chart-stage" aria-live="polite">${path.length
      ? renderFocusedSankey(data, group, fundCode, path, previousData) + renderDrilldown(data, group, fundCode, explorer, previousData)
      : renderSankey(data, group, fundCode, previousData)}</div>
    </section>
    <footer><span>THE CITY LEDGER <span aria-hidden="true">/</span> SAN FRANCISCO</span><a href="${safe(data.sourceUrl)}" target="_blank" rel="noopener noreferrer">View the underlying dataset ↗</a></footer>`;
}
