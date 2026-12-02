import { mkdir, copyFile, rm, lstat } from 'node:fs/promises';
import { resolve, relative } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const output = resolve(root, 'dist');
if (relative(root, output) !== 'dist') throw new Error('Build output must be the project dist directory.');
const existing = await lstat(output).catch(error => { if (error.code !== 'ENOENT') throw error; });
if (existing?.isSymbolicLink()) throw new Error('Build output must not be a symbolic link.');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
// Only public assets are deployable. Original ASP.NET code, DLLs, cached
// charts, Git metadata, and local configuration are excluded by construction.
for (const file of ['index.html', 'styles.css', 'app.js', 'models.js', 'favicon.svg', '_headers']) {
  await copyFile(resolve(root, 'public', file), resolve(output, file));
}
console.log(`Built static Chaos Lab in ${output}.`);
