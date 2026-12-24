---
'bingo': patch
---

If Git fails to commit a template's changes, such as from a failing hook, transition mode and `--remote` now show the error and exit with a non-zero code instead of pushing the previous commit.
