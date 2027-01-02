---
'bingo': patch
---

The suggested command for running again after an error now keeps the values of Bingo flags passed with a space, such as `--mode transition` or `--owner me`. Transition mode also now uses the values of `--owner` and `--repository` when they're passed that way with `--remote`, even if the template doesn't define options for them.
