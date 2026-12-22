# Scenarios

One block per stress or acceptance case. Every field is filled before a row is released: an empty field blocks it.
Status: UNRUN · ROUND n OF 3 · EXECUTED · WAITING · NOT CONVERGING · RULED. Run statuses are copied from §7; RULED comes from §8.
`EXECUTED` means the row failed before the fix and passes now, with both runs shown.

<!-- Copy this block per row:

### S-01 · <name>
- status: UNRUN
- invariants: I-..
- failing side: <fails on main, or a named mutation probe>
- break: <how the stress is produced>
- target: local | preview
- reach route: verify skill -> <route a real user takes>
- widths and languages: <...>
- numbers: <measure at start, threshold, end of range>
- pins: <old values grepped in tests>

-->
