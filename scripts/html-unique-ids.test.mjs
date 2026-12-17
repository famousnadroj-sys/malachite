import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('static HTML documents have unique element IDs', () => {
  for (const file of ['index.html', 'decouvrir.html', 'upload-campaign-videos.html', 'avatar-builder.html', '404.html']) {
    const html = readFileSync(file, 'utf8');
    const ids = [...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map(match => match[1]);
    const seen = new Set();
    const duplicates = [];
    for (const id of ids) {
      if (seen.has(id)) duplicates.push(id);
      seen.add(id);
    }
    assert.deepEqual(duplicates, [], file + ' contains duplicate IDs');
  }
});
