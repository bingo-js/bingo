---
'bingo': minor
'bingo-testers': minor
---

Options whose schemas have Zod transforms, such as one that turns a string into an object, now work with CLI flags, prompts, config files, `prepareOptions()`, and `testOptions()`. Values provided by users are run through their option's schema, so `prepare()` and `produce()` receive the transformed values their types describe. `createConfig()`, `prepareOptions()`, and `testOptions()` take in the types from before transforms, and throw an error for values that don't match their schema.
