import assert from 'node:assert/strict';
import test from 'node:test';
import { svgoOptimizer } from 'astro/config';

// Exercise the selector engine even when the site only references static SVG files.
test('SVG optimization inlines a rule only on the path matched by its selector', async () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
    <style>.mark > path[fill="blue"] { stroke: #123456 }</style>
    <g class="mark">
      <path d="M1 1H19V19H1z" fill="blue"/>
      <path d="M2 2h6v6h-6z" fill="red"/>
    </g>
  </svg>`;
  const optimizer = svgoOptimizer({ plugins: ['inlineStyles'] });
  const result = await optimizer.optimize(svg, 'sample.svg');
  const paths = result.match(/<path\b[^>]*>/g) ?? [];

  assert.equal(paths.length, 2);
  assert.match(paths[0], /style="stroke:\s*#123456/);
  assert.doesNotMatch(paths[1], /stroke/);
});
