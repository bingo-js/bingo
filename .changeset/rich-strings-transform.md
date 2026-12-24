---
'bingo': minor
'bingo-testers': minor
---

Options whose schemas have Zod transforms, such as one that turns a string into an object, now work with CLI flags, prompts, config files, `prepareOptions()`, and `testOptions()`. Values provided by users are run through their option's schema, so `prepare()` and `produce()` receive the transformed values their types describe.

- Values that don't match their option's schema are now an error in config files, `prepareOptions()`, and `testOptions()`.
- `createConfig()`, `prepareOptions()`, and `testOptions()` now take in types from before transforms. They're available as a new `ProvidedOptions` type.
