/**
 * npm run configure: trim the starter to what a portal needs, once, right after "Use this template".
 *
 *   npm run configure                           ask (a preset, then the options)
 *   npm run configure -- --preset app           light only, desktop only, no AI examples
 *   npm run configure -- --preset app --drop visual-regression
 *   npm run configure -- --drop dark-mode,mobile
 *   npm run configure -- --list                 the options and presets
 *   npm run configure -- --dry-run              print the plan, change nothing
 *
 * Each option is a function in scripts/configure/options.ts that removes and edits files; the
 * toolkit in scripts/configure/framework.ts fails an edit that matches nothing, so an option that no
 * longer fits the starter says so instead of doing less. CI runs every preset and then the full
 * check (tests/unit/configure.test.ts, the "Presets" job), which is what keeps the options true.
 *
 * What was chosen is written to starter.setup.json, so the next person knows what was cut.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { createContext, flush, type Plan } from './configure/framework.ts';
import { OPTIONS, PRESETS } from './configure/options.ts';

const SETUP_FILE = 'starter.setup.json';

interface Setup {
  preset: string;
  dropped: string[];
}

export const resolveDrops = (preset: string | undefined, drop: string[], already: string[] = []): string[] => {
  const base = preset === undefined ? [] : (PRESETS[preset]?.drop ?? fail(`Unknown preset "${preset}". Presets: ${Object.keys(PRESETS).join(', ')}`));
  const ids = [...new Set([...already, ...base, ...drop])];
  for (const id of ids) {
    const option = OPTIONS.find((o) => o.id === id) ?? fail(`Unknown option "${id}". Options: ${OPTIONS.map((o) => o.id).join(', ')}`);
    const missing = (option.requires ?? []).filter((r) => !ids.includes(r));
    if (missing.length > 0) fail(`"${id}" cannot be dropped without also dropping: ${missing.join(', ')}`);
  }
  // Options apply in registry order, whatever order they were given in.
  return OPTIONS.map((o) => o.id).filter((id) => ids.includes(id));
};

function fail(message: string): never {
  throw new Error(message);
}

/** Applies the options to `root`. Returns the plan; writes nothing when `dryRun`. */
export const configure = (root: string, ids: string[], dryRun: boolean): Plan => {
  const plan: Plan = { removed: [], edited: [], notes: [] };
  const ctx = createContext(root, dryRun, plan);
  for (const id of ids) OPTIONS.find((o) => o.id === id)?.apply(ctx);
  flush(ctx);
  return plan;
};

const ask = async (): Promise<{ preset: string; drop: string[] }> => {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log('\nPresets:');
    for (const [name, preset] of Object.entries(PRESETS)) console.log(`  ${name.padEnd(8)} ${preset.description}`);
    const preset = (await rl.question('\nPreset [app]: ')).trim() || 'app';
    if (!PRESETS[preset]) fail(`Unknown preset "${preset}"`);
    const base = PRESETS[preset].drop;
    console.log('\nAdjust it? Each option below is kept unless dropped. Enter y to drop, n to keep, or return for the preset default.');
    const drop: string[] = [];
    for (const option of OPTIONS) {
      const preselected = base.includes(option.id);
      const answer = (await rl.question(`  Drop "${option.title}"? ${option.description} [${preselected ? 'Y/n' : 'y/N'}] `)).trim().toLowerCase();
      if (answer === 'y' || (answer === '' && preselected)) drop.push(option.id);
    }
    return { preset, drop };
  } finally {
    rl.close();
  }
};

const main = async () => {
  const { values } = parseArgs({
    options: {
      preset: { type: 'string' },
      drop: { type: 'string' },
      list: { type: 'boolean', default: false },
      'dry-run': { type: 'boolean', default: false },
      'no-regen': { type: 'boolean', default: false },
      yes: { type: 'boolean', default: false },
      root: { type: 'string' },
    },
  });
  const root = resolve(values.root ?? join(import.meta.dirname, '..'));

  if (values.list) {
    console.log('Options (drop with --drop <id>):');
    for (const o of OPTIONS) console.log(`  ${o.id.padEnd(18)} ${o.title}: ${o.description}`);
    console.log('\nPresets (--preset <name>):');
    for (const [name, p] of Object.entries(PRESETS)) console.log(`  ${name.padEnd(8)} ${p.description}${p.drop.length > 0 ? `\n${' '.repeat(11)}drops: ${p.drop.join(', ')}` : ''}`);
    return;
  }

  const setupPath = join(root, SETUP_FILE);
  const previous: Setup | undefined = existsSync(setupPath) ? (JSON.parse(readFileSync(setupPath, 'utf8')) as Setup) : undefined;

  let preset = values.preset;
  let extra = values.drop?.split(',').filter(Boolean) ?? [];
  if (preset === undefined && extra.length === 0) {
    if (!process.stdin.isTTY) fail('Nothing to do: pass --preset <name> and/or --drop <ids> (or run in a terminal to be asked). --list shows them.');
    ({ preset, drop: extra } = await ask());
  }

  const ids = resolveDrops(preset, extra, previous?.dropped);
  const fresh = ids.filter((id) => !previous?.dropped.includes(id));
  if (fresh.length === 0) {
    console.log('Nothing new to drop.');
    return;
  }
  const dryRun = values['dry-run'];
  console.log(`${dryRun ? 'Dry run: would drop' : 'Dropping'}: ${fresh.join(', ')}`);
  const plan = configure(root, fresh, dryRun);

  console.log(`\n${plan.removed.length} removed, ${plan.edited.length} edited.`);
  if (dryRun) {
    for (const path of plan.removed) console.log(`  remove ${path}`);
    for (const path of plan.edited) console.log(`  edit   ${path}`);
  } else {
    const setup: Setup = { preset: preset ?? previous?.preset ?? 'custom', dropped: ids };
    writeFileSync(setupPath, `${JSON.stringify(setup, null, 2)}\n`);
    if (!values['no-regen']) {
      console.log('\nRegenerating tokens, token usage and the manifest…');
      const result = spawnSync('npm', ['run', '--silent', 'regen'], { cwd: root, stdio: 'inherit' });
      if (result.status !== 0) console.log('regen failed: run "npm run regen" and read its error.');
    }
  }
  if (plan.notes.length > 0) {
    console.log('\nBy hand:');
    for (const note of plan.notes) console.log(`  - ${note}`);
  }
  if (!dryRun) console.log('\nNext: npm install (the lockfile follows package.json), then npm run check. The choices are in starter.setup.json.');
};

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
