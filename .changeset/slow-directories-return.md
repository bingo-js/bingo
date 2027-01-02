---
'bingo-handlebars': patch
---

The return type of `handlebarsDirectory()` is now `CreatedDirectory`, matching what it generates. If you suppressed the old type error with `// @ts-expect-error`, you can remove that comment.
