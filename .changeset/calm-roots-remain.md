---
'bingo': patch
---

Transition mode no longer clears files, deletes Git tags, amends the last commit, or force-pushes when run in a subdirectory of the template's own repository. Subdirectories and linked worktrees are now always updated in place.

A new `--skip-clear` flag does the same at the root of a repository, though `--remote` still amends and force-pushes the last commit.

When transition mode is run with a `--directory` other than the current one, its suggested commands for running again now include that directory and `--mode transition`.
