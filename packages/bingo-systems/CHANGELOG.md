# bingo-systems

## 0.10.2

### Patch Changes

- [#768](https://github.com/bingo-js/bingo/pull/768) [`2ebe826`](https://github.com/bingo-js/bingo/commit/2ebe82632a8b1c42476af17e1530824ebcee2d21) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Export new `GitHubFetcher` and `GitHubRequestError` symbols representing `Octokit` and `RequestError` from `octokit` that are used by `SystemFetchers`

## 0.10.1

### Patch Changes

- [#675](https://github.com/bingo-js/bingo/pull/675) [`1fc3157`](https://github.com/bingo-js/bingo/commit/1fc31575653fb781e65aac8dac35a2cca36abf64) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Export explicit return type for a `SystemRunner` function as `SystemRunnerResult`.

## 0.10.0

### Minor Changes

- [#605](https://github.com/bingo-js/bingo/pull/605) [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bundle all package entrypoints. The package no longer includes files for every internal module.

### Patch Changes

- [#630](https://github.com/bingo-js/bingo/pull/630) [`dfdd5bf`](https://github.com/bingo-js/bingo/commit/dfdd5bfcf9abc90eb79e0d9ce0935f41f80beed4) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Set explicit return type for `createWritingFileSystem` to be `WritingFileSystem`.
- Updated dependencies [[`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf)]:
  - bingo-fs@0.9.0

## 0.9.1

### Patch Changes

- [#594](https://github.com/bingo-js/bingo/pull/594) [`67e369d`](https://github.com/bingo-js/bingo/commit/67e369d1eeb1b04a4b5052e08631b401ba41c8b1) Thanks [@klnmurthi12345](https://github.com/klnmurthi12345)! - Use octal `0o755` file mode for executable files instead of hex `0x755`.

## 0.9.0

### Minor Changes

- [#552](https://github.com/bingo-js/bingo/pull/552) [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped Node support to `^22.22.2 || ^24.15.0 || >=26.0.0`. Namely, this just means a slightly higher minimum for v22.

### Patch Changes

- [#544](https://github.com/bingo-js/bingo/pull/544) [`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated attribution for all packages to include both maintainers.

- [#551](https://github.com/bingo-js/bingo/pull/551) [`f256818`](https://github.com/bingo-js/bingo/commit/f25681821ac79bccf85a71322cd644b995b9ea81) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped multiple dependencies.
- Updated dependencies [[`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54), [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470)]:
  - bingo-fs@0.8.0

## 0.8.0

### Minor Changes

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added `exports` conditions to the package to establish a strict public API.
In addition to the primary entry point, the `package.json` is also exported.

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated supported versions of node to `^22.15.0 || ^24.15.0 || >=26.0.0`, removing support for EoL versions.

### Patch Changes

- [#509](https://github.com/bingo-js/bingo/pull/509) [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Declared `sideEffects: false` to the package.json.
- Updated dependencies [[`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3), [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3), [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5)]:
  - bingo-fs@0.7.0

## 0.7.0

### Minor Changes

- [#450](https://github.com/bingo-js/bingo/pull/450) [`e0bd07b`](https://github.com/bingo-js/bingo/commit/e0bd07b3b41ac0c5e02c6d3f2d4116003e3800fb) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Added `previously` file metadata: paths that earlier versions of a file were created at, which Stratum's inference treats as the file and which are removed after the file is written

### Patch Changes

- Updated dependencies [[`e0bd07b`](https://github.com/bingo-js/bingo/commit/e0bd07b3b41ac0c5e02c6d3f2d4116003e3800fb)]:
  - bingo-fs@0.6.0

## 0.6.0

### Minor Changes

- [#410](https://github.com/bingo-js/bingo/pull/410) [`345b031`](https://github.com/bingo-js/bingo/commit/345b031ba7c7be00fabf20b427591e5fffa71ca8) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Logged script outputs with their colors.

- [#408](https://github.com/bingo-js/bingo/pull/408) [`09fa877`](https://github.com/bingo-js/bingo/commit/09fa87762385860aa9b6c2b91fa3653cc75504a1) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Added a `glob` function to `ReadingFileSystem`.
This raises the minimum supported Node.js version to 22.
