import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderSankey } from '../public/sankey.mjs';
import { renderFocusedSankey } from '../public/focused-sankey.mjs';
import { compareSpending } from '../public/drilldown.mjs';

const data = JSON.parse(readFileSync(new URL('../public/data/fy2025.json', import.meta.url)));
const previous = JSON.parse(readFileSync(new URL('../public/data/fy2024.json', import.meta.url)));

test('opening mobile flow exposes all three chart stages as controls', () => {
  const html = renderSankey(data, 'All city funds', '', previous);
  for (const stage of ['revenue', 'funds', 'spending']) {
    assert.match(html, new RegExp(`data-chart-stage="${stage}"`));
  }
  assert.match(html, /aria-label="Chart stages"/);
});

test('focused Sankey includes a phone-width view with every next category', () => {
  const html = renderFocusedSankey(data, 'All city funds', '', ['02'], previous);
  const mobile = html.slice(html.indexOf('class="focus-mobile-svg"'));
  const children = compareSpending(data, previous, 'All city funds', '', ['02']).entries;
  assert.match(mobile, /viewBox="0 0 280 /);
  for (const child of children) assert.match(mobile, new RegExp(`data-next-code="${child.code}"`));
  assert.match(mobile, /FY2024/);
});
