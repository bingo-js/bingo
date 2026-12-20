---
'bingo': patch
---

CLI flags for `z.enum()` and `z.number()` options now take their value (`--kind web`, `--port 3000`), numbers are provided to templates as numbers, and provided flag values are checked against their option's schema, with an error and non-zero exit code if one isn't allowed. `--flag=true` and `--flag=false` now set `z.boolean()` options, and templates with options such as `z.literal(1)` no longer crash.
