---
'bingo-stratum': patch
---

`createConfig()` now converts its `preset` option to kebab-case, such as `'My Preset'` to `'my-preset'`, because config file options are now checked against their schemas. Pass the kebab-case name when giving a `preset` directly to `prepareOptions()` or `testOptions()`.
