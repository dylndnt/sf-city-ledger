import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compareSpending } from '../public/drilldown.mjs';
import { renderFocusedSankey } from '../public/focused-sankey.mjs';

const data = JSON.parse(readFileSync(new URL('../public/data/fy2025.json', import.meta.url)));
const previous = JSON.parse(readFileSync(new URL('../public/data/fy2024.json', import.meta.url)));

test('opening a spending area fans out into every department in a Sankey', () => {
  const html = renderFocusedSankey(data, 'All city funds', '', ['02'], previous);
  const departments = compareSpending(data, previous, 'All city funds', '', ['02']).entries;
  assert.match(html, /class="focused-sankey"/);
  assert.match(html, /class="focus-ribbon"/);
  assert.match(html, /data-branch-code="02"[^>]*aria-current="step"/);
  assert.match(html, /FY2024/);
  for (const department of departments) {
    assert.match(html, new RegExp(`data-next-code="${department.code}"`));
  }
  assert.equal((html.match(/class="focus-child"/g) || []).length, departments.length);
  assert.equal((html.match(/class="focus-mobile-child"/g) || []).length, departments.length);
});

test('each deeper choice becomes the new Sankey source and retains sibling order', () => {
  const html = renderFocusedSankey(data, 'All city funds', '', ['02', 'DPW'], previous);
  const programs = compareSpending(data, previous, 'All city funds', '', ['02', 'DPW']).entries;
  assert.match(html, /DPW Public Works/);
  assert.match(html, /data-next-code="CAP"/);
  assert.match(html, /data-branch-depth="1" data-branch-code="DPW"/);
  assert.ok(html.indexOf('data-branch-code="PUC"') < html.indexOf('data-branch-code="DPW"'));
  assert.equal((html.match(/class="focus-child"/g) || []).length, programs.length);
  assert.equal((html.match(/class="focus-mobile-child"/g) || []).length, programs.length);
});

test('the final classification ends at payees without inventing another spending level', () => {
  const html = renderFocusedSankey(data, 'All city funds', '',
    ['02', 'DPW', 'CAP', 'NON_PERS_SVCS', 'PROF_SPEC_SVC', '527040'], previous);
  assert.match(html, /Construction Contracts/);
  assert.match(html, /Payees and vouchers/);
  assert.doesNotMatch(html, /data-next-code=/);
  assert.match(html, /data-depth="-1"/);
});

test('negative category entries stay visible without a misleading positive ribbon', () => {
  const sample = { fiscalYear: '2025', funds: [{ fundGroup: 'General Fund', fundCode: 'F1' }],
    spendingDetails: [
      { fundCode: 'F1', organizationGroupCode: '02', organizationGroup: 'Area',
        departmentCode: 'POS', department: 'Positive', amount: 10000 },
      { fundCode: 'F1', organizationGroupCode: '02', organizationGroup: 'Area',
        departmentCode: 'NEG', department: 'Negative', amount: -2500 },
    ] };
  const html = renderFocusedSankey(sample, 'All city funds', '', ['02']);
  assert.match(html, /data-next-code="POS"/);
  assert.match(html, /data-next-code="NEG"/);
  assert.equal((html.match(/class="focus-ribbon"/g) || []).length, 2);
  assert.doesNotMatch(html, /NaN|Infinity/);
});
