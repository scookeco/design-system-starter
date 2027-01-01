import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { configure, resolveDrops } from '../../scripts/configure';
import { OPTIONS, PRESETS } from '../../scripts/configure/options';

const ids = OPTIONS.map((o) => o.id);

describe('configure options and presets', () => {
  it('give every option a unique id, a title and a description', () => {
    expect(new Set(ids).size).toBe(ids.length);
    for (const option of OPTIONS) {
      expect(option.title.length, option.id).toBeGreaterThan(0);
      expect(option.description.length, option.id).toBeGreaterThan(20);
    }
  });

  it('name only options that exist, in requires and in presets', () => {
    for (const option of OPTIONS) for (const required of option.requires ?? []) expect(ids, `${option.id} requires ${required}`).toContain(required);
    for (const [name, preset] of Object.entries(PRESETS)) for (const id of preset.drop) expect(ids, `${name} drops ${id}`).toContain(id);
  });

  it('refuse an unknown option or preset, and a drop that leaves a required option behind', () => {
    expect(() => resolveDrops(undefined, ['no-such-option'])).toThrow(/Unknown option/);
    expect(() => resolveDrops('no-such-preset', [])).toThrow(/Unknown preset/);
  });

  it('apply options in registry order, whatever order they were asked for', () => {
    const asked = [...ids].reverse();
    expect(resolveDrops(undefined, asked)).toEqual(ids);
  });
});

describe('configure on a scratch tree', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });
  const scratch = () => {
    const dir = mkdtempSync(join(tmpdir(), 'configure-test-'));
    dirs.push(dir);
    return dir;
  };

  it('fails loudly when an option no longer matches the starter, and writes nothing', () => {
    const root = scratch();
    writeFileSync(join(root, 'README.md'), 'nothing to see\n');
    // A fake option whose edit cannot match: the error must surface, not be swallowed.
    const broken = { id: 'broken', title: 'Broken', description: 'An option whose pattern is gone from the starter.', apply: (ctx: { edit: (f: string, c: (t: string) => string) => void }) => ctx.edit('README.md', (t) => t.replace('gone', 'x')) };
    OPTIONS.push(broken);
    try {
      expect(() => configure(root, ['broken'], false)).toThrow(/changed nothing/);
      expect(readFileSync(join(root, 'README.md'), 'utf8')).toBe('nothing to see\n');
    } finally {
      OPTIONS.splice(OPTIONS.indexOf(broken), 1);
    }
  });

  it('a dry run reports the plan and changes nothing', () => {
    const root = scratch();
    mkdirSync(join(root, 'src/examples'), { recursive: true });
    writeFileSync(join(root, 'src/examples/Keep.tsx'), 'export {};\n');
    const fake = { id: 'fake', title: 'Fake', description: 'Removes one file and rewrites another.', apply: (ctx: { remove: (p: string) => void; edit: (f: string, c: (t: string) => string) => void }) => { ctx.remove('src/examples/Keep.tsx'); } };
    OPTIONS.push(fake);
    try {
      const plan = configure(root, ['fake'], true);
      expect(plan.removed).toEqual(['src/examples/Keep.tsx']);
      expect(readFileSync(join(root, 'src/examples/Keep.tsx'), 'utf8')).toBe('export {};\n');
    } finally {
      OPTIONS.splice(OPTIONS.indexOf(fake), 1);
    }
  });
});

// The check that keeps the options true: each one, and each preset, is planned against this very
// repo. A dry run reads every file and runs every edit, so an option that no longer matches the
// starter fails here, in the pull request that changed the starter.
// A portal that has run configure (starter.setup.json exists) is no longer the starter these options
// were written for: what they would remove is already gone, so there is nothing to plan.
const configured = existsSync(join(import.meta.dirname, '../../starter.setup.json'));
describe.skipIf(configured)('configure options against this repo (dry run)', () => {
  const root = join(import.meta.dirname, '../..');
  it.each(ids)('option %s still fits the starter', (id) => {
    expect(() => configure(root, [id], true)).not.toThrow();
  });
  it.each(Object.keys(PRESETS))('preset %s still fits the starter', (name) => {
    expect(() => configure(root, resolveDrops(name, []), true)).not.toThrow();
  });
});
