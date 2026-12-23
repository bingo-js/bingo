---
'bingo': patch
---

Setup mode now accepts a `--directory` that already exists if it's empty, so you can run the same command again after cancelling or fixing an error. The default `--repository` is now the directory's name rather than its full path, such as `my-app` for `--directory path/to/my-app`.
