---
'bingo-fs': patch
---

The `isFile()` type guard now narrows entries to `CreatedFileEntry`, so TypeScript no longer treats directories as files.
