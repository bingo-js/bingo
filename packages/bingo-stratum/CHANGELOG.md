# bingo-stratum

## 0.12.5

### Patch Changes

- [#913](https://github.com/bingo-js/bingo/pull/913) [`ee515eb`](https://github.com/bingo-js/bingo/commit/ee515eb23915790ca46f2345036a73fe1863d290) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added a `bingo-create-block` agent skill, which helps coding agents write and test Blocks. If you use pnpm 12.11 or later, run `pnpm approve` to link it into your repository.
- Updated dependencies [[`2537640`](https://github.com/bingo-js/bingo/commit/2537640c2a3d82afbf87a95bf6c73813027b3073), [`e6152a2`](https://github.com/bingo-js/bingo/commit/e6152a250068c1897462dee2c6424f63dc7d2f50), [`86b937c`](https://github.com/bingo-js/bingo/commit/86b937ca3f68d73f6858b5a2d10b7f993ce6fad7), [`55c60e5`](https://github.com/bingo-js/bingo/commit/55c60e5dcc8ca1eed7329e31759019928ed61320), [`e2bf831`](https://github.com/bingo-js/bingo/commit/e2bf83147775fce4d8be1891c65a6d999345badc), [`6a5223a`](https://github.com/bingo-js/bingo/commit/6a5223a2a2a1bc13c5459a093ac9f58c40a11343), [`7e57f87`](https://github.com/bingo-js/bingo/commit/7e57f8791cabe6fc8008d0ab543371dbcfb8583d)]:
  - bingo@0.18.3

## 0.12.4

### Patch Changes

- [#821](https://github.com/bingo-js/bingo/pull/821) [`fe8df28`](https://github.com/bingo-js/bingo/commit/fe8df285a960e004a84add6f26e425d69dbaf219) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Errors thrown by a Block's `intake` or `produce` now include the name of the Block. The original error is available as the `cause`.

- [#834](https://github.com/bingo-js/bingo/pull/834) [`f7cf7e8`](https://github.com/bingo-js/bingo/commit/f7cf7e8553322d8bc608853974036029e40b67cc) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - `runBlock` now returns the Block's creation, including suggestions from failed scripts.
- Updated dependencies [[`6558bbf`](https://github.com/bingo-js/bingo/commit/6558bbf92bd944dcb5b445b1d2f7eeb49cdb141d), [`d13ab1e`](https://github.com/bingo-js/bingo/commit/d13ab1e07ed4348246d7684d2c527e64b5315e7f), [`fe8df28`](https://github.com/bingo-js/bingo/commit/fe8df285a960e004a84add6f26e425d69dbaf219), [`6e27f78`](https://github.com/bingo-js/bingo/commit/6e27f788d60c5f4c52a2f6ccf3f9339cc677c24e), [`e8312bb`](https://github.com/bingo-js/bingo/commit/e8312bb62fae2b46268a674af53d11b2a86c21c0), [`7b5faa1`](https://github.com/bingo-js/bingo/commit/7b5faa158c0bd65e357ce783875bed7226c9b612)]:
  - bingo@0.18.2

## 0.12.3

### Patch Changes

- Updated dependencies [[`60b1b9f`](https://github.com/bingo-js/bingo/commit/60b1b9fbacef46b5a6180c34f092d6937dd539b4)]:
  - bingo@0.18.0

## 0.12.2

### Patch Changes

- [#765](https://github.com/bingo-js/bingo/pull/765) [`bea251f`](https://github.com/bingo-js/bingo/commit/bea251f7eba8c06897d7c2c21d5aebb14c1408e0) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Remove unused dependencies.
- Updated dependencies [[`2ebe826`](https://github.com/bingo-js/bingo/commit/2ebe82632a8b1c42476af17e1530824ebcee2d21)]:
  - bingo-systems@0.10.2

## 0.12.1

### Patch Changes

- [#711](https://github.com/bingo-js/bingo/pull/711) [`30aa9ae`](https://github.com/bingo-js/bingo/commit/30aa9aecf3ecb65f14b44c26785d7981afc4355d) Thanks [@michaelfaith](https://github.com/michaelfaith)! - You can now specify an `onFailSuggestion` for any `scripts` that you defined. If a script fails and has an `onFailSuggestion`, that suggestion will be added to the rest of the `suggestions` resulting from the Creation run. This is useful for providing fallback guidance to users if their environment doesn't support a particular script.

- [#711](https://github.com/bingo-js/bingo/pull/711) [`30aa9ae`](https://github.com/bingo-js/bingo/commit/30aa9aecf3ecb65f14b44c26785d7981afc4355d) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Running a Stratum template preset now properly passes `skips` settings to `runCreation`, allowing users to skip scripts, requests, or files.
- Updated dependencies [[`30aa9ae`](https://github.com/bingo-js/bingo/commit/30aa9aecf3ecb65f14b44c26785d7981afc4355d)]:
  - bingo@0.17.2

## 0.12.0

### Minor Changes

- [#605](https://github.com/bingo-js/bingo/pull/605) [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bundle all package entrypoints. The package no longer includes files for every internal module.

### Patch Changes

- [#638](https://github.com/bingo-js/bingo/pull/638) [`b8b8de6`](https://github.com/bingo-js/bingo/commit/b8b8de6a5ef9335859cdd33f762cce9514ec2559) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Fixed `mergePropsIfUpdated` mutating arrays in existing props when merging in new elements.
- Updated dependencies [[`8f3cf46`](https://github.com/bingo-js/bingo/commit/8f3cf460beb177a38413878ebc71aebc4bb8f5f8), [`cc5fdd6`](https://github.com/bingo-js/bingo/commit/cc5fdd6e2bdd92315f590862352edb94ca6400b8), [`dfdd5bf`](https://github.com/bingo-js/bingo/commit/dfdd5bfcf9abc90eb79e0d9ce0935f41f80beed4), [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf), [`6d327ce`](https://github.com/bingo-js/bingo/commit/6d327cee30e30258ac52580c1d5e3800dee6ee93)]:
  - bingo@0.17.0
  - bingo-systems@0.10.0
  - bingo-fs@0.9.0

## 0.11.1

### Patch Changes

- [#604](https://github.com/bingo-js/bingo/pull/604) [`9ac6220`](https://github.com/bingo-js/bingo/commit/9ac622063d92adbcd59d89713e57868092189301) Thanks [@klnmurthi12345](https://github.com/klnmurthi12345)! - Properly handle `add-*` and `remove-*` CLI flags for blocks with `.` in the name. They're now replaced with `-`.
- Updated dependencies [[`b0c451f`](https://github.com/bingo-js/bingo/commit/b0c451fd98566b8ba0e5826046f8a505aff97bf2), [`830b05a`](https://github.com/bingo-js/bingo/commit/830b05ace27c96ccfa04b64b02803af7c01acca3)]:
  - bingo@0.16.2

## 0.11.0

### Minor Changes

- [#552](https://github.com/bingo-js/bingo/pull/552) [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped Node support to `^22.22.2 || ^24.15.0 || >=26.0.0`. Namely, this just means a slightly higher minimum for v22.

### Patch Changes

- [#544](https://github.com/bingo-js/bingo/pull/544) [`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated attribution for all packages to include both maintainers.

- [#551](https://github.com/bingo-js/bingo/pull/551) [`f256818`](https://github.com/bingo-js/bingo/commit/f25681821ac79bccf85a71322cd644b995b9ea81) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped multiple dependencies.
- Updated dependencies [[`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54), [`41f0dbe`](https://github.com/bingo-js/bingo/commit/41f0dbe2d45509e82bf9569bd815df4d9174414d), [`f256818`](https://github.com/bingo-js/bingo/commit/f25681821ac79bccf85a71322cd644b995b9ea81), [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470)]:
  - bingo@0.16.0
  - bingo-fs@0.8.0
  - bingo-systems@0.9.0

## 0.10.0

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

## 0.9.1

### Patch Changes

- [#477](https://github.com/bingo-js/bingo/pull/477) [`9a98512`](https://github.com/bingo-js/bingo/commit/9a98512c30b41c289c450cc5a140f477d08007aa) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Made `BlocksWithoutProps` a function so that it can be used in similar contexts as `BlockWithProps` (e.g.
`vitest` describe titles).
- Updated dependencies [[`471336b`](https://github.com/bingo-js/bingo/commit/471336be2234f8569c0b7ad0cadebb9f5fc388cd)]:
  - bingo@0.14.0

## 0.9.0

### Minor Changes

- [#472](https://github.com/bingo-js/bingo/pull/472) [`bb00c04`](https://github.com/bingo-js/bingo/commit/bb00c0462ba8fd853c0dabec15549a5e1655dc9f) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Break up the `addons` api into `props` and `extensions`.
The `addons` name was being applied to two different concepts:
  1. Extending a template by passing parameters to a block from the template
  2. Defining the parameters that blocks can take in

  Now, `extensions` is the name for concept 1, and `props` is the name for concept 2.
  This helps disambiguate the name and provide users more clarity for each purpose.

## 0.8.0

### Minor Changes

- [#467](https://github.com/bingo-js/bingo/pull/467) [`e9e9df3`](https://github.com/bingo-js/bingo/commit/e9e9df304fb35df322caca843a10d388e3854d3c) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Report unknown Block Addons instead of silently dropping them

## 0.7.1

### Patch Changes

- [#455](https://github.com/bingo-js/bingo/pull/455) [`795df4e`](https://github.com/bingo-js/bingo/commit/795df4ef62ce7b534276e331f8570b2cf1a33321) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Exported template types from the package root

## 0.7.0

### Minor Changes

- [#450](https://github.com/bingo-js/bingo/pull/450) [`e0bd07b`](https://github.com/bingo-js/bingo/commit/e0bd07b3b41ac0c5e02c6d3f2d4116003e3800fb) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Added `previously` file metadata: paths that earlier versions of a file were created at, which Stratum's inference treats as the file and which are removed after the file is written

### Patch Changes

- Updated dependencies [[`e0bd07b`](https://github.com/bingo-js/bingo/commit/e0bd07b3b41ac0c5e02c6d3f2d4116003e3800fb)]:
  - bingo@0.13.0
  - bingo-fs@0.6.0
  - bingo-systems@0.7.0

## 0.6.4

### Patch Changes

- [#447](https://github.com/bingo-js/bingo/pull/447) [`4ec4e89`](https://github.com/bingo-js/bingo/commit/4ec4e89b2bd23fd11e086862b19a8a4cd729eeef) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Merged object Addons for the same Block from a Block's `produce()` and mode function, instead of keeping only the first

## 0.6.3

### Patch Changes

- [#443](https://github.com/bingo-js/bingo/pull/443) [`569c483`](https://github.com/bingo-js/bingo/commit/569c483ef3dc7944c0137df753b6b1d59708b77b) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Bumped slugify to ^1.6.9, which fixes its ESM type declarations
- Updated dependencies [[`569c483`](https://github.com/bingo-js/bingo/commit/569c483ef3dc7944c0137df753b6b1d59708b77b)]:
  - bingo@0.12.2

## 0.6.2

### Patch Changes

- [#439](https://github.com/bingo-js/bingo/pull/439) [`5fa9461`](https://github.com/bingo-js/bingo/commit/5fa946151c5900198f428d7c4519bdb7fcc95fb1) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Bumped cached-factory to ^0.3.0.
- Updated dependencies [[`5fa9461`](https://github.com/bingo-js/bingo/commit/5fa946151c5900198f428d7c4519bdb7fcc95fb1), [`d731ecd`](https://github.com/bingo-js/bingo/commit/d731ecda765d6872c448729f267f95bb81affb30)]:
  - bingo@0.12.0

## 0.6.1

### Patch Changes

- [#432](https://github.com/bingo-js/bingo/pull/432) [`04bb226`](https://github.com/bingo-js/bingo/commit/04bb226780fa12863911e0f1c50f1a90e47a8a07) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Reported errors from merging Block Addons, naming the Blocks and Addon key involved, instead of ignoring them.

## 0.6.0

### Minor Changes

- [#407](https://github.com/bingo-js/bingo/pull/407) [`b2e1d53`](https://github.com/bingo-js/bingo/commit/b2e1d536671d60771228ffd1ce08d23a3495cf53) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Made `produce()` optional in Stratum Blocks.

- [#411](https://github.com/bingo-js/bingo/pull/411) [`9863355`](https://github.com/bingo-js/bingo/commit/98633551b7c7cb9a682c380f575459d40acfc701) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Replaced chalk with Node.js `styleText` in user-facing packages.
This raises the minimum Node.js version for `bingo-stratum` to 20.18.0.

### Patch Changes

- [#409](https://github.com/bingo-js/bingo/pull/409) [`0a22be3`](https://github.com/bingo-js/bingo/commit/0a22be318ad53c3c020e3413c95cd1b2bab6b8da) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Named Stratum Blocks in created Addons test snapshots.

- [#403](https://github.com/bingo-js/bingo/pull/403) [`f427fdd`](https://github.com/bingo-js/bingo/commit/f427fdd9af4e8ca5f2da8dde46f22eb4ec14b99b) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Made `StratumTemplateOptionsShape` a type so Stratum templates infer as `Template`s.
- Updated dependencies [[`345b031`](https://github.com/bingo-js/bingo/commit/345b031ba7c7be00fabf20b427591e5fffa71ca8), [`9863355`](https://github.com/bingo-js/bingo/commit/98633551b7c7cb9a682c380f575459d40acfc701), [`09fa877`](https://github.com/bingo-js/bingo/commit/09fa87762385860aa9b6c2b91fa3653cc75504a1)]:
  - bingo@0.11.0
  - bingo-systems@0.6.0

## 0.5.14

### Patch Changes

- [#401](https://github.com/bingo-js/bingo/pull/401) [`28d9563`](https://github.com/bingo-js/bingo/commit/28d9563a81be519d5b9edbda379975be466aa2df) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Reported an error on unknown CLI flags, with a suggestion for the closest known flag.

- [#405](https://github.com/bingo-js/bingo/pull/405) [`22dc359`](https://github.com/bingo-js/bingo/commit/22dc3590c2faab17af449ae83a18ee33595d5c17) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Typed `CreatedBlockAddons` with `object` instead of `any`.
- Updated dependencies [[`28d9563`](https://github.com/bingo-js/bingo/commit/28d9563a81be519d5b9edbda379975be466aa2df), [`d91c0f8`](https://github.com/bingo-js/bingo/commit/d91c0f8720e121d3c3a0715c1ce339dfb2900bb3), [`d1592dc`](https://github.com/bingo-js/bingo/commit/d1592dca2a356e6e7d3a1faf96eb620c94846645)]:
  - bingo@0.10.0
