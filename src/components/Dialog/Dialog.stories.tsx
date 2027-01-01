import type { Meta, StoryObj } from '@storybook/react-vite';
import { createFormatter } from '../../format/format';
import { Button } from '../Button/Button';
import { Checkbox } from '../Checkbox/Checkbox';
import { FileIcon, HomeIcon, MenuIcon } from '../Icon/icons';
import { Nav } from '../Nav/Nav';
import { Text } from '../Text/Text';
import { TextField } from '../TextField/TextField';
import { Dialog } from './Dialog';

/** Stories format with the system's formats, like apps do (apps use useFormat()). */
const f = createFormatter({ locale: 'en-US', timeZone: 'UTC' });

const filters = (
  <>
    <Checkbox label="Active" defaultChecked />
    <Checkbox label="Pending" defaultChecked />
    <Checkbox label="Overdue" />
    <Checkbox label="Draft" />
  </>
);

const sideFooter = (
  <>
    <Button variant="secondary">Clear</Button>
    <Button>Show 12 records</Button>
  </>
);

const footer = (
  <>
    <Button variant="secondary">Cancel</Button>
    <Button>Create record</Button>
  </>
);

const meta = {
  title: 'Components/Dialog',
  component: Dialog,
  args: {
    title: 'New record',
    description: 'Records start as drafts until they are sent.',
    footer,
    children: <TextField label="Name" />,
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** What the side sheet stories share: filters in a sheet from the end. */
const sheet = {
  side: 'end',
  title: 'Filters',
  description: 'Narrow the list. Applies when you choose Show.',
  trigger: <Button variant="secondary">Filters</Button>,
  children: filters,
  footer: sideFooter,
} as const;

export const Closed: Story = { args: { trigger: <Button>Open dialog</Button> } };
export const Open: Story = { tags: ['modal-open', '!autodocs'], args: { defaultOpen: true } };
export const Small: Story = {
  tags: ['modal-open', '!autodocs'],
  args: {
    defaultOpen: true,
    size: 'sm',
    title: 'Delete record?',
    description: 'This cannot be undone.',
    children: undefined,
    footer: (
      <>
        <Button variant="secondary">Cancel</Button>
        <Button variant="danger">Delete</Button>
      </>
    ),
  },
};
export const Large: Story = { tags: ['modal-open', '!autodocs'], args: { defaultOpen: true, size: 'lg' } };
export const WithoutDescription: Story = { tags: ['modal-open', '!autodocs'], args: { defaultOpen: true, description: undefined } };

/** `side` turns the dialog into a sheet along an edge: details and filters from the end. */
export const SideClosed: Story = { args: { ...sheet } };
export const SideEndOpen: Story = { tags: ['modal-open', '!autodocs'], args: { ...sheet, defaultOpen: true } };
/** Navigation from the start, narrow, with the title kept for screen readers but hidden. */
export const SideStartOpen: Story = {
  tags: ['modal-open', '!autodocs'],
  args: {
    defaultOpen: true,
    side: 'start',
    size: 'sm',
    title: 'Menu',
    hideTitle: true,
    description: undefined,
    footer: undefined,
    trigger: (
      <Button variant="ghost" icon={MenuIcon}>
        Menu
      </Button>
    ),
    children: (
      <Nav
        label="Main"
        current="/records"
        sections={[
          {
            items: [
              { label: 'Home', href: '/home', icon: HomeIcon },
              { label: 'Records', href: '/records', icon: FileIcon },
            ],
          },
        ]}
      />
    ),
  },
};
export const SideWithoutFooter: Story = {
  tags: ['modal-open', '!autodocs'],
  args: {
    ...sheet,
    defaultOpen: true,
    footer: undefined,
    description: undefined,
    title: 'Hardware lease',
    children: <Text>{`Owned by Facilities · updated ${f.date('2026-09-10')}`}</Text>,
  },
};
