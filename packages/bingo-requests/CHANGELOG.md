# bingo-requests

## 0.8.1

### Patch Changes

- [#829](https://github.com/bingo-js/bingo/pull/829) [`d13ab1e`](https://github.com/bingo-js/bingo/commit/d13ab1e07ed4348246d7684d2c527e64b5315e7f) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - You can now specify an `onFailSuggestion` for any `requests` that you define. If a request fails and has an `onFailSuggestion`, that suggestion will be added to the rest of the `suggestions` resulting from the Creation run, instead of the error being logged.

## 0.8.0

### Minor Changes

- [#605](https://github.com/bingo-js/bingo/pull/605) [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bundle all package entrypoints. The package no longer includes files for every internal module.

## 0.7.1

### Patch Changes

- [#561](https://github.com/bingo-js/bingo/pull/561) [`75f9c35`](https://github.com/bingo-js/bingo/commit/75f9c35c86100d100121254a1ad25152144bbe57) Thanks [@michaelfaith](https://github.com/michaelfaith)! - **Deps:** Update `@octokit/types` to v18.

## 0.7.0

### Minor Changes

- [#552](https://github.com/bingo-js/bingo/pull/552) [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped Node support to `^22.22.2 || ^24.15.0 || >=26.0.0`. Namely, this just means a slightly higher minimum for v22.

### Patch Changes

- [#544](https://github.com/bingo-js/bingo/pull/544) [`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated attribution for all packages to include both maintainers.

## 0.6.0

### Minor Changes

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added `exports` conditions to the package to establish a strict public API.
In addition to the primary entry point, the `package.json` is also exported.

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated supported versions of node to `^22.15.0 || ^24.15.0 || >=26.0.0`, removing support for EoL versions.

### Patch Changes

- [#509](https://github.com/bingo-js/bingo/pull/509) [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Declared `sideEffects: false` to the package.json.
