---
'bingo': patch
---

`--remote` now works when Git's `init.defaultBranch` isn't `main`, by always naming the branch of new local repositories `main`. In an existing repository with a different branch checked out, it now stops with an error before creating a GitHub repository. If local files can't be pushed to GitHub, the CLI now reports an error instead of finishing as if it had succeeded.
