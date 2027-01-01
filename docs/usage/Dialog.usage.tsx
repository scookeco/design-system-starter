import { Button, Cluster, Dialog, Drawer, PlusIcon, TextField } from '../../src/index';
import type { UsageDoc } from './types';

export const usage: UsageDoc = {
  covers: [Dialog, Drawer],
  whenToUse: [
    'Confirming a destructive or irreversible action (`size="sm"`, danger button that repeats the verb).',
    'A quick create or edit of a light record: two or three fields.',
    'A side sheet over the page (`side="end"`) for work that needs the page as context: a record’s details from a list, a longer set of filters. `side="start"` with `size="sm"` is for navigation; AppShell opens its nav this way on narrow screens. Put the primary action last in `footer`; it stays pinned while the body scrolls.',
  ],
  whenNotToUse: [
    { situation: 'A long or multi-step form', instead: 'a full page from the Create and edit example' },
    { situation: 'Telling people something happened', instead: '`Toast` or `Banner`' },
    { situation: 'Confirming something that can be undone (archive, move, remove a tag)', instead: 'do it at once and offer Undo in a `Toast` (its `action`); keep the dialog for what can’t be undone, and for bulk actions' },
    { situation: 'Choosing an action', instead: '`Menu`' },
    { situation: 'Three or four quick filter options', instead: '`Popover`' },
    { situation: 'A confirmation or a small form in a side sheet: a full-height sheet for one sentence and two buttons', instead: 'the centred `Dialog` (no `side`)' },
    { situation: 'Content people need beside the page while they keep working in it', instead: '`PageLayout`’s aside' },
  ],
  do: {
    caption: 'A focused quick-create: a short title, the fields, and the primary action last.',
    render: () => (
      <Dialog
        title="New record"
        description="Records start as drafts."
        trigger={<Button icon={PlusIcon}>New record</Button>}
        footer={
          <>
            <Button variant="secondary">Cancel</Button>
            <Button>Create record</Button>
          </>
        }
      >
        <TextField label="Name" />
      </Dialog>
    ),
  },
  dont: {
    caption: 'A vague confirm: “Are you sure?” with “OK” forces people to reread what they clicked.',
    render: () => (
      <Cluster>
        <Dialog
          size="sm"
          title="Are you sure?"
          trigger={<Button variant="danger">Delete record</Button>}
          footer={
            <>
              <Button variant="secondary">Cancel</Button>
              <Button>OK</Button>
            </>
          }
        />
      </Cluster>
    ),
  },
  accessibility: [
    '`title` is required and names the dialog; `description` is announced with it.',
    'Focus moves into the dialog, is trapped there, and returns to the trigger on close. Escape closes it.',
    'The close button is icon-only, so it has a name (`closeLabel`, default “Close”).',
    'A side sheet is the same modal dialog: named by its required `title` (kept as the name when `hideTitle` hides it); Escape, the close button and a click on the scrim close it, and the page behind is inert. The trigger gets `aria-expanded` and `aria-controls` automatically.',
    '`Drawer` is the same as `<Dialog side="end">`, kept for one release.',
  ],
};
