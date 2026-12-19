# bingo-stratum-testers

## 0.9.1

### Patch Changes

- Updated dependencies [[`60b1b9f`](https://github.com/bingo-js/bingo/commit/60b1b9fbacef46b5a6180c34f092d6937dd539b4)]:
  - bingo@0.18.0
  - bingo-stratum@0.12.3

## 0.9.0

### Minor Changes

- [#605](https://github.com/bingo-js/bingo/pull/605) [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bundle all package entrypoints. The package no longer includes files for every internal module.

### Patch Changes

- Updated dependencies [[`8f3cf46`](https://github.com/bingo-js/bingo/commit/8f3cf460beb177a38413878ebc71aebc4bb8f5f8), [`cc5fdd6`](https://github.com/bingo-js/bingo/commit/cc5fdd6e2bdd92315f590862352edb94ca6400b8), [`dfdd5bf`](https://github.com/bingo-js/bingo/commit/dfdd5bfcf9abc90eb79e0d9ce0935f41f80beed4), [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf), [`b8b8de6`](https://github.com/bingo-js/bingo/commit/b8b8de6a5ef9335859cdd33f762cce9514ec2559), [`6d327ce`](https://github.com/bingo-js/bingo/commit/6d327cee30e30258ac52580c1d5e3800dee6ee93)]:
  - bingo@0.17.0
  - bingo-systems@0.10.0
  - bingo-fs@0.9.0
  - bingo-stratum@0.12.0

## 0.8.0

### Minor Changes

- [#552](https://github.com/bingo-js/bingo/pull/552) [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped Node support to `^22.22.2 || ^24.15.0 || >=26.0.0`. Namely, this just means a slightly higher minimum for v22.

### Patch Changes

- [#544](https://github.com/bingo-js/bingo/pull/544) [`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated attribution for all packages to include both maintainers.
- Updated dependencies [[`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54), [`41f0dbe`](https://github.com/bingo-js/bingo/commit/41f0dbe2d45509e82bf9569bd815df4d9174414d), [`f256818`](https://github.com/bingo-js/bingo/commit/f25681821ac79bccf85a71322cd644b995b9ea81), [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470)]:
  - bingo@0.16.0
  - bingo-fs@0.8.0
  - bingo-stratum@0.11.0
  - bingo-systems@0.9.0

## 0.7.0

### Minor Changes

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added `exports` conditions to the package to establish a strict public API.
In addition to the primary entry point, the `package.json` is also exported.

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated supported versions of node to `^22.15.0 || ^24.15.0 || >=26.0.0`, removing support for EoL versions.

### Patch Changes

- [#509](https://github.com/bingo-js/bingo/pull/509) [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Declared `sideEffects: false` to the package.json.
- Updated dependencies [[`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3), [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3), [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5)]:
  - bingo@0.15.0
  - bingo-fs@0.7.0
  - bingo-stratum@0.10.0
  - bingo-systems@0.8.0

## 0.6.1

### Patch Changes

- Updated dependencies [[`9a98512`](https://github.com/bingo-js/bingo/commit/9a98512c30b41c289c450cc5a140f477d08007aa), [`471336b`](https://github.com/bingo-js/bingo/commit/471336be2234f8569c0b7ad0cadebb9f5fc388cd)]:
  - bingo-stratum@0.9.1
  - bingo@0.14.0

## 0.6.0

### Minor Changes

- [#472](https://github.com/bingo-js/bingo/pull/472) [`bb00c04`](https://github.com/bingo-js/bingo/commit/bb00c0462ba8fd853c0dabec15549a5e1655dc9f) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Break up the `addons` api into `props` and `extensions`.
The `addons` name was being applied to two different concepts:
  1. Extending a template by passing parameters to a block from the template
  2. Defining the parameters that blocks can take in

  Now, `extensions` is the name for concept 1, and `props` is the name for concept 2.
  This helps disambiguate the name and provide users more clarity for each purpose.

### Patch Changes

- Updated dependencies [[`bb00c04`](https://github.com/bingo-js/bingo/commit/bb00c0462ba8fd853c0dabec15549a5e1655dc9f)]:
  - bingo-stratum@0.9.0

## 0.5.15

### Patch Changes

- Updated dependencies [[`e9e9df3`](https://github.com/bingo-js/bingo/commit/e9e9df304fb35df322caca843a10d388e3854d3c)]:
  - bingo-stratum@0.8.0

## 0.5.14

### Patch Changes

- Updated dependencies [[`e0bd07b`](https://github.com/bingo-js/bingo/commit/e0bd07b3b41ac0c5e02c6d3f2d4116003e3800fb)]:
  - bingo@0.13.0
  - bingo-fs@0.6.0
  - bingo-stratum@0.7.0
  - bingo-systems@0.7.0

## 0.5.13

### Patch Changes

- Updated dependencies [[`5fa9461`](https://github.com/bingo-js/bingo/commit/5fa946151c5900198f428d7c4519bdb7fcc95fb1), [`d731ecd`](https://github.com/bingo-js/bingo/commit/d731ecda765d6872c448729f267f95bb81affb30)]:
  - bingo@0.12.0
  - bingo-stratum@0.6.2

## 0.5.12

### Patch Changes

- Updated dependencies [[`0a22be3`](https://github.com/bingo-js/bingo/commit/0a22be318ad53c3c020e3413c95cd1b2bab6b8da), [`345b031`](https://github.com/bingo-js/bingo/commit/345b031ba7c7be00fabf20b427591e5fffa71ca8), [`f427fdd`](https://github.com/bingo-js/bingo/commit/f427fdd9af4e8ca5f2da8dde46f22eb4ec14b99b), [`b2e1d53`](https://github.com/bingo-js/bingo/commit/b2e1d536671d60771228ffd1ce08d23a3495cf53), [`9863355`](https://github.com/bingo-js/bingo/commit/98633551b7c7cb9a682c380f575459d40acfc701), [`09fa877`](https://github.com/bingo-js/bingo/commit/09fa87762385860aa9b6c2b91fa3653cc75504a1)]:
  - bingo-stratum@0.6.0
  - bingo@0.11.0
  - bingo-systems@0.6.0

## 0.5.11

### Patch Changes

- Updated dependencies [[`28d9563`](https://github.com/bingo-js/bingo/commit/28d9563a81be519d5b9edbda379975be466aa2df), [`d91c0f8`](https://github.com/bingo-js/bingo/commit/d91c0f8720e121d3c3a0715c1ce339dfb2900bb3), [`22dc359`](https://github.com/bingo-js/bingo/commit/22dc3590c2faab17af449ae83a18ee33595d5c17), [`d1592dc`](https://github.com/bingo-js/bingo/commit/d1592dca2a356e6e7d3a1faf96eb620c94846645)]:
  - bingo@0.10.0
  - bingo-stratum@0.5.14
