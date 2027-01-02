---
'bingo': minor
'bingo-testers': minor
---

Options can now use Zod transforms, such as to turn a string into an object.

Values that don't match their option's schema are now an error in config files, `prepareOptions()`, and `testOptions()`.
