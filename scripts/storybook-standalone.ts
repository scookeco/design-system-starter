/**
 * The gallery as two HTML files that open straight from disk, with no server:
 *
 *   storybook-standalone/index.html    the manager (sidebar, toolbar, docs chrome)
 *   storybook-standalone/iframe.html   the preview the manager shows each story in
 *
 * Browsers refuse module scripts, linked stylesheets and fetch() from file://. The Storybook build
 * (STORYBOOK_STANDALONE=1) therefore emits one self-contained page per entry: vite-plugin-singlefile
 * (.storybook/main.ts) puts every script and stylesheet of the preview in iframe.html. What is left
 * here is what the plugin does not reach: the manager page, built by Storybook's own builder, has its
 * module imports bundled with esbuild; Storybook's fonts (url() references) become data URIs; and the
 * story list and project settings, which both pages read through fetch(), are inlined. The mock API runs in the
 * page (.storybook/standalone.ts).
 *
 * Usage: npm run storybook:standalone
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, copyFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'storybook-standalone');
const staging = mkdtempSync(join(tmpdir(), 'storybook-standalone-'));

const MIME: Record<string, string> = {
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

/** Escapes text for a JS string literal inside a <script>. */
const jsSafe = (text: string) => text.replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

/** Replaces relative url(...) of local fonts and images with data URIs (a file:// page can't load them). */
function inlineUrls(html: string): string {
  return html.replace(/url\((['"]?)(\.?\/?[^'")\s]+)\1\)/g, (whole, _quote: string, target: string) => {
    if (/^(data:|https?:|#)/.test(target)) return whole;
    const file = join(staging, target.replace(/^\.\//, ''));
    const type = MIME[extname(target).toLowerCase()];
    if (!type || !existsSync(file)) return whole;
    return `url(data:${type};base64,${readFileSync(file).toString('base64')})`;
  });
}

/**
 * Bundles the manager page's module imports into one inline script. The manager is built by Storybook's
 * own builder, which viteFinal (.storybook/main.ts) does not reach, so its page still imports
 * ./sb-manager/... and ./sb-addons/... files that file:// refuses.
 */
async function inlineManager(html: string): Promise<string> {
  const match = /<script type="module">([\s\S]*?)<\/script>/.exec(html);
  if (!match) return html;
  const result = await build({
    stdin: { contents: match[1] ?? '', resolveDir: staging, sourcefile: 'manager.js', loader: 'js' },
    bundle: true,
    format: 'esm',
    splitting: false,
    minify: true,
    platform: 'browser',
    target: 'es2022',
    write: false,
    logLevel: 'warning',
  });
  const [output] = result.outputFiles ?? [];
  if (!output) throw new Error('esbuild produced no output');
  // Drop the module preload hints: they point at the same files that file:// refuses.
  const stripped = html.replace(/<link[^>]*rel="modulepreload"[^>]*>/g, '');
  return stripped.replace(match[0], () => `<script type="module">${output.text.replace(/<\/(script)/gi, '<\\/$1')}</script>`);
}

try {
  execFileSync(join(root, 'node_modules', '.bin', 'storybook'), ['build', '--quiet', '--output-dir', staging], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, STORYBOOK_STANDALONE: '1' },
  });

  // The story list and project settings, read through fetch() by both pages: inlined so no request leaves the page.
  const assets = Object.fromEntries(
    ['index.json', 'project.json'].filter((name) => existsSync(join(staging, name))).map((name) => [name, readFileSync(join(staging, name), 'utf8')]),
  );
  const prelude = `<script>window.__STANDALONE_ASSETS__=${jsSafe(JSON.stringify(assets))};(function(){var assets=window.__STANDALONE_ASSETS__,network=window.fetch;window.fetch=function(input,init){var url=typeof input==='string'?input:(input&&input.url)||String(input);var name=url.split(/[?#]/)[0].split('/').pop();if(location.protocol==='file:'&&Object.prototype.hasOwnProperty.call(assets,name)){return Promise.resolve(new Response(assets[name],{headers:{'content-type':'application/json'}}));}return network.apply(this,arguments);};})();</script>`;

  mkdirSync(out, { recursive: true });
  for (const name of ['index.html', 'iframe.html']) {
    const source = readFileSync(join(staging, name), 'utf8');
    const html = name === 'index.html' ? await inlineManager(source) : source;
    writeFileSync(join(out, name), inlineUrls(html).replace('<head>', `<head>${prelude}`));
  }
  copyFileSync(join(staging, 'favicon.svg'), join(out, 'favicon.svg'));

  console.log(`\nStandalone gallery: ${join(out, 'index.html')}`);
  console.log('Open index.html in a browser (iframe.html must sit beside it).');
} finally {
  rmSync(staging, { recursive: true, force: true });
}
