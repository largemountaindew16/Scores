// Production build: bundles the React client (esbuild), compiles Tailwind CSS,
// writes a hashed index.html + service worker, and bundles the Node server.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { compile } from 'tailwindcss';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'dist');
const pub = path.join(out, 'public');
const require = createRequire(import.meta.url);
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 10);

async function walk(dir) {
  const files = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...(await walk(p)));
    else files.push(p);
  }
  return files;
}

async function buildCss() {
  const entry = path.join(root, 'src/styles.css');
  const compiler = await compile(await readFile(entry, 'utf8'), {
    base: path.dirname(entry),
    loadStylesheet: async (id, base) => {
      const file = id === 'tailwindcss' ? require.resolve('tailwindcss/index.css') : path.resolve(base, id);
      return { path: file, base: path.dirname(file), content: await readFile(file, 'utf8') };
    },
  });
  // Candidate scan: every token in the source; Tailwind ignores anything that isn't a utility.
  const sources = (await walk(path.join(root, 'src'))).filter((f) => /\.(tsx?|html)$/.test(f));
  const tokens = new Set();
  for (const f of sources) for (const t of (await readFile(f, 'utf8')).split(/[\s"'`{}<>]+/)) if (t) tokens.add(t);
  const css = compiler.build([...tokens]);
  const { code } = await esbuild.transform(css, { loader: 'css', minify: true, target: ['chrome100', 'safari15'] });
  return code;
}

await rm(out, { recursive: true, force: true });
await mkdir(path.join(pub, 'assets'), { recursive: true });

const client = await esbuild.build({
  entryPoints: [path.join(root, 'src/main.tsx')],
  bundle: true,
  minify: true,
  format: 'esm',
  target: ['chrome100', 'safari15', 'firefox110'],
  outdir: path.join(pub, 'assets'),
  entryNames: 'app-[hash]',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  metafile: true,
  legalComments: 'none',
  logLevel: 'warning',
});
const jsFile = Object.keys(client.metafile.outputs).find((f) => f.endsWith('.js'));
const jsUrl = '/assets/' + path.basename(jsFile);

const css = await buildCss();
const cssUrl = `/assets/app-${hash(css)}.css`;
await writeFile(path.join(pub, cssUrl), css);

for (const f of ['manifest.webmanifest', 'theme-init.js', 'icons']) await cp(path.join(root, 'public', f), path.join(pub, f), { recursive: true });

const html = (await readFile(path.join(root, 'public/index.html'), 'utf8')).replace('%CSS%', cssUrl).replace('%JS%', jsUrl);
await writeFile(path.join(pub, 'index.html'), html);

const shell = ['/', '/index.html', jsUrl, cssUrl, '/manifest.webmanifest', '/theme-init.js', '/icons/icon-192.png', '/icons/icon.svg'];
const version = hash(html + css + jsUrl);
const sw = (await readFile(path.join(root, 'public/sw.js'), 'utf8')).replace('__VERSION__', version).replace('__SHELL__', JSON.stringify(shell));
await writeFile(path.join(pub, 'sw.js'), sw);

await esbuild.build({
  entryPoints: [path.join(root, 'server/index.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node18',
  outfile: path.join(out, 'server.js'),
  logLevel: 'warning',
});

const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
const jsSize = (await readFile(path.join(pub, jsUrl))).length;
console.log(`Built ${jsUrl} (${kb(jsSize)}), ${cssUrl} (${kb(css.length)}), dist/server.js`);
