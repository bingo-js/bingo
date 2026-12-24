---
'bingo-stratum': patch
---

`createConfig()` now converts `preset` names to the same format as `--preset`, such as `"Common Stuff"` to `"common-stuff"`, so that they pass Bingo's new validation of config file options.
