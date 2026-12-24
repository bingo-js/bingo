---
'bingo': patch
---

Transition mode no longer clears files, deletes Git tags, amends the last commit, or force-pushes when run in a subdirectory of the template's own repository. Subdirectories and linked worktrees are now always updated in place.

A new `--skip-clear` flag does the same at the root of a repository.

Transition mode's suggested commands for running again now include `--mode transition` and the `--directory` if it isn't the current directory, so that they don't run in a different one.
