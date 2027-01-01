import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../Button/Button';
import { Dialog } from '../Dialog/Dialog';
import { Combobox } from './Combobox';

const PEOPLE = [
  { value: 'p01', label: 'Sam Rivera', description: 'sam.rivera@example.com' },
  { value: 'p02', label: 'Priya Natarajan', description: 'priya.natarajan@example.com' },
  { value: 'p03', label: 'Jo Okafor', description: 'jo.okafor@example.com' },
  { value: 'p04', label: 'Mei Chen', description: 'mei.chen@example.com' },
  { value: 'p05', label: 'Lucas Moreau', description: 'lucas.moreau@example.com' },
  { value: 'p06', label: 'Amara Diallo', description: 'amara.diallo@example.com', disabled: true },
];

const EVENTS = [
  { value: 'member.invited', label: 'Member invited' },
  { value: 'member.role_changed', label: 'Role changed' },
  { value: 'member.removed', label: 'Member removed' },
  { value: 'record.archived', label: 'Record archived' },
  { value: 'record.deleted', label: 'Record deleted' },
  { value: 'session.signed_in', label: 'Signed in' },
];

const meta = {
  title: 'Components/Combobox',
  component: Combobox,
  args: { label: 'Owner', options: PEOPLE, placeholder: 'Type a name' },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Combobox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};
export const WithValue: Story = { args: { defaultValue: 'p02' } };
export const WithDescription: Story = { args: { description: 'Who answers questions about this record.' } };
export const WithError: Story = { args: { error: 'Choose an owner.', required: true } };
export const Disabled: Story = { args: { defaultValue: 'p02', disabled: true } };
export const Small: Story = { args: { size: 'sm', defaultValue: 'p03' } };
export const Large: Story = { args: { size: 'lg', defaultValue: 'p03' } };
/** The list open: every option, a second line each, the chosen one checked, a disabled one. */
export const Open: Story = { args: { defaultValue: 'p02', defaultOpen: true } };
/** Inside a Dialog: the list portals into the dialog, so its focus trap and outside clicks include it; Esc closes the list, not the dialog. */
export const InDialog: Story = {
  tags: ['modal-open', '!autodocs'],
  render: (args) => (
    <Dialog title="Reassign record" defaultOpen footer={<Button>Reassign</Button>}>
      <Combobox {...args} defaultOpen />
    </Dialog>
  ),
};

/** `selection="multiple"`: several values, each a removable chip; the list stays open while you pick (was MultiSelect). */
export const MultipleEmpty: Story = { args: { selection: 'multiple', label: 'Events', options: EVENTS, placeholder: 'Any event' } };
/** Chosen values as removable chips, in the order they were chosen. */
export const MultipleWithValues: Story = {
  args: { selection: 'multiple', label: 'Events', options: EVENTS, placeholder: 'Any event', defaultValue: ['member.role_changed', 'member.removed'] },
};
/** Many values wrap onto another line; the field grows. */
export const MultipleWrapping: Story = {
  args: { selection: 'multiple', label: 'Events', options: EVENTS, placeholder: 'Any event', defaultValue: EVENTS.map((e) => e.value) },
};
export const MultipleWithError: Story = {
  args: { selection: 'multiple', label: 'Events', options: EVENTS, error: 'Choose at least one event.', required: true },
};
export const MultipleDisabled: Story = {
  args: { selection: 'multiple', label: 'Events', options: EVENTS, defaultValue: ['record.archived'], disabled: true },
};
/** Open: React Aria hides everything but the input and the list from assistive technology while the list is open, chips included, so axe's aria-hidden-focus is relaxed here (modal-open). */
export const MultipleOpen: Story = {
  tags: ['modal-open', '!autodocs'],
  args: { selection: 'multiple', label: 'Events', options: EVENTS, defaultValue: ['member.role_changed'], defaultOpen: true },
};
