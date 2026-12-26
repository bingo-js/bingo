---
'bingo': patch
---

If a template doesn't infer a `repository` option itself, setup mode's default `--repository` is now the directory's name rather than its path as given, such as `my-app` for `--directory path/to/my-app`.
