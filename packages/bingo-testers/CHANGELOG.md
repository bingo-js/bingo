# bingo-testers

## 0.12.1

### Patch Changes

- [#922](https://github.com/bingo-js/bingo/pull/922) [`e2bf831`](https://github.com/bingo-js/bingo/commit/e2bf83147775fce4d8be1891c65a6d999345badc) Thanks [@michaelfaith](https://github.com/michaelfaith)! - `runTemplate`, `produceTemplate`, and `testTemplate` no longer require settings for templates without required options. `options` now defaults to an empty object.
- Updated dependencies [[`2537640`](https://github.com/bingo-js/bingo/commit/2537640c2a3d82afbf87a95bf6c73813027b3073), [`e6152a2`](https://github.com/bingo-js/bingo/commit/e6152a250068c1897462dee2c6424f63dc7d2f50), [`86b937c`](https://github.com/bingo-js/bingo/commit/86b937ca3f68d73f6858b5a2d10b7f993ce6fad7), [`55c60e5`](https://github.com/bingo-js/bingo/commit/55c60e5dcc8ca1eed7329e31759019928ed61320), [`e2bf831`](https://github.com/bingo-js/bingo/commit/e2bf83147775fce4d8be1891c65a6d999345badc), [`6a5223a`](https://github.com/bingo-js/bingo/commit/6a5223a2a2a1bc13c5459a093ac9f58c40a11343), [`7e57f87`](https://github.com/bingo-js/bingo/commit/7e57f8791cabe6fc8008d0ab543371dbcfb8583d)]:
  - bingo@0.18.3

## 0.12.0

### Minor Changes

- [#787](https://github.com/bingo-js/bingo/pull/787) [`60b1b9f`](https://github.com/bingo-js/bingo/commit/60b1b9fbacef46b5a6180c34f092d6937dd539b4) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Input "Args" are now referred to as "Props". `testInput` now expects a `props` value for the input context in place of `args`,
  
  ```diff
  it('forwards props to the input', () => {
  - const actual = testInput(inputDoubler, { args: { value: 2 } });
  + const actual = testInput(inputDoubler, { props: { value: 2 } });
  
    expect(actual).toEqual(4);
  });
  ```

### Patch Changes

- Updated dependencies [[`60b1b9f`](https://github.com/bingo-js/bingo/commit/60b1b9fbacef46b5a6180c34f092d6937dd539b4)]:
  - bingo@0.18.0

## 0.11.0

### Minor Changes

- [#605](https://github.com/bingo-js/bingo/pull/605) [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bundle all package entrypoints. The package no longer includes files for every internal module.

### Patch Changes

- [#657](https://github.com/bingo-js/bingo/pull/657) [`5acd418`](https://github.com/bingo-js/bingo/commit/5acd4186dd13ff69e621a8b910932a4d66b11eed) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added explicit return type for `testOptions` and exported it as `TestOptions`.
- Updated dependencies [[`8f3cf46`](https://github.com/bingo-js/bingo/commit/8f3cf460beb177a38413878ebc71aebc4bb8f5f8), [`cc5fdd6`](https://github.com/bingo-js/bingo/commit/cc5fdd6e2bdd92315f590862352edb94ca6400b8), [`dfdd5bf`](https://github.com/bingo-js/bingo/commit/dfdd5bfcf9abc90eb79e0d9ce0935f41f80beed4), [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf), [`6d327ce`](https://github.com/bingo-js/bingo/commit/6d327cee30e30258ac52580c1d5e3800dee6ee93)]:
  - bingo@0.17.0
  - bingo-systems@0.10.0
  - bingo-fs@0.9.0

## 0.10.0

### Minor Changes

- [#552](https://github.com/bingo-js/bingo/pull/552) [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped Node support to `^22.22.2 || ^24.15.0 || >=26.0.0`. Namely, this just means a slightly higher minimum for v22.

### Patch Changes

- [#544](https://github.com/bingo-js/bingo/pull/544) [`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated attribution for all packages to include both maintainers.

- [#551](https://github.com/bingo-js/bingo/pull/551) [`f256818`](https://github.com/bingo-js/bingo/commit/f25681821ac79bccf85a71322cd644b995b9ea81) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped multiple dependencies.
- Updated dependencies [[`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54), [`41f0dbe`](https://github.com/bingo-js/bingo/commit/41f0dbe2d45509e82bf9569bd815df4d9174414d), [`f256818`](https://github.com/bingo-js/bingo/commit/f25681821ac79bccf85a71322cd644b995b9ea81), [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470)]:
  - bingo@0.16.0
  - bingo-fs@0.8.0
  - bingo-systems@0.9.0

## 0.9.0

### Minor Changes

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added `exports` conditions to the package to establish a strict public API.
In addition to the primary entry point, the `package.json` is also exported.

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated supported versions of node to `^22.15.0 || ^24.15.0 || >=26.0.0`, removing support for EoL versions.

### Patch Changes

- [#509](https://github.com/bingo-js/bingo/pull/509) [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Declared `sideEffects: false` to the package.json.
- Updated dependencies [[`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3), [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3), [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5)]:
  - bingo@0.15.0
  - bingo-fs@0.7.0
  - bingo-systems@0.8.0

## 0.8.1

### Patch Changes

- Updated dependencies [[`471336b`](https://github.com/bingo-js/bingo/commit/471336be2234f8569c0b7ad0cadebb9f5fc388cd)]:
  - bingo@0.14.0

## 0.8.0

### Minor Changes

- [#461](https://github.com/bingo-js/bingo/pull/461) [`bd54017`](https://github.com/bingo-js/bingo/commit/bd54017b4816878daa38ad1996947213bb09fcc8) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Changed `diffCreatedDirectory` to async and added support for an async `processText` option.

## 0.7.0

### Minor Changes

- [#450](https://github.com/bingo-js/bingo/pull/450) [`e0bd07b`](https://github.com/bingo-js/bingo/commit/e0bd07b3b41ac0c5e02c6d3f2d4116003e3800fb) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Added `previously` file metadata: paths that earlier versions of a file were created at, which Stratum's inference treats as the file and which are removed after the file is written

### Patch Changes

- Updated dependencies [[`e0bd07b`](https://github.com/bingo-js/bingo/commit/e0bd07b3b41ac0c5e02c6d3f2d4116003e3800fb)]:
  - bingo@0.13.0
  - bingo-fs@0.6.0
  - bingo-systems@0.7.0

## 0.6.0

### Minor Changes

- [#435](https://github.com/bingo-js/bingo/pull/435) [`c4e4cc2`](https://github.com/bingo-js/bingo/commit/c4e4cc278c17c913c895972f5d5b46f3f45b9809) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - `diffCreatedDirectory` now returns file diffs in the colored, line-by-line format test runners print for failed string comparisons, highlighting the changed segments within lines.
`processText` is now an optional property of an options object instead of a required function argument.

- [#434](https://github.com/bingo-js/bingo/pull/434) [`d731ecd`](https://github.com/bingo-js/bingo/commit/d731ecda765d6872c448729f267f95bb81affb30) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Allowed `take`, `runInput`, and `testInput` to infer the result type of Inputs with a generic call signature from their args.

### Patch Changes

- Updated dependencies [[`5fa9461`](https://github.com/bingo-js/bingo/commit/5fa946151c5900198f428d7c4519bdb7fcc95fb1), [`d731ecd`](https://github.com/bingo-js/bingo/commit/d731ecda765d6872c448729f267f95bb81affb30)]:
  - bingo@0.12.0

## 0.5.11

### Patch Changes

- [#430](https://github.com/bingo-js/bingo/pull/430) [`bfa8306`](https://github.com/bingo-js/bingo/commit/bfa8306ffa76bfdb000c41de72cecf115c71d4bd) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - fixed `intake` reporting every file as not executable on Windows, which caused `diffCreatedDirectory` to report spurious `executable` diffs
- Updated dependencies [[`bfa8306`](https://github.com/bingo-js/bingo/commit/bfa8306ffa76bfdb000c41de72cecf115c71d4bd)]:
  - bingo-fs@0.5.7

## 0.5.10

### Patch Changes

- Updated dependencies [[`345b031`](https://github.com/bingo-js/bingo/commit/345b031ba7c7be00fabf20b427591e5fffa71ca8), [`9863355`](https://github.com/bingo-js/bingo/commit/98633551b7c7cb9a682c380f575459d40acfc701), [`09fa877`](https://github.com/bingo-js/bingo/commit/09fa87762385860aa9b6c2b91fa3653cc75504a1)]:
  - bingo@0.11.0
  - bingo-systems@0.6.0

## 0.5.9

### Patch Changes

- Updated dependencies [[`28d9563`](https://github.com/bingo-js/bingo/commit/28d9563a81be519d5b9edbda379975be466aa2df), [`d91c0f8`](https://github.com/bingo-js/bingo/commit/d91c0f8720e121d3c3a0715c1ce339dfb2900bb3), [`d1592dc`](https://github.com/bingo-js/bingo/commit/d1592dca2a356e6e7d3a1faf96eb620c94846645)]:
  - bingo@0.10.0
