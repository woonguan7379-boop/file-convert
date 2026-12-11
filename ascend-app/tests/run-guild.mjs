// Copies sources into tests/build as .mjs (fixing extensionless imports), then runs test-guild.mjs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), out = new URL('./build/', import.meta.url);
mkdirSync(out, { recursive: true });
for (const f of ['logic', 'guild', 'story', 'firebaseConfig']) {
  const src = readFileSync(new URL(f + '.js', root), 'utf8').replace(/from '\.\/(\w+)'/g, "from './$1.mjs'");
  writeFileSync(new URL(f + '.mjs', out), src);
}
await import('./test-guild.mjs');
