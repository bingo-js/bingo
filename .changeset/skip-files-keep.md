---
'bingo': patch
---

`--skip-files` now stops transition mode from clearing existing files and Git tags, and from amending and force-pushing the last commit unless `--remote` is also provided.
