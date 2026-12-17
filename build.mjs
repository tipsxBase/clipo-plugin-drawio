import { writeEditorPair } from 'clipo-plugin-sdk/release';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./', import.meta.url));
const output = join(root, 'dist');
mkdirSync(output, { recursive: true });
const version = '32.8.8';
const digest = 'cc6328e611ed6c5ccb9d8573ddbe07c5c3f0b4f6a37dde02eb01ff81e121ef98';
const cache = join(root, 'target', 'drawio');
const file = join(cache, version + '.war');
const hash = (input, format = 'hex') => createHash('sha256').update(input).digest(format);
mkdirSync(cache, { recursive: true });
if (!existsSync(file)) {
  const res = await fetch(
    'https://github.com/jgraph/drawio/releases/download/v' + version + '/draw.war'
  );
  if (!res.ok) throw Error('Draw.io download failed: ' + res.status);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (hash(bytes) !== digest) throw Error('Unexpected draw.war digest');
  writeFileSync(file, bytes);
}
if (hash(readFileSync(file)) !== digest) throw Error('Invalid Draw.io cache: ' + file);
execFileSync('cargo', ['run', '--locked'], { cwd: root, stdio: 'inherit' });
const adapter = readFileSync(join(root, 'src/editor.js'), 'utf8');
const manifest = {
  id: 'clipo.drawio',
  name: 'Draw.io',
  version: '1.1.1',
  apiVersion: 1,
  permissions: ['workspace.view', 'storage.private', 'editor.drawing'],
  contributes: { activity: { title: 'Draw.io', icon: 'network' }, view: { type: 'collection' } },
};
writeEditorPair(
  output,
  manifest,
  '1.1.0',
  { script: '\n' + adapter },
  {
    digest,
    bytes: readFileSync(join(output, 'drawio.bin')),
    index: readFileSync(join(output, 'drawio_index.rs'), 'utf8'),
  }
);
