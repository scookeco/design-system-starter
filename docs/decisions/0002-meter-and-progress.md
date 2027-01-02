# 0002: Meter and Progress stay separate

**Question.** Progress has no prop Meter lacks. Why not one component?

**Answer.** They measure different things, and the docs say which to reach for: Progress is work done, with a known end ("Step 2 of 4"); Meter is usage against a limit ("42 of 50 seats"), with thresholds and status words. A merge would mean a `mode` prop that changes the meaning of `value`.

**What would change it.** A consumer that needs both on one screen is still served by two components.
