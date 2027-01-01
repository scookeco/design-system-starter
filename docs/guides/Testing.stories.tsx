import type { Meta, StoryObj } from '@storybook/react-vite';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../src/index';
import { Code, StoryLink } from '../ui/Code';
import { DocPage, DocSection, Rules } from '../ui/DocPage';
import { inline } from '../ui/inline';

const SUITES = [
  { suite: 'Unit (Vitest)', covers: 'Token source and aliases, contrast in light and dark, CSS structure, the token usage map, component behaviour (names, roles, keyboard, focus), the examples, docs coverage.', run: '`npm test`' },
  { suite: 'Lint rules', covers: 'Every ESLint and Stylelint rule fires on its violation fixture, every import boundary is proved, and the clean controls pass.', run: '`npm run test:rules`' },
  { suite: 'Visual', covers: 'A full-page screenshot of every story in light and dark, against Linux baselines.', run: '`npm run test:visual` (`npm run test:visual:changed` while iterating)' },
  { suite: 'axe', covers: 'WCAG 2.2 A and AA rules on every story in both themes, and on every Docs tab.', run: '`npm run test:visual`' },
  { suite: 'WCAG 2.2 checks', covers: 'Target size, focus not obscured, accessible authentication and consistent help on every story; each check proved by a fixture story that must fail it.', run: '`npm run test:wcag22`' },
  { suite: 'Budgets', covers: 'Library JS and CSS size, one component’s cost, and that one import pulls in only what it composes.', run: '`npm run size` (inside `npm run check`)' },
] as const;

function Testing() {
  return (
    <DocPage
      title="Testing"
      lead="The gallery is the test fixture. Every state gets a story, and every story is screenshotted in both themes, checked by axe and by the WCAG 2.2 checks, so a new state is covered the moment it has a story."
    >
      <DocSection title="The suites">
        <Table caption="Test suites">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Suite</TableHeaderCell>
              <TableHeaderCell>Covers</TableHeaderCell>
              <TableHeaderCell>Run</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {SUITES.map((s) => (
              <TableRow key={s.suite}>
                <TableCell rowHeader>{s.suite}</TableCell>
                <TableCell>{s.covers}</TableCell>
                <TableCell>{inline(s.run)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Code label="Before a pull request">{`
npm run validate                               # check, then the stories your changes reach, natively (no Docker)
npm run test:visual:canonical -- --update      # the same stories in the CI image (Docker, arm64); commit the Linux baselines it writes
`}</Code>
      </DocSection>
      <DocSection title="Targeted runs">
        <Rules
          items={[
            <>
              The full visual run is about 1,520 tests: one per story per theme, which loads the story once for its screenshot, axe and (light) the WCAG 2.2 checks. Between steps, run <code>npm run test:visual:changed</code>: screenshots, axe
              and the WCAG 2.2 checks for only the stories and Docs tabs your changes can reach, since <code>origin/main</code> with uncommitted and untracked
              files included (<code>-- --base HEAD</code> for only what you haven’t committed). It runs natively: on macOS, where no baselines are committed,
              screenshots compare with the same stories rendered at the merge base on your machine, cached after the first run. That is feedback; the
              committed Linux baselines come from <code>npm run test:visual:canonical -- --update</code> or the workflow.
            </>,
            <>
              It prints the plan first: changed files, the story files they reach, the stories and tests that follows, and why.{' '}
              <code>-- --dry-run</code> stops there. It builds Storybook itself when the build is older than the sources.
            </>,
            <>
              It follows imports, not guesses: a component change runs its stories, its Docs tab and every story that composes it (the examples
              included); an app-layer module runs the examples that use it; a guide runs only that guide; a unit test runs nothing.
            </>,
            <>
              Some changes run everything, and the plan says why: tokens, global styles, Storybook or Playwright config, dependencies, anything every
              story loads (the preview’s decorators, the mock seed’s clock), and any file it can’t classify.
            </>,
            <>
              It is for iterating, not for merging. Run the full suite once at the end, and CI runs every story on every ready pull request.
            </>,
          ]}
        />
      </DocSection>
      <DocSection title="A story for every state">
        <Rules
          items={[
            <>One story per variant, size and state: empty, filled, error, disabled, loading, open. The suites find new stories on their own.</>,
            <>
              Stories use fixed data: fixed dates, names and numbers, never <code>Date.now()</code> or random values, so screenshots are stable.
            </>,
            <>
              An open modal (Dialog, Drawer, Select, Menu) is tagged <code>['modal-open', '!autodocs']</code>. That relaxes only axe’s{' '}
              <code>aria-hidden-focus</code>, which can’t see the focus trap. An open non-modal overlay (Popover, HoverCard) takes only{' '}
              <code>'!autodocs'</code>.
            </>,
            <>Write the tags as a literal array: Storybook reads them statically, and a spread is ignored.</>,
            <>
              A story that acts on its own once loaded (submits a form, starts a job) looks settled for the few frames before it acts. Its
              settled signal must wait for evidence the action happened (the job exists and has ended), not for “nothing is
              running”, or a loaded machine captures it halfway.
            </>,
            <>Behaviour a screenshot can’t show (focus moving, an announcement, a callback) gets a unit test with Testing Library, queried by role and name.</>,
          ]}
        />
      </DocSection>
      <DocSection title="Baselines">
        <Rules
          items={[
            <>
              Linux baselines are committed and are the source of truth. They are made in the Playwright image the lockfile pins, run as arm64, the one
              CI compares in (native on Apple silicon), so a local run's screenshots are CI's byte for byte; never edit or delete them by hand.
            </>,
            <>
              Make them with the change: <code>npm run test:visual:canonical -- --update</code> rewrites the baselines of the stories your change reaches,
              and one push runs CI once. Without Docker, run the Update visual baselines workflow on the branch; it commits them (re-run CI after, unless a BASELINES_TOKEN secret is set).
            </>,
            <>
              Review every changed image in the pull request, and say in the description which existing stories changed and why. A Playwright upgrade
              changes every screenshot: regenerate them all (<code>-- --full</code>) in the same pull request.
            </>,
            <>
              Local baselines (darwin, win32) are gitignored. <code>npm run test:visual:update</code> rewrites yours, if you want to diff on macOS.
            </>,
          ]}
        />
      </DocSection>
      <DocSection title="The draft workflow">
        <Rules
          items={[
            <>Open pull requests as drafts while iterating: they run the check job only, which is fast.</>,
            <>Mark it ready for review to build the gallery and run the visual, axe and WCAG 2.2 shards. Only Check is required to merge: fix any axe or WCAG 2.2 failure first, but a screenshot that changed on purpose can merge.</>,
            <>After merge, the full run on main regenerates any screenshots that changed and opens one pull request with them to review (the Baselines after merge workflow).</>,
          ]}
        />
      </DocSection>
      <DocSection title="Principles">
        <Rules
          items={[
            <>Test what would hurt most if it broke, at the lowest level that catches it: money, logins, permissions, anything that can't be undone.</>,
            <>Turn every bug into a test that fails first, then keep it at the lowest level that catches it.</>,
            <>Name each test as a sentence about behaviour, and keep one behaviour per test. Expect results, not internal calls.</>,
            <>Make tests deterministic: set the date, and never depend on run order or the network.</>,
            <>Every test must be able to fail. Fixtures that break on purpose are how the checks prove it.</>,
            <>Delete a test only after checking what still covers it, and never because it is failing.</>,
            <>Keep the suite fast: affected tests while coding, the full check before pushing.</>,
            <>When an agent writes code, it works from tests a person wrote or approved, and those tests are read-only while it works. See the testing rules in CLAUDE.md.</>,
            <>Use the app yourself before calling a feature done. Passing tests only show what someone thought to check.</>,
          ]}
        />
      </DocSection>
      <DocSection title="WCAG checks and rule tests">
        <Rules
          items={[
            <>
              What each automated check covers and what still needs a person is on{' '}
              <StoryLink id="guides-accessibility-conformance--accessibility-conformance-guide">Accessibility conformance</StoryLink>.
            </>,
            <>
              A new WCAG check comes with a fixture story (tags <code>check-fixture</code>, <code>expect:&lt;check&gt;</code>, <code>!dev</code>,{' '}
              <code>no-visual</code>) that the check must fail.
            </>,
            <>
              A new lint rule comes with a violation fixture in <code>fixtures/violations/</code>, registered in the rule test; <code>npm run test:rules</code>{' '}
              fails if a rule has none or its fixture stops failing.
            </>,
          ]}
        />
      </DocSection>
    </DocPage>
  );
}

const meta = { title: 'Guides/Testing', tags: ['!autodocs'], parameters: { layout: 'fullscreen', summary: 'The suites, a story per state, baselines, WCAG checks' } } satisfies Meta;
export default meta;
export const TestingGuide: StoryObj = { name: 'Testing', render: () => <Testing /> };
