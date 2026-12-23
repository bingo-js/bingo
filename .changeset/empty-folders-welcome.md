---
'bingo': patch
---

Setup mode now accepts a `--directory` that already exists if it's empty. If setup is cancelled or fails and the directory is still empty, you can now run the same command again. Setup mode's default `--repository` is also now the directory's name rather than its full path, such as `my-app` for `--directory path/to/my-app`.
