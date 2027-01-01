import { DatePicker, DateRangePicker, TextField } from '../../src/index';
import type { UsageDoc } from './types';

export const usage: UsageDoc = {
  covers: [DatePicker, DateRangePicker],
  whenToUse: [
    'A calendar date: a renewal, a due date, a birthday. Typed in the reader’s own order, or picked.',
    'A range of days: a report period, an audit log’s date filter, a leave request. Use `mode="range"`: one field, one calendar, the two ends can’t be chosen out of order.',
    'Values that are ISO calendar dates (“2026-09-25”), which is how the app passes them; a range is `{ start, end }` of those.',
  ],
  whenNotToUse: [
    { situation: 'A preset period (last 7, 30, 90 days)', instead: '`SegmentedControl` or `Select`, with a custom range as an option' },
    { situation: 'A moment in time (with an hour)', instead: 'a date and a time, stored as an instant; show it with `useFormat().dateTime`' },
    { situation: 'Showing a date', instead: '`useFormat().date(iso)`' },
  ],
  do: {
    caption: 'Segments in the reader’s locale order (LocaleProvider), with the earliest allowed date set.',
    render: () => <DatePicker label="Renews on" defaultValue="2026-10-14" min="2026-09-25" />,
  },
  dont: {
    caption: 'A free-text date: ambiguous (is 03/04 March or April?) and parsed by hand.',
    render: () => <TextField label="Renews on" placeholder="MM/DD/YYYY" />,
  },
  accessibility: [
    'Each segment (day, month, year) is a spin button: type digits or use ↑ ↓; the calendar button opens a grid navigable with the arrow keys, Page Up/Down for months.',
    'The locale comes from LocaleProvider, the same one `useFormat()` uses, so typed and displayed dates agree; the calendar opens on today in the provider’s time zone.',
    'Inside a Dialog the calendar portals into it and Esc closes only the calendar.',
    'A range has two named ends (start and end) and one calendar that marks both ends and the days between. Values are calendar dates: to filter instants, convert the range to the start of the first day and the end of the last in the reader’s time zone (as the audit log does), never UTC midnight.',
    '`DateRangePicker` is the same as `<DatePicker mode="range">`, kept for one release.',
  ],
};
