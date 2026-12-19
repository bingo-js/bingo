---
'bingo': patch
---

Fixed transition mode deleting files from the current directory instead of the `--directory` when clearing a repository cloned from a template, and made it stop with an error if deleting those files fails.
