/**
 * The small toolkit the configure options are written with. An option calls `remove`, `edit`,
 * `editJson` and `note` on a context; nothing touches the disk until the whole plan is applied, so
 * a dry run prints exactly what a real run would do.
 *
 * One rule keeps the script honest: an edit that matches nothing is an error. When the starter
 * changes and an option no longer fits it, the option fails loudly (and the CI job that runs every
 * preset catches it) instead of silently doing less than it says.
 */
import { existsSync, globSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export interface Option {
  /** Kebab-case id: `--drop ai`. */
  id: string;
  title: string;
  /** What dropping it removes, and what that costs. One or two sentences. */
  description: string;
  /** Options that must be dropped together with this one (it cannot be dropped alone). */
  requires?: string[];
  apply: (ctx: Context) => void;
}

export interface Context {
  readonly root: string;
  /** Delete files, folders or globs (relative to the repo root). A pattern matching nothing is an error unless `optional`. */
  remove: (pattern: string | string[], options?: { optional?: boolean }) => void;
  /** Rewrite a text file. The function must change it, or the edit fails. */
  edit: (file: string, change: (text: string) => string, options?: { optional?: boolean }) => void;
  /** Rewrite a JSON file (package.json and the like). Key order is kept. */
  editJson: (file: string, change: (json: any) => void) => void; // eslint-disable-line @typescript-eslint/no-explicit-any -- package.json and token files are untyped JSON.
  /** A follow-up for the person running the script (a manual step, or something the script cannot do). */
  note: (text: string) => void;
}

export interface Plan {
  removed: string[];
  edited: string[];
  notes: string[];
}

export const createContext = (root: string, dryRun: boolean, plan: Plan): Context => {
  // Edits read through here, so two options editing one file see each other's work, and a dry run
  // never writes.
  const pending = new Map<string, string>();
  const removedFiles = new Set<string>();
  const read = (file: string) => pending.get(file) ?? readFileSync(join(root, file), 'utf8');

  const ctx: Context = {
    root,
    remove(pattern, { optional = false } = {}) {
      for (const one of Array.isArray(pattern) ? pattern : [pattern]) {
        const matches = globSync(one, { cwd: root }).filter((m) => !removedFiles.has(m));
        if (matches.length === 0 && !optional && !existsSync(join(root, one))) throw new Error(`remove("${one}") matched nothing: the starter has changed, update the option`);
        const paths = matches.length > 0 ? matches : [one];
        for (const path of paths) {
          if (!existsSync(join(root, path)) || removedFiles.has(path)) continue;
          removedFiles.add(path);
          plan.removed.push(statSync(join(root, path)).isDirectory() ? `${path}/` : path);
          if (!dryRun) rmSync(join(root, path), { recursive: true, force: true });
        }
      }
    },
    edit(file, change, { optional = false } = {}) {
      if (removedFiles.has(file) || !existsSync(join(root, file))) {
        if (optional) return;
        throw new Error(`edit("${file}"): the file does not exist (an earlier option may have removed it, or the starter has changed)`);
      }
      const before = read(file);
      const after = change(before);
      if (after === before) {
        if (optional) return;
        throw new Error(`edit("${file}") changed nothing: the starter has changed, update the option`);
      }
      pending.set(file, after);
      if (!plan.edited.includes(file)) plan.edited.push(file);
    },
    editJson(file, change) {
      ctx.edit(file, (text) => {
        const json = JSON.parse(text);
        change(json);
        return `${JSON.stringify(json, null, 2)}\n`;
      });
    },
    note(text) {
      plan.notes.push(text);
    },
  };

  const flush = () => {
    if (dryRun) return;
    for (const [file, text] of pending) if (!removedFiles.has(file)) writeFileSync(join(root, file), text);
  };
  return Object.assign(ctx, { flush });
};

/** Writes the edits an option queued. Call once, after every selected option has applied. */
export const flush = (ctx: Context) => (ctx as Context & { flush: () => void }).flush();

/** Replaces `find` (a string, once, or a regex) with `replacement`; the edit fails if it finds nothing. */
export const replace = (find: string | RegExp, replacement: string) => (text: string) =>
  typeof find === 'string' ? text.replace(find, () => replacement) : text.replace(find, replacement);

/** Deletes every line matching `pattern` (a regex tested against the line). */
export const dropLines = (pattern: RegExp) => (text: string) =>
  text
    .split('\n')
    .filter((line) => !pattern.test(line))
    .join('\n');

export const rel = (root: string, path: string) => relative(root, path);
