import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildTokenFiles } from '../../scripts/build-tokens';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A copy of tokens/, optionally with a brand overlay file. */
const tokensWith = (overlay?: unknown) => {
  const dir = mkdtempSync(join(tmpdir(), 'brand-overlay-'));
  dirs.push(dir);
  const tokens = join(dir, 'tokens');
  cpSync(join(import.meta.dirname, '../../tokens'), tokens, { recursive: true });
  if (overlay !== undefined) {
    mkdirSync(join(tokens, 'brand'), { recursive: true });
    writeFileSync(join(tokens, 'brand/color.json'), JSON.stringify(overlay));
  }
  return tokens;
};

const line = (css: string, name: string) => css.split('\n').find((l) => l.trim().startsWith(`${name}:`))?.trim();

describe('the brand overlay (tokens/brand/)', () => {
  it('the house brand is the brand ramp, and the brand-carrying colours read it', async () => {
    const { 'tokens.css': css = '' } = await buildTokenFiles(tokensWith());
    expect(line(css, '--color-brand-600')).toBe('--color-brand-600: #4f46e5;');
    expect(line(css, '--color-action-primary')).toContain('var(--color-brand-600)');
    expect(css).not.toMatch(/--color-(action-primary|fg-link|focus|bg-selected):[^;]*indigo/);
  });

  it('overrides the ramp it names, and nothing else, even though "brand" sorts before "primitive"', async () => {
    const base = (await buildTokenFiles(tokensWith()))['tokens.css'] ?? '';
    const overlay = { color: { $type: 'color', brand: { '600': { $value: '#0f766e' } } } };
    const changed = (await buildTokenFiles(tokensWith(overlay)))['tokens.css'] ?? '';
    expect(line(changed, '--color-brand-600')).toBe('--color-brand-600: #0f766e;');
    const differing = base.split('\n').filter((l, i) => l !== changed.split('\n')[i]);
    expect(differing.map((l) => l.trim())).toEqual(['--color-brand-600: #4f46e5;']);
  });

  it('keeps every semantic token pointing at the brand ramp, so a rebrand is one file', async () => {
    const overlay = { color: { $type: 'color', brand: { '600': { $value: '#0f766e' }, '700': { $value: '#115e59' } } } };
    const css = (await buildTokenFiles(tokensWith(overlay)))['tokens.css'] ?? '';
    expect(line(css, '--color-action-primary')).toContain('var(--color-brand-600)');
    expect(line(css, '--color-fg-link')).toContain('var(--color-brand-700)');
  });
});
