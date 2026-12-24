---
'bingo': minor
---

Added a `resolveOptions` API that takes a template and CLI args, and returns either settings for `runTemplate` or a list of missing and invalid options. It finds the same values that the template's CLI would, but never prompts or writes to disk.

Template CLIs now also validate option values from config files and `prepare()`, instead of only from flags. Invalid values in a config file are an error. Invalid values from `prepare()` are logged as a warning, then prompted for unless they're optional.
