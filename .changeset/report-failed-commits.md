---
'bingo': patch
---

Transition mode now shows Git's error and exits with a non-zero code if the final `git add` or `git commit` fails, such as from a failing hook, instead of pushing the previous commit and finishing as if it had succeeded. Setup mode does the same when there's a remote repository to push to.
