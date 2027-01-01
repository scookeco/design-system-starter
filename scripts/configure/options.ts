/**
 * The options `npm run configure` can drop, and the presets that bundle them. Each option removes
 * and edits files through the toolkit in framework.ts; an edit that matches nothing fails, so an
 * option that stops fitting the starter is caught by tests/unit/configure.test.ts, not by the next
 * person to run it.
 *
 * An option drops a *feature* and keeps the system: tokens, components, primitives, layouts and the
 * checks are never removed (README, "Trim the examples", "Never delete").
 */
import { globSync } from 'node:fs';
import { removeExports } from './ast.ts';
import { dropLines, replace, type Option } from './framework.ts';

/** Removes a fenced block of lines from `start` through `end` (both matched as regexes), and what sits between. */
const dropBlock = (start: RegExp, end: RegExp) => (text: string) => {
  const lines = text.split('\n');
  const from = lines.findIndex((l) => start.test(l));
  const to = lines.findIndex((l, i) => i >= from && from >= 0 && end.test(l));
  if (from < 0 || to < 0) return text;
  return [...lines.slice(0, from), ...lines.slice(to + 1)].join('\n');
};

/** Like String.replace, but a pattern that matches nothing is an error: a chain of these cannot half-apply in silence. */
const sub = (text: string, find: string | RegExp, replacement: string) => {
  const result = text.replace(find, () => replacement);
  if (result === text) throw new Error(`pattern did not match: ${String(find).slice(0, 80)}`);
  return result;
};

const AI_EXAMPLES = ['RecordCopilot', 'CreateWithAi', 'AiReviewChanges', 'AssistantChatPage'];

/** Story files under src/ and docs/: the gallery's stories (the only place the narrow states are shown). */
const storyFiles = (root: string) => globSync(['src/**/*.stories.tsx', 'docs/**/*.stories.tsx'], { cwd: root });

export const OPTIONS: Option[] = [
  {
    id: 'desktop-only',
    title: 'Desktop only',
    description: 'Removes the Width toolbar, the narrow-only stories (Narrow*, *Narrow*) and their screenshots. The layouts still respond to a narrow window; only the gallery stops showing it.',
    apply(ctx) {
      // Stories whose whole point is a narrow viewport: every export named Narrow… or …Narrow….
      for (const file of storyFiles(ctx.root)) {
        ctx.edit(file, (text) => removeExports(text, (name) => /Narrow/.test(name)), { optional: true });
      }
      // The Width toolbar: its decorator, global and toolbar item, and the CSS that sizes the wrapper.
      ctx.edit('.storybook/preview.tsx', (text) => {
        let out = text;
        out = sub(out, /\/\*\*\n \* Container width \(toolbar\)[\s\S]*?\*\/\n/, '');
        out = sub(out, /const WIDTHS = [^\n]*\n/, '');
        out = sub(out, /type Width = [^\n]*\n/, '');
        out = sub(out, /const withContainerWidth: Decorator[\s\S]*?\n};\n\n/, '');
        out = sub(out, /\n {4}width: \{\n[\s\S]*?\n {4}\},/, '');
        out = sub(out, ", width: 'full'", '');
        return sub(out, '[withContainerWidth, withTheme, withLocale, withMockSettings]', '[withTheme, withLocale, withMockSettings]');
      });
      ctx.edit('.storybook/gallery.css', (text) => sub(text, /\/\*\n \* Container-width toolbar[\s\S]*?\.gallery-width\[data-width="wide"\] \{[\s\S]*?\n {2}\}\n\}\n\n?/, ''));
      // The prose that points at the toolbar or at narrow screenshots.
      ctx.edit('README.md', dropLines(/^- \*\*Width toolbar\*\*/));
      ctx.edit('CLAUDE.md', dropLines(/^- The gallery's Width toolbar/));
      ctx.edit('docs/guides/Layout.stories.tsx', (text) => sub(text, /\. To\s+see each state, set the gallery’s Width toolbar[\s\S]*?tokens\.\n/, '.\n'));
      ctx.edit('docs/foundations/BreakpointsLayoutGrid.stories.tsx', (text) => sub(text, /\s*<>The gallery’s Width toolbar[^\n]*\n/, '\n'));
      ctx.edit('docs/guides/AccessibilityConformance.stories.tsx', (text) => sub(text, ' Try narrow widths, where action bars wrap and grow, and real, longer content.', ' Try real, longer content, where action bars wrap and grow.'));
      ctx.remove(['tests/visual/__screenshots__/linux/*narrow*.png'], { optional: true });
      ctx.note('The AppShell drawer, PageLayout and SplitView stacking rules stay in the CSS: a desktop window can still be resized narrow. Remove them only if you are sure no one will shrink the window.');
    },
  },
  {
    id: 'visual-regression',
    title: 'Screenshot tests',
    description: 'Removes the screenshot step, the Linux baselines, the Docker and baseline workflows and the reference build. axe and the WCAG 2.2 checks still run on every story.',
    apply(ctx) {
      ctx.remove(['tests/visual/__screenshots__', 'scripts/visual-docker.ts', 'scripts/visual-reference.ts', '.github/workflows/update-visual-baselines.yml', '.github/workflows/baselines-after-merge.yml'], { optional: true });
      ctx.editJson('package.json', (json) => {
        for (const script of ['test:visual:update', 'test:visual:docker', 'test:visual:canonical']) Reflect.deleteProperty(json.scripts, script);
      });
      ctx.edit('.gitattributes', dropLines(/^(# Visual baselines|tests\/visual\/__screenshots__)/));
      ctx.edit('.gitignore', dropLines(/^(# Visual baselines|tests\/visual\/__screenshots__)/));
      ctx.edit('playwright.config.ts', (text) => {
        let out = text;
        out = sub(out, /\/\/ The native reference run[\s\S]*?committed baselines\.\n/, '');
        out = sub(out, /const SNAPSHOT_DIR = [^\n]*\n/, '');
        out = sub(out, 'so `--grep @visual` alone would still run axe', 'so `--grep @a11y` alone would still run the WCAG 2.2 checks');
        out = sub(out, '(@visual, @a11y, @wcag22)', '(@a11y, @wcag22)');
        out = sub(out, "['visual', 'a11y', 'wcag22']", "['a11y', 'wcag22']");
        out = sub(out, /\/\*\*\n \* Visual regression and axe over every story[\s\S]*?\*\/\nexport default/, '/** axe and the WCAG 2.2 checks over every story of the built Storybook (this portal has no screenshot tests). */\nexport default');
        out = sub(out, / {2}snapshotPathTemplate: [^\n]*\n/, '');
        return sub(out, / {2}\/\/ In CI a missing baseline[^\n]*\n {2}updateSnapshots: [^\n]*\n {2}expect: \{\n[\s\S]*?\n {2}\},\n/, '');
      });
      ctx.edit('tests/visual/stories.spec.ts', (text) => {
        let out = text;
        out = sub(out, "import { existsSync, readdirSync } from 'node:fs';\nimport { dirname } from 'node:path';\n", '');
        out = sub(out, /\/\*\*\n \* True when there is a baseline[\s\S]*?\n\};\n\n/, '');
        out = sub(out, /\/\*\*\n \* Which themes a story's screenshot covers[\s\S]*?\n\n(?=const violations)/, '');
        out = sub(out, /\n \* {3}@visual [^\n]*/, '');
        // Without screenshots the dark theme has nothing to run (axe and the WCAG 2.2 checks are light only).
        out = sub(
          out,
          / {2}const shots = screenshotThemes[\s\S]*?const tags = [^\n]*\n/,
          "  for (const theme of THEMES) {\n    if (theme === 'dark') continue;\n    const tags = ['@a11y', '@wcag22'];\n",
        );
        out = sub(out, 'async ({ page }, testInfo) =>', 'async ({ page }) =>');
        out = sub(out, / {6}if \(STEPS\.visual && shot\) \{\n[\s\S]*?\n {6}\}\n\n/, '');
        return sub(out, 'Screenshot, axe and the WCAG 2.2 checks share the test: each keeps its own budget.', 'axe and the WCAG 2.2 checks share the test: each keeps its own budget.');
      });
      ctx.edit('scripts/test-visual-changed.ts', (text) => {
        let out = text;
        out = sub(out, "import { ensureReference } from './visual-reference.ts';\n", '');
        out = sub(out, /\/\/ 4\. Where screenshots compare[\s\S]*?(?=\/\/ 5\. Run Playwright)/, '// 4. This portal has no screenshot tests: the run is axe and the WCAG 2.2 checks.\nconst env = { ...process.env };\nconst args = [...passthrough];\n\n');
        return sub(out, "'Playwright (screenshots, axe, WCAG 2.2)'", "'Playwright (axe, WCAG 2.2)'");
      });
      // Lines that name a removed file or script would now point nowhere (tests/unit/repo-docs.test.ts).
      const removedNames = /update-visual-baselines|baselines-after-merge|visual-reference\.ts|visual-docker\.ts|test:visual:(update|docker|canonical)|__screenshots__/;
      ctx.edit('README.md', dropLines(removedNames));
      ctx.edit('CLAUDE.md', dropLines(removedNames));
      ctx.note('Lines in README and CLAUDE.md that named a removed file or script were dropped: renumber the steps that remain. The Testing and Start a new portal guides still describe baselines; trim them.');
    },
  },
  {
    id: 'ai-patterns',
    title: 'AI example pages',
    description: 'Removes the four assistant examples (copilot, create with AI, review changes, chat) and their routes and tests. The AI components stay in the system.',
    apply(ctx) {
      ctx.remove([...AI_EXAMPLES.flatMap((name) => [`src/examples/${name}.tsx`, `src/examples/${name}.stories.tsx`]), 'src/examples/AssistantTurns.tsx', 'tests/unit/ai-examples.test.tsx']);
      ctx.edit(
        'src/examples/routes.tsx',
        (text) =>
          dropLines(/^const (AssistantChat|AiNewRecord|AiTidyOverdue) = /)(
            dropBlock(/^const AiRecordCopilot = /, /^\}\);$/)(dropBlock(/\/\/ --- AI patterns:/, /\/\/ --- end AI patterns ---/)(dropLines(/^\/\/ AI patterns \(PR/)(text))),
          ),
      );
      ctx.remove(['src/app/url/chatState.ts'], { optional: true });
      // Links from the guides to these examples render as plain text once they're listed.
      ctx.edit('docs/ui/removedExamples.ts', replace('export const REMOVED_EXAMPLES: readonly string[] = [];', "export const REMOVED_EXAMPLES: readonly string[] = [\n  'examples-record-copilot',\n  'examples-create-with-ai',\n  'examples-ai-bulk-changes',\n  'examples-assistant-chat',\n];"));
      // The README's pages table and trim table name the deleted files; the CLAUDE.md example list names them too.
      ctx.edit('README.md', dropLines(/^\| (AI examples: `RecordCopilot`|Assistant beside a page|Inline AI in a form|AI-proposed changes|Chat page) [|(]/));
      // Step 6 of "Trim the examples" names the modules each trim leaves behind: this option's own, now gone.
      ctx.edit('README.md', replace(' After the AI examples it names `src/app/url/chatState.ts`; after `ReportsPage`, `src/app/api/reports.ts` and `src/app/model/reports.ts`; after `SearchPage`, `src/app/model/workspaceSearch.ts`.', ''));
      ctx.edit('CLAUDE.md', replace(/; AI: `RecordCopilot`[^\n]*?\(sharing `AssistantTurns`\)\./, '.'));
      ctx.note('The assistant\u2019s app layer (src/app/api/ai.ts, model/ai.ts, mocks/ai.ts, aiHandlers in mocks/handlers.ts) and tests/unit/ai.test.tsx are kept: the mock server and their tests still use them. Delete them when you replace the assistant.');
    },
  },
];

export interface Preset {
  description: string;
  drop: string[];
}

export const PRESETS: Record<string, Preset> = {
  full: { description: 'Everything in the starter.', drop: [] },
  app: { description: 'A portal, not a showcase: no AI example pages, and the gallery shows desktop only.', drop: ['ai-patterns', 'desktop-only'] },
};

// `replace` is re-exported for options that need a plain substitution.
export { replace };
