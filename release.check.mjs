import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verifyRelease } from 'clipo-plugin-sdk/compare';

test('Draw.io embeds the offline adapter, asset index and license', () => {
  const release = verifyRelease('dist', 'clipo.drawio');
  assert.ok(release.assets > 0);
  const page = readFileSync('dist/drawio.package', 'utf8');
  assert.equal(JSON.parse(page.slice(5, page.indexOf('\n') - 4)).version, '1.1.1');
  assert.ok(page.includes(readFileSync('src/editor.js', 'utf8')));
  assert.ok(page.includes('embed=1&proto=json&offline=1&local=1'));
  const index = readFileSync('dist/drawio_index.rs', 'utf8');
  assert.ok(index.includes('("index.html","text/html; charset=utf-8"'));
  assert.ok(index.startsWith('&[("LICENSE","text/plain",0,'));
  assert.ok(!index.includes('("WEB-INF/'));
});

test('keeps the original fallback and exposes the updated editor landmark', () => {
  const id = 'clipo.drawio';
  const fallback = verifyRelease('dist/bundled', id);
  assert.notEqual(fallback.sha256, verifyRelease('dist', id).sha256);
  const page = readFileSync('dist/' + id + '.clipoview').subarray(0, 65536);
  assert.ok(page.includes("setAttribute('aria-label'"));
  const record = readFileSync('dist/bundled/drawio.package', 'utf8');
  assert.equal(JSON.parse(record.split('\n')[0].slice(5, -4)).version, '1.1.0');
});

test('both reviewed versions provide a compressed Clipo package', () => {
  for (const dir of ['dist', 'dist/bundled']) {
    const base = dir + '/clipo.drawio';
    const zip = readFileSync(base + '.clpx');
    assert.equal(zip.readUInt32LE(0), 0x04034b50);
    assert.equal(zip.readUInt32LE(zip.length - 22), 0x06054b50);
    assert.equal(zip.readUInt16LE(zip.length - 12), 2 + verifyRelease(dir, 'clipo.drawio').assets);
    assert.ok(zip.length < readFileSync(base + '.clipoview').length);
  }
});
