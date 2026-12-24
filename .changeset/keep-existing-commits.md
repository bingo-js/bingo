---
'bingo': patch
---

Transition mode no longer rewrites commits you've made. With `--remote`, commits and tags already in the local repository are kept, and changes from the template are pushed as a new commit after them. In a repository made from the template, only GitHub's own `Initial commit` is replaced, and commits that are only on `origin` are no longer overwritten.
