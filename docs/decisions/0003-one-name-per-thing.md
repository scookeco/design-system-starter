# 0003: Deprecated aliases last one release, then go

**Rule.** When a component absorbs another (Drawer into Dialog, MultiSelect into Combobox, DateRangePicker into DatePicker), the old name stays as a deprecated alias for one release. The next release removes it, with its usage-doc mentions.

**Why.** A name that exists twice is a second place to learn and a second place to drift. One release is long enough for portals to move.

**Applied.** The three aliases were removed in #96, the release after they were added.
