# 0001: Checkbox, Switch, HoverCard and Popover stay separate

**Question.** Several pairs share most of their props: Checkbox and Switch (12 props, 7 shared), HoverCard and Popover (7 each, 5 shared). Would one component with a variant be simpler?

**Answer.** No. In each pair the behaviour or the accessibility contract differs, and a variant would hide that difference behind a prop.

- **Checkbox vs Switch.** A checkbox answers a question and is submitted with a form. A switch sets a setting that takes effect at once, with `role="switch"`. The Switch docs say to use Checkbox for form answers.
- **HoverCard vs Popover.** A HoverCard is supplementary: it opens on hover and focus, never on touch, and screen readers never reach its content. A Popover opens on click, takes focus, and holds controls. One component cannot honour both contracts.

**What would change it.** A consumer needing a checkbox-shaped switch with a different ARIA role would be a new variant with its own story, not a merge.
