/**
 * npm run new:component -- <Name>
 *
 * Scaffolds a system component that follows every rule: the component and its stylesheet (tokens only,
 * inside the components layer), a story, the usage doc that tests/unit/docs.test.tsx requires, and its
 * export from src/components/index.ts. The usage doc carries TODO placeholders and the suite fails on any
 * TODO, so an unfinished scaffold cannot be merged. Fill them in, run `npm run regen`, then
 * `npm run check`.
 *
 * Walk the decision ladder first (Guides/Decision ladder): template, variant, component, primitive. A new
 * component is the last resort.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** PascalCase to kebab-case: "SegmentedControl" to "segmented-control". */
export const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

const component = (name: string, cls: string) => `import type { ReactNode } from 'react';
import { cx, type EscapeHatch } from '../../internal/closed-api';
import './${name}.css';

export interface ${name}Props extends EscapeHatch {
  /** What it holds. Required. */
  children: ReactNode;
}

/**
 * One sentence on what ${name} is for, and what to use instead when it is not the right one.
 * Replace this: the manifest and the gallery's Docs tab print it.
 */
export function ${name}({ children, UNSAFE_className, UNSAFE_style }: ${name}Props) {
  return (
    <div className={cx('${cls}', UNSAFE_className)} style={UNSAFE_style}>
      {children}
    </div>
  );
}
`;

const css = (cls: string) => `@layer components {
  .${cls} {
    padding: var(--space-inset-md);
    border: var(--border-width-default) solid var(--color-border-default);
    border-radius: var(--radius-control);
    background: var(--color-bg-subtle);
    color: var(--color-fg-default);
  }
}
`;

const stories = (name: string) => `import type { Meta, StoryObj } from '@storybook/react-vite';
import { ${name} } from './${name}';

const meta = {
  title: 'Components/${name}',
  component: ${name},
  args: { children: 'Content' },
} satisfies Meta<typeof ${name}>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every variant, size and state of ${name} gets a story: add one for each you introduce. */
export const Default: Story = {};
`;

const usage = (name: string) => `import { ${name} } from '../../src/index';
import type { UsageDoc } from './types';

export const usage: UsageDoc = {
  covers: [${name}],
  whenToUse: ['TODO: when to reach for ${name}.'],
  whenNotToUse: [{ situation: 'TODO: a case it is wrong for', instead: 'TODO: what to use instead' }],
  do: {
    caption: 'TODO: what this example does right.',
    render: () => <${name}>Content</${name}>,
  },
  dont: {
    caption: 'TODO: the misuse this example shows.',
    render: () => <${name}>Content</${name}>,
  },
  accessibility: ['TODO: what ${name} guarantees, and what the caller still owns.'],
};
`;

/** Creates the files and the export. Throws if the name is not PascalCase or the component already exists. */
export const scaffold = (root: string, name: string): string[] => {
  if (!/^[A-Z][A-Za-z0-9]*$/.test(name)) throw new Error(`"${name}" is not a component name: use PascalCase, for example SegmentedControl.`);
  const dir = join(root, 'src/components', name);
  if (existsSync(dir)) throw new Error(`src/components/${name} already exists.`);
  const usagePath = join(root, 'docs/usage', `${name}.usage.tsx`);
  if (existsSync(usagePath)) throw new Error(`docs/usage/${name}.usage.tsx already exists.`);
  const cls = kebab(name);
  mkdirSync(dir, { recursive: true });
  mkdirSync(join(root, 'docs/usage'), { recursive: true });
  const files: Array<[string, string]> = [
    [join(dir, `${name}.tsx`), component(name, cls)],
    [join(dir, `${name}.css`), css(cls)],
    [join(dir, `${name}.stories.tsx`), stories(name)],
    [usagePath, usage(name)],
  ];
  for (const [path, text] of files) writeFileSync(path, text);
  const index = join(root, 'src/components/index.ts');
  const current = readFileSync(index, 'utf8');
  appendFileSync(index, `${current.endsWith('\n') ? '' : '\n'}export { ${name}, type ${name}Props } from './${name}/${name}';\n`);
  return [...files.map(([path]) => path.slice(root.length + 1)), 'src/components/index.ts'];
};

if (import.meta.main) {
  const name = process.argv[2];
  if (!name) {
    console.error('Usage: npm run new:component -- <Name>   (PascalCase, for example SegmentedControl)');
    process.exit(1);
  }
  try {
    const written = scaffold(resolve(import.meta.dirname, '..'), name);
    console.log(`Created:\n${written.map((f) => `  ${f}`).join('\n')}\n\nNext: fill in the TODOs in docs/usage/${name}.usage.tsx and the component's doc comment, then npm run regen and npm run check.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
