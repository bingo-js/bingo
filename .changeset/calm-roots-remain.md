---
'bingo': minor
---

Transition mode no longer clears files, deletes Git tags, amends the last commit, or force-pushes when run in a subdirectory of the template's own repository. Subdirectories, linked worktrees, and submodules are now always updated in place.

A new `--skip-clear` flag does the same at the root of a repository.
