---
'bingo': patch
---

Transition mode now refuses to clear a repository that has ignored files, such as `.env`, and lists them instead of deleting them. Anything inside `node_modules` folders and `.DS_Store` files are still deleted.
