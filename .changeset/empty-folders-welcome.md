---
'bingo': patch
---

Setup mode now accepts a `--directory` that already exists if it's empty. If setup is cancelled or fails before writing any files, you can now run the same command again. The default `--repository` is now the directory's name rather than its full path, such as `my-app` for `--directory path/to/my-app`.
