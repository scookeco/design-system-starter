import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';
import { mockApi, mockApiMeta, mswOverrides } from '../app/mocks/storybook';
import { emptyWorkspace, fail, hold, malformed } from '../app/mocks/overrides';
import { firstListedRecord } from '../app/mocks/live';
import { ListPage } from './ListPage';

/** The board's first card, and a column it isn't in. */
const FIRST = firstListedRecord('acme');
const MOVE = { id: FIRST?.id ?? 'r-1001', status: FIRST?.status === 'overdue' ? 'pending' : 'overdue' } as const;

const meta = {
  title: 'Examples/List page',
  component: ListPage,
  tags: ['!autodocs', 'data'],
  ...mockApiMeta,
} satisfies Meta<typeof ListPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Loading: Story = { tags: ['busy'], parameters: mswOverrides(hold('get', '/records'), hold('get', '/records/counts')) };
export const FirstUse: Story = { parameters: mswOverrides(...emptyWorkspace) };
export const EmptyResults: Story = { parameters: mockApi({ url: '/records?q=no+such+record' }) };
export const LoadError: Story = { parameters: mswOverrides(fail('get', '/records')) };
/** A 403 on the read: "no access", not the generic failure, and no Retry (asking again gets the same answer). */
export const LoadForbidden: Story = {
  parameters: mswOverrides(fail('get', '/records', 403, 'forbidden', 'Your role cannot read records.')),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText('You don’t have access to records')).toBeVisible());
    await expect(canvas.queryByRole('button', { name: 'Retry' })).toBeNull();
    await expect(canvas.queryByText('Couldn’t load records')).toBeNull();
  },
};
/** A 200 whose body breaks the contract lands in the error state, never in the cache. */
export const InvalidPayload: Story = { parameters: mswOverrides(malformed('/records')) };
export const CreateDialogOpen: Story = { tags: ['modal-open'], args: { initialDialogOpen: true } };
export const FiltersOpen: Story = { args: { initialFiltersOpen: true }, parameters: mockApi({ url: '/records?status=pending,active' }) };
export const FilteredWithChips: Story = { parameters: mockApi({ url: '/records?status=pending,active' }) };
export const SecondPage: Story = { parameters: mockApi({ url: '/records?page=2' }) };
/** A shared link reproduces the view: tab, search, sort and page all come from the URL. */
export const OpenedFromLink: Story = { parameters: mockApi({ url: '/records?view=open&q=lease&sort=-amount' }) };
/** Another tenant: its own records, currency and counts, under its own cache keys. */
export const OtherTenant: Story = { parameters: mockApi({ tenant: 'globex' }) };
/** The same query as a board: one column per status the view lets through, totals from the server's counts. */
export const Board: Story = { parameters: mockApi({ url: '/records?display=board' }) };
/** A filter narrows the board to its columns, as it narrows the table to its rows. */
export const BoardFiltered: Story = { parameters: mockApi({ url: '/records?display=board&view=open&q=lease' }) };
export const RowsSelected: Story = { args: { initialSelection: 'page' } };
/** "Select all N matching": the selection is the filter, not the ids on this page. */
export const AllMatchingSelected: Story = { args: { initialSelection: 'matching' } };
export const BulkDeleteConfirm: Story = { tags: ['modal-open'], args: { initialSelection: 'page', initialBulkDelete: 'confirm' } };
/** Pessimistic: the dialog stays, Delete shows its pending state, Cancel is disabled. */
export const BulkDeletePending: Story = {
  tags: ['modal-open', 'busy'],
  args: { initialSelection: 'page', initialBulkDelete: 'submit' },
  parameters: mswOverrides(hold('post', '/records/bulk-delete')),
};
/**
 * Every draft, deleted by filter: "all matching" runs as a job, polled to the end here. The ones on
 * legal hold fail: "done, 2 failed", each listed with its reason, and Retry failed.
 */
export const BulkDeletePartialFailure: Story = {
  args: { initialSelection: 'matching', initialBulkDelete: 'submit' },
  parameters: mockApi({ url: '/records?view=drafts', pollJobs: 20 }),
};

/** Viewer: no Drafts tab (the server hides drafts from this role), and New record disabled with the reason beside it. */
export const AsViewer: Story = { parameters: mockApi({ role: 'viewer' }) };
/** Viewer on the board: the same columns, minus drafts, and no Move to… on any card. */
export const AsViewerBoard: Story = { parameters: mockApi({ role: 'viewer', url: '/records?display=board' }) };
/** Editor: can create and move, but only admins delete. The bulk bar's Delete says so. */
export const AsEditorWithSelection: Story = { args: { initialSelection: 'page' }, parameters: mockApi({ role: 'editor' }) };

/** A saved view, chosen: its config is in the URL (saved=acme-v1), and the Select names it. */
export const SavedViewChosen: Story = { parameters: mockApi({ url: '/records?view=open&q=lease&sort=-amount&saved=acme-v1' }) };
/** The URL has moved on from the saved view (a column hidden): "Modified", with Save changes in View options. */
export const SavedViewModified: Story = { parameters: mockApi({ url: '/records?view=open&q=lease&sort=-amount&columns=owner,status,updated,amount&saved=acme-v1' }) };
export const SaveViewDialog: Story = { tags: ['modal-open'], args: { initialViewDialog: 'save' }, parameters: mockApi({ url: '/records?view=open&status=overdue' }) };
/** Fewer columns, from the Columns popover: part of the URL, so part of a saved view. */
export const ColumnsChosen: Story = { parameters: mockApi({ url: '/records?columns=owner,status,amount' }) };


// Keeping the list fresh: another person's changes arrive through the live channel once the page
// has loaded (mockApi({ anotherUser })). The gallery's "Another user…" toolbar pushes one on demand.
/** Three records added elsewhere: counted, not inserted, so the rows stay put until "Show 3 new". */
export const LiveNewRecords: Story = { parameters: mockApi({ anotherUser: [{ kind: 'add' }, { kind: 'add' }, { kind: 'add' }] }) };
/** The first row, edited elsewhere: patched in place (no reorder), with "Updated just now by …". */
export const LiveRowUpdated: Story = { parameters: mockApi({ anotherUser: [{ kind: 'edit' }] }) };
/** The first row, deleted elsewhere: it leaves every cached page, and the total drops. */
export const LiveRowDeleted: Story = { parameters: mockApi({ anotherUser: [{ kind: 'delete' }] }) };

/** A card moved on the board: sent at once (no confirmation), and the toast offers Undo, which moves it back. */
export const BoardMoveUndoOffered: Story = { args: { initialMove: MOVE }, parameters: mockApi({ url: '/records?display=board', undoWindow: 'hold' }) };

// Long-running jobs: seeded in a state and paused, so each is a still frame (mockApi({ jobs })).
/** Queued: accepted, nothing done yet, and the page says exactly that. */
export const JobQueued: Story = { parameters: mockApi({ jobs: [{ state: 'queued' }] }) };
/** Running: "19 of 59", with Cancel (it stops between chunks; what's deleted stays deleted). */
export const JobRunning: Story = { parameters: mockApi({ jobs: [{ state: 'running' }] }) };
/** The job stopped: how far it got, why, and Dismiss. */
export const JobFailed: Story = { parameters: mockApi({ jobs: [{ state: 'failed', done: 30, failures: 1 }] }) };
/** Cancelled: how far it got, and that what it did stays done. */
export const JobCancelled: Story = { parameters: mockApi({ jobs: [{ state: 'cancelled', done: 20 }] }) };

// ── Scale: 10,000 records (the mock server's large dataset; the gallery's Dataset toolbar picks it too) ──
/** Ten thousand records, paged on the server as always: the same page of 10, the same speed. */
export const TenThousandRecords: Story = { parameters: mockApi({ dataset: 'large' }) };
/**
 * The Scroll display, offered once a list is large: all 10,000 in one table, fetched 100 at a time
 * as they come into view, with only the rows in view rendered (aria-rowcount says 10,001).
 */
export const TenThousandRecordsScroll: Story = { parameters: mockApi({ dataset: 'large', url: '/records?display=scroll' }) };
