import { existsSync, mkdtempSync, readFileSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { kebab, scaffold } from '../../scripts/new-component';
import { usageDocs } from '../../docs/usage/registry';

const dirs: string[] = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});
const fakeRepo = () => {
  const dir = mkdtempSync(join(tmpdir(), 'new-component-'));
  dirs.push(dir);
  mkdirSync(join(dir, 'src/components'), { recursive: true });
  writeFileSync(join(dir, 'src/components/index.ts'), "export { Badge } from './Badge/Badge';\n");
  return dir;
};

describe('npm run new:component', () => {
  it('turns a PascalCase name into the kebab-case class', () => {
    expect(kebab('SegmentedControl')).toBe('segmented-control');
    expect(kebab('Kbd')).toBe('kbd');
  });

  it('creates the component, its stylesheet, a story, a usage doc and the export', () => {
    const root = fakeRepo();
    const written = scaffold(root, 'SegmentedControl');
    expect(written).toContain('src/components/index.ts');
    for (const file of ['SegmentedControl.tsx', 'SegmentedControl.css', 'SegmentedControl.stories.tsx']) {
      expect(existsSync(join(root, 'src/components/SegmentedControl', file))).toBe(true);
    }
    expect(existsSync(join(root, 'docs/usage/SegmentedControl.usage.tsx'))).toBe(true);
    expect(readFileSync(join(root, 'src/components/index.ts'), 'utf8')).toContain("export { SegmentedControl, type SegmentedControlProps } from './SegmentedControl/SegmentedControl';");
  });

  it('refuses a name that is not PascalCase, or a component that already exists', () => {
    const root = fakeRepo();
    expect(() => scaffold(root, 'segmented')).toThrow(/PascalCase/);
    scaffold(root, 'Thing');
    expect(() => scaffold(root, 'Thing')).toThrow(/already exists/);
  });
});

describe('usage docs are finished, not scaffolds', () => {
  // The scaffold writes TODO placeholders so it can pass the checks. A placeholder must not reach a pull request.
  it.each([...usageDocs.keys()])('%s has no TODO left', (name) => {
    const doc = usageDocs.get(name);
    expect(JSON.stringify(doc)).not.toMatch(/TODO/);
  });
});
