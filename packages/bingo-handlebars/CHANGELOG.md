# bingo-handlebars

## 0.5.2

### Patch Changes

- [#934](https://github.com/bingo-js/bingo/pull/934) [`c1f8202`](https://github.com/bingo-js/bingo/commit/c1f82028d360467a41ebfcc7967a0d61063474eb) Thanks [@michaelfaith](https://github.com/michaelfaith)! - The return type of `handlebarsDirectory()` is now `CreatedDirectory`, matching what it generates. If you suppressed the old type error with `// @ts-expect-error`, you can remove that comment.
- Updated dependencies [[`c1f8202`](https://github.com/bingo-js/bingo/commit/c1f82028d360467a41ebfcc7967a0d61063474eb)]:
  - bingo-fs@0.9.1

## 0.5.1

### Patch Changes

- [#765](https://github.com/bingo-js/bingo/pull/765) [`bea251f`](https://github.com/bingo-js/bingo/commit/bea251f7eba8c06897d7c2c21d5aebb14c1408e0) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Properly export `handlebarsDirectory` and `handlebarsFile` functions.

## 0.5.0

### Minor Changes

- [#605](https://github.com/bingo-js/bingo/pull/605) [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bundle all package entrypoints. The package no longer includes files for every internal module.

### Patch Changes

- Updated dependencies [[`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf)]:
  - bingo-fs@0.9.0

## 0.4.0

### Minor Changes

- [#552](https://github.com/bingo-js/bingo/pull/552) [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped Node support to `^22.22.2 || ^24.15.0 || >=26.0.0`. Namely, this just means a slightly higher minimum for v22.

### Patch Changes

- [#544](https://github.com/bingo-js/bingo/pull/544) [`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated attribution for all packages to include both maintainers.
- Updated dependencies [[`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54), [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470)]:
  - bingo-fs@0.8.0

## 0.3.0

### Minor Changes

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added `exports` conditions to the package to establish a strict public API.
In addition to the primary entry point, the `package.json` is also exported.

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated supported versions of node to `^22.15.0 || ^24.15.0 || >=26.0.0`, removing support for EoL versions.

### Patch Changes

- [#509](https://github.com/bingo-js/bingo/pull/509) [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Declared `sideEffects: false` to the package.json.
- Updated dependencies [[`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3), [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3), [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5)]:
  - bingo-fs@0.7.0

## 0.2.2

### Patch Changes

- [#482](https://github.com/bingo-js/bingo/pull/482) [`17d11df`](https://github.com/bingo-js/bingo/commit/17d11dfccf04c0420cb203dd1e717461d289f7e2) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Update `handlebars` to resolve vulnerability.

## 0.2.1

### Patch Changes

- Updated dependencies [[`e0bd07b`](https://github.com/bingo-js/bingo/commit/e0bd07b3b41ac0c5e02c6d3f2d4116003e3800fb)]:
  - bingo-fs@0.6.0

## 0.2.0

### Minor Changes

- [#402](https://github.com/bingo-js/bingo/pull/402) [`d1592dc`](https://github.com/bingo-js/bingo/commit/d1592dca2a356e6e7d3a1faf96eb620c94846645) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Simplified Handlebars-generated files from arrays to strings when they carry no metadata.
