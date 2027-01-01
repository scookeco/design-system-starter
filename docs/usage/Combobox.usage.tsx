import { Combobox, MultiSelect, Select, Stack } from '../../src/index';
import type { UsageDoc } from './types';

const PEOPLE = [
  { value: 'p01', label: 'Sam Rivera', description: 'sam.rivera@example.com' },
  { value: 'p02', label: 'Priya Natarajan', description: 'priya.natarajan@example.com' },
  { value: 'p03', label: 'Jo Okafor', description: 'jo.okafor@example.com' },
];

const EVENTS = [
  { value: 'member.invited', label: 'Member invited' },
  { value: 'member.role_changed', label: 'Role changed' },
  { value: 'member.removed', label: 'Member removed' },
  { value: 'record.archived', label: 'Record archived' },
];

export const usage: UsageDoc = {
  covers: [Combobox, MultiSelect],
  whenToUse: [
    'Choosing one value from a list too long to scan (people, accounts, countries): type to narrow it.',
    'A filter that picks one actor or one owner.',
    'Choosing several values from a longer list (event types in a filter, tags, teams): `selection="multiple"`, the chosen values stay visible as removable chips while more are added.',
  ],
  whenNotToUse: [
    { situation: 'A short, fixed list (about 5–15 options)', instead: '`Select`' },
    { situation: 'A handful of options that fit on screen, several to choose', instead: 'a group of `Checkbox`es' },
    { situation: 'Free text with suggestions, or jumping around the app', instead: '`SearchField`, or the `CommandPalette`' },
  ],
  do: {
    caption: 'A long list with a second line that tells similar names apart; with `selection="multiple"`, chosen values as chips, each with its own remove button.',
    render: () => (
      <Stack gap="sm">
        <Combobox label="Owner" options={PEOPLE} defaultValue="p02" />
        <Combobox selection="multiple" label="Events" options={EVENTS} defaultValue={['member.role_changed']} />
      </Stack>
    ),
  },
  dont: {
    caption: 'Three options behind typing: a Select (or radios) shows them at once.',
    render: () => (
      <Select
        label="Plan"
        options={[
          { value: 'free', label: 'Free' },
          { value: 'team', label: 'Team' },
          { value: 'enterprise', label: 'Enterprise' },
        ]}
      />
    ),
  },
  accessibility: [
    'React Aria’s combobox pattern: the input keeps focus, ↑ ↓ move through the list (announced), ↵ chooses, Esc closes; the button opens the list for pointer users.',
    'Label, description and error are wired by React Aria’s slots and laid out like every other field.',
    'Inside a Dialog the list portals into the dialog and Esc closes only the list.',
    'Typing matches with a locale-aware “contains”, so accents and case don’t get in the way.',
    'With `selection="multiple"` the options announce whether they’re selected and the list stays open while you choose. Each chip’s remove button is named after its value (`removeLabel`); removing one returns focus to the input.',
    '`MultiSelect` is the same as `<Combobox selection="multiple" />`, kept for one release.',
  ],
};
