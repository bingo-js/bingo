---
'bingo': patch
---

Template CLIs no longer prompt when there's no terminal, such as in CI or when answers are piped in. Options with defaults now use them, and any missing required options or an unusable `--directory` are now an error with exit code 1. Previously, the CLI could hang, or stop without saying what was missing.
