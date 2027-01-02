# bingo

## 0.18.4

### Patch Changes

- [#872](https://github.com/bingo-js/bingo/pull/872) [`7e27c3f`](https://github.com/bingo-js/bingo/commit/7e27c3f490ed9733bbf3f863a43c3b6028857f68) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Template CLIs no longer prompt when there's no terminal, such as in CI or when answers are piped in. Options with defaults now use them, and any missing required options or an unusable `--directory` are now an error with exit code 1. Previously, the CLI could hang, or stop without saying what was missing.

- [#878](https://github.com/bingo-js/bingo/pull/878) [`ccf99bc`](https://github.com/bingo-js/bingo/commit/ccf99bc2008572d163d6f998d34a090aa23dfdd3) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - `--remote` now works when Git's `init.defaultBranch` isn't `main`, by always naming the branch of new local repositories `main`. In an existing repository with a different branch checked out, it now stops with an error before creating a GitHub repository. If the final push to GitHub fails, the CLI now reports an error instead of finishing as if it had succeeded.
- Updated dependencies [[`c1f8202`](https://github.com/bingo-js/bingo/commit/c1f82028d360467a41ebfcc7967a0d61063474eb)]:
  - bingo-fs@0.9.1

## 0.18.3

### Patch Changes

- [#912](https://github.com/bingo-js/bingo/pull/912) [`2537640`](https://github.com/bingo-js/bingo/commit/2537640c2a3d82afbf87a95bf6c73813027b3073) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added a `bingo-create-template` agent skill, which helps agents create, try, and test a Bingo template.

- [#869](https://github.com/bingo-js/bingo/pull/869) [`e6152a2`](https://github.com/bingo-js/bingo/commit/e6152a250068c1897462dee2c6424f63dc7d2f50) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - `--mode setup` now runs in setup mode even if the directory contains the template's config file, instead of running in transition mode and overwriting files there.

- [#868](https://github.com/bingo-js/bingo/pull/868) [`86b937c`](https://github.com/bingo-js/bingo/commit/86b937ca3f68d73f6858b5a2d10b7f993ce6fad7) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Config files are now loaded from the right place when `--directory` is a subfolder or an absolute path, instead of failing with a "Cannot find module" error.

- [#911](https://github.com/bingo-js/bingo/pull/911) [`55c60e5`](https://github.com/bingo-js/bingo/commit/55c60e5dcc8ca1eed7329e31759019928ed61320) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added a `bingo-create-input` agent skill, which helps agents create, use, and test Inputs for a template.

- [#922](https://github.com/bingo-js/bingo/pull/922) [`e2bf831`](https://github.com/bingo-js/bingo/commit/e2bf83147775fce4d8be1891c65a6d999345badc) Thanks [@michaelfaith](https://github.com/michaelfaith)! - `runTemplate`, `produceTemplate`, and `testTemplate` no longer require settings for templates without required options. `options` now defaults to an empty object.

- [#919](https://github.com/bingo-js/bingo/pull/919) [`6a5223a`](https://github.com/bingo-js/bingo/commit/6a5223a2a2a1bc13c5459a093ac9f58c40a11343) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Config files and local templates now load on Windows, instead of failing with an `ERR_UNSUPPORTED_ESM_URL_SCHEME` error.

- [#920](https://github.com/bingo-js/bingo/pull/920) [`7e57f87`](https://github.com/bingo-js/bingo/commit/7e57f8791cabe6fc8008d0ab543371dbcfb8583d) Thanks [@michaelfaith](https://github.com/michaelfaith)! - `runInput` now passes `offline` to the Input, and no longer requires settings for Inputs that don't define `props`.

## 0.18.2

### Patch Changes

- [#837](https://github.com/bingo-js/bingo/pull/837) [`6558bbf`](https://github.com/bingo-js/bingo/commit/6558bbf92bd944dcb5b445b1d2f7eeb49cdb141d) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Transition mode now refuses to clear a repository that has ignored files or folders, such as `.env`, and lists them instead of deleting them. `node_modules` folders and `.DS_Store` files are still deleted.

- [#829](https://github.com/bingo-js/bingo/pull/829) [`d13ab1e`](https://github.com/bingo-js/bingo/commit/d13ab1e07ed4348246d7684d2c527e64b5315e7f) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - You can now specify an `onFailSuggestion` for any `requests` that you define. If a request fails and has an `onFailSuggestion`, that suggestion will be added to the rest of the `suggestions` resulting from the Creation run, instead of the error being logged.

- [#821](https://github.com/bingo-js/bingo/pull/821) [`fe8df28`](https://github.com/bingo-js/bingo/commit/fe8df285a960e004a84add6f26e425d69dbaf219) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Errors are now printed with their nested `cause`s and `AggregateError` errors, and with up to three relevant stack frames each. Set `DEBUG=bingo` to show full stack traces.
  
  - Templates that throw a non-`Error` value or an `Error` from another realm, such as a `node:vm` context, are now reported as failures. They were previously reported as successes.
  - `runTemplate()` no longer prints all properties of failed requests, which could include an authorization token.
  - Errors importing a config file now include the file's path.
  - Invalid `--mode` values and other errors thrown while starting the CLI are now printed as regular errors, rather than crashing.

- [#838](https://github.com/bingo-js/bingo/pull/838) [`6e27f78`](https://github.com/bingo-js/bingo/commit/6e27f788d60c5f4c52a2f6ccf3f9339cc677c24e) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Inputs run with `take` or `runInput` now read files relative to the `--directory` instead of the current working directory.

- [#833](https://github.com/bingo-js/bingo/pull/833) [`e8312bb`](https://github.com/bingo-js/bingo/commit/e8312bb62fae2b46268a674af53d11b2a86c21c0) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Merged requests are now only `silent` if every request merged into them is `silent`, regardless of order.

- [#839](https://github.com/bingo-js/bingo/pull/839) [`7b5faa1`](https://github.com/bingo-js/bingo/commit/7b5faa158c0bd65e357ce783875bed7226c9b612) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - CLI flags for `z.enum()` and `z.number()` options now take their value (`--kind web`, `--port 3000`), numbers are provided to templates as numbers, and provided flag values are checked against their option's schema, with an error and non-zero exit code if one isn't allowed. `--flag=true` and `--flag=false` now set `z.boolean()` options, and templates with options such as `z.literal(1)` no longer crash.
- Updated dependencies [[`d13ab1e`](https://github.com/bingo-js/bingo/commit/d13ab1e07ed4348246d7684d2c527e64b5315e7f)]:
  - bingo-requests@0.8.1

## 0.18.1

### Patch Changes

- [#835](https://github.com/bingo-js/bingo/pull/835) [`41d6e67`](https://github.com/bingo-js/bingo/commit/41d6e6767bdba1ebaf75f2eae82fd4ab56b6828a) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Preserve scripts' `onFailSuggestion` when merging scripts from multiple Blocks.

- [#836](https://github.com/bingo-js/bingo/pull/836) [`9045c01`](https://github.com/bingo-js/bingo/commit/9045c018d503bfafb44be6790ef6c9ca2c52851f) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Fixed transition mode deleting files from the current directory instead of the `--directory` when clearing a repository cloned from a template, and made it stop with an error if deleting those files fails.

## 0.18.0

### Minor Changes

- [#787](https://github.com/bingo-js/bingo/pull/787) [`60b1b9f`](https://github.com/bingo-js/bingo/commit/60b1b9fbacef46b5a6180c34f092d6937dd539b4) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Input "Args" are now referred to as "Props". All input-related types with "Args" in the name have been changed to use "Props", including:
  
  - `InputWithProps`
  - `InputWithoutProps`
  - `InputContextWithProps`
  - `InputContextWithoutProps`
  - `InputProducerWithProps`
  - `ProvidedInputProps`
  - `InputDefinitionWithProps`
  - `InputDefinitionWithoutProps`
  
  Additionally, `createInput` now accepts a `props` property in place of `args` for defining the input's schema, and the context object passed to `produce` includes the passed in values as `props` instead of `args`.
  
  ```diff
  const inputDoubler = createInput({
  - args: {
  + props: {
      value: z.number(),
    },
  - produce({ args }) {
  -   return args.value * 2;
  + produce({ props }) {
  +   return props.value * 2;
    },
  });
  ```

## 0.17.3

### Patch Changes

- [#745](https://github.com/bingo-js/bingo/pull/745) [`f5da411`](https://github.com/bingo-js/bingo/commit/f5da41143b14fff4506a114acbd00e9469fc6973) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added a new cli flag that can be used in conjunction with `--remote` to control the visibility setting for the created GitHub repo. The options are `public`, `private`, and `internal`, with `public` being the default.
  
  | Value    | Access Level                                                                                                  | Availability & Use Case                                                                                                            |
  | -------- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
  | public   | Visible to anyone on the internet (including unauthenticated users). Anyone can view and fork the repository. | Available on all accounts. Ideal for open-source projects, public documentation, and portfolios.                                   |
  | private  | Restricted exclusively to the repository owner and explicitly invited collaborators or teams.                 | Available on all accounts. Best for proprietary code, pre-release work, and personal projects.                                     |
  | internal | Visible to all members of the same GitHub Enterprise account, but hidden from the public internet.            | Only available for organizations owned by a GitHub Enterprise account. Used for InnerSource practices and shared internal tooling. |

## 0.17.2

### Patch Changes

- [#711](https://github.com/bingo-js/bingo/pull/711) [`30aa9ae`](https://github.com/bingo-js/bingo/commit/30aa9aecf3ecb65f14b44c26785d7981afc4355d) Thanks [@michaelfaith](https://github.com/michaelfaith)! - You can now specify an `onFailSuggestion` for any `scripts` that you defined. If a script fails and has an `onFailSuggestion`, that suggestion will be added to the rest of the `suggestions` resulting from the Creation run. This is useful for providing fallback guidance to users if their environment doesn't support a particular script.

## 0.17.1

### Patch Changes

- [#675](https://github.com/bingo-js/bingo/pull/675) [`1fc3157`](https://github.com/bingo-js/bingo/commit/1fc31575653fb781e65aac8dac35a2cca36abf64) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Re-exported `SystemRunner` and `SystemRunnerResult` from `bingo-systems`, since these are constituents of `InputWithArgs`.
- Updated dependencies [[`1fc3157`](https://github.com/bingo-js/bingo/commit/1fc31575653fb781e65aac8dac35a2cca36abf64)]:
  - bingo-systems@0.10.1

## 0.17.0

### Minor Changes

- [#629](https://github.com/bingo-js/bingo/pull/629) [`8f3cf46`](https://github.com/bingo-js/bingo/commit/8f3cf460beb177a38413878ebc71aebc4bb8f5f8) Thanks [@rishitha2625](https://github.com/rishitha2625)! - Renamed symbols to use proper camelCasing. `runBingoCLI` is now `runBingoCli` and `runTemplateCLI` is now `runTemplateCli`.

- [#605](https://github.com/bingo-js/bingo/pull/605) [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bundle all package entrypoints. The package no longer includes files for every internal module.

### Patch Changes

- [#649](https://github.com/bingo-js/bingo/pull/649) [`cc5fdd6`](https://github.com/bingo-js/bingo/commit/cc5fdd6e2bdd92315f590862352edb94ca6400b8) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added explicit return type for `createSystemContext` and exported it as `SystemContext`.

- [#655](https://github.com/bingo-js/bingo/pull/655) [`6d327ce`](https://github.com/bingo-js/bingo/commit/6d327cee30e30258ac52580c1d5e3800dee6ee93) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added explicit return type for `runTemplateCli` and `runBingoCli` and exported it as `CliStatus`.
- Updated dependencies [[`dfdd5bf`](https://github.com/bingo-js/bingo/commit/dfdd5bfcf9abc90eb79e0d9ce0935f41f80beed4), [`2c62881`](https://github.com/bingo-js/bingo/commit/2c62881e0fbb353bc8f4d3856f8b5529ca9a0acf)]:
  - bingo-systems@0.10.0
  - bingo-fs@0.9.0
  - bingo-requests@0.8.0

## 0.16.2

### Patch Changes

- [#600](https://github.com/bingo-js/bingo/pull/600) [`b0c451f`](https://github.com/bingo-js/bingo/commit/b0c451fd98566b8ba0e5826046f8a505aff97bf2) Thanks [@Gowthamsuryagolla](https://github.com/Gowthamsuryagolla)! - Allow generic `Template` types in `runTemplateCLI` and CLI runners.

- [#602](https://github.com/bingo-js/bingo/pull/602) [`830b05a`](https://github.com/bingo-js/bingo/commit/830b05ace27c96ccfa04b64b02803af7c01acca3) Thanks [@klnmurthi12345](https://github.com/klnmurthi12345)! - Parse z.array options with multiple flag in parseZodArgs.

## 0.16.1

### Patch Changes

- [#576](https://github.com/bingo-js/bingo/pull/576) [`e04a0d2`](https://github.com/bingo-js/bingo/commit/e04a0d2db0eb5851dd59eb2ac9d19a26508744bd) Thanks [@michaelfaith](https://github.com/michaelfaith)! - **Deps:** Updated `@clack/prompts` to `1.9.0`.
- Updated dependencies [[`75f9c35`](https://github.com/bingo-js/bingo/commit/75f9c35c86100d100121254a1ad25152144bbe57), [`67e369d`](https://github.com/bingo-js/bingo/commit/67e369d1eeb1b04a4b5052e08631b401ba41c8b1)]:
  - bingo-requests@0.7.1
  - bingo-systems@0.9.1

## 0.16.0

### Minor Changes

- [#552](https://github.com/bingo-js/bingo/pull/552) [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped Node support to `^22.22.2 || ^24.15.0 || >=26.0.0`. Namely, this just means a slightly higher minimum for v22.

### Patch Changes

- [#544](https://github.com/bingo-js/bingo/pull/544) [`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated attribution for all packages to include both maintainers.

- [#553](https://github.com/bingo-js/bingo/pull/553) [`41f0dbe`](https://github.com/bingo-js/bingo/commit/41f0dbe2d45509e82bf9569bd815df4d9174414d) Thanks [@michaelfaith](https://github.com/michaelfaith)! - _Deps:_ Updated `hosted-git-info` to v10.

- [#551](https://github.com/bingo-js/bingo/pull/551) [`f256818`](https://github.com/bingo-js/bingo/commit/f25681821ac79bccf85a71322cd644b995b9ea81) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Bumped multiple dependencies.
- Updated dependencies [[`94c14ee`](https://github.com/bingo-js/bingo/commit/94c14ee7d83e96a24efe67d21510578e4dd79e54), [`f256818`](https://github.com/bingo-js/bingo/commit/f25681821ac79bccf85a71322cd644b995b9ea81), [`8f50ea7`](https://github.com/bingo-js/bingo/commit/8f50ea7e8bdc4608213bfaba2108d2aebb1e8470)]:
  - bingo-fs@0.8.0
  - bingo-requests@0.7.0
  - bingo-systems@0.9.0

## 0.15.0

### Minor Changes

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Added `exports` conditions to the package to establish a strict public API.
In addition to the primary entry point, the `package.json` is also exported.

- [#495](https://github.com/bingo-js/bingo/pull/495) [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Updated supported versions of node to `^22.15.0 || ^24.15.0 || >=26.0.0`, removing support for EoL versions.

### Patch Changes

- [#509](https://github.com/bingo-js/bingo/pull/509) [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5) Thanks [@michaelfaith](https://github.com/michaelfaith)! - Declared `sideEffects: false` to the package.json.
- Updated dependencies [[`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3), [`1e0acec`](https://github.com/bingo-js/bingo/commit/1e0acece25c593e8f22727006ed239c440c287e3), [`89223e9`](https://github.com/bingo-js/bingo/commit/89223e9724b08d8747ad7e9d91bd07bff623d6b5)]:
  - bingo-fs@0.7.0
  - bingo-requests@0.6.0
  - bingo-systems@0.8.0

## 0.14.0

### Minor Changes

- [#480](https://github.com/bingo-js/bingo/pull/480) [`471336b`](https://github.com/bingo-js/bingo/commit/471336be2234f8569c0b7ad0cadebb9f5fc388cd) Thanks [@mike-4040](https://github.com/mike-4040)! - Declare `zod` as an optional peer dependency

  `bingo` and the `input-from-*` packages list `zod` (`^4.4.3`) under both `dependencies` and optional `peerDependencies`.
Package managers that support peers with defaults, such as pnpm and Yarn, give `bingo` the project's own copy of `zod` and warn when its version falls outside the supported range.
Projects that use `zod` only through `bingo` get it installed as a regular dependency.

## 0.13.2

### Patch Changes

- [#470](https://github.com/bingo-js/bingo/pull/470) [`8b3d7a0`](https://github.com/bingo-js/bingo/commit/8b3d7a0d5232770c68d5932a0b392dd820c0d6c2) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Log creation suggestions in transition mode's outro, as in setup mode

## 0.13.1

### Patch Changes

- [#458](https://github.com/bingo-js/bingo/pull/458) [`7c79076`](https://github.com/bingo-js/bingo/commit/7c79076ebf00f8e9df59b59dbb286c46bbabc7a2) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Used the template package name, local template path, and invoking package runner in suggested rerun commands

## 0.13.0

### Minor Changes

- [#450](https://github.com/bingo-js/bingo/pull/450) [`e0bd07b`](https://github.com/bingo-js/bingo/commit/e0bd07b3b41ac0c5e02c6d3f2d4116003e3800fb) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Added `previously` file metadata: paths that earlier versions of a file were created at, which Stratum's inference treats as the file and which are removed after the file is written

### Patch Changes

- Updated dependencies [[`e0bd07b`](https://github.com/bingo-js/bingo/commit/e0bd07b3b41ac0c5e02c6d3f2d4116003e3800fb)]:
  - bingo-fs@0.6.0
  - bingo-systems@0.7.0

## 0.12.2

### Patch Changes

- [#443](https://github.com/bingo-js/bingo/pull/443) [`569c483`](https://github.com/bingo-js/bingo/commit/569c483ef3dc7944c0137df753b6b1d59708b77b) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Bumped slugify to ^1.6.9, which fixes its ESM type declarations

## 0.12.1

### Patch Changes

- [#441](https://github.com/bingo-js/bingo/pull/441) [`d2d6f3c`](https://github.com/bingo-js/bingo/commit/d2d6f3c6a73ec69a8d6e835e374f370714789549) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Suggested directory names no longer include `@` or `/create` for scoped template packages

## 0.12.0

### Minor Changes

- [#434](https://github.com/bingo-js/bingo/pull/434) [`d731ecd`](https://github.com/bingo-js/bingo/commit/d731ecda765d6872c448729f267f95bb81affb30) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Allowed `take`, `runInput`, and `testInput` to infer the result type of Inputs with a generic call signature from their args.

### Patch Changes

- [#439](https://github.com/bingo-js/bingo/pull/439) [`5fa9461`](https://github.com/bingo-js/bingo/commit/5fa946151c5900198f428d7c4519bdb7fcc95fb1) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Bumped cached-factory to ^0.3.0.

## 0.11.3

### Patch Changes

- [#428](https://github.com/bingo-js/bingo/pull/428) [`d1d8076`](https://github.com/bingo-js/bingo/commit/d1d8076dfcaa2f8850d5242f64f5b7341af6ce2d) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - refused to clear a repository cloned from the template's repository in transition mode when it has uncommitted changes, and read config settings before clearing

## 0.11.2

### Patch Changes

- [#426](https://github.com/bingo-js/bingo/pull/426) [`7bc09e2`](https://github.com/bingo-js/bingo/commit/7bc09e289f9fb9eea28a231fc66da85d4e962dbe) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - fixed config file names to handle scoped template package names, so `@scope/create-example` reads from `scope-create-example.config.*`

## 0.11.1

### Patch Changes

- [`ad18088`](https://github.com/bingo-js/bingo/commit/ad18088b399fb24a06136d0fd695f10e20e9191a) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - fixed `--help` to list `--owner`, `--repository`, and `--skip-scripts`, and to describe `--help` as a boolean

## 0.11.0

### Minor Changes

- [#410](https://github.com/bingo-js/bingo/pull/410) [`345b031`](https://github.com/bingo-js/bingo/commit/345b031ba7c7be00fabf20b427591e5fffa71ca8) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Logged script outputs with their colors.

- [#411](https://github.com/bingo-js/bingo/pull/411) [`9863355`](https://github.com/bingo-js/bingo/commit/98633551b7c7cb9a682c380f575459d40acfc701) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Replaced chalk with Node.js `styleText` in user-facing packages.
This raises the minimum Node.js version for `bingo-stratum` to 20.18.0.

- [#408](https://github.com/bingo-js/bingo/pull/408) [`09fa877`](https://github.com/bingo-js/bingo/commit/09fa87762385860aa9b6c2b91fa3653cc75504a1) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Added a `glob` function to `ReadingFileSystem`.
This raises the minimum supported Node.js version to 22.

### Patch Changes

- Updated dependencies [[`345b031`](https://github.com/bingo-js/bingo/commit/345b031ba7c7be00fabf20b427591e5fffa71ca8), [`09fa877`](https://github.com/bingo-js/bingo/commit/09fa87762385860aa9b6c2b91fa3653cc75504a1)]:
  - bingo-systems@0.6.0

## 0.10.0

### Minor Changes

- [#401](https://github.com/bingo-js/bingo/pull/401) [`28d9563`](https://github.com/bingo-js/bingo/commit/28d9563a81be519d5b9edbda379975be466aa2df) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Reported an error on unknown CLI flags, with a suggestion for the closest known flag.

- [#400](https://github.com/bingo-js/bingo/pull/400) [`d91c0f8`](https://github.com/bingo-js/bingo/commit/d91c0f8720e121d3c3a0715c1ce339dfb2900bb3) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Checked that the running user has access to the GitHub owner before creating a repository.

### Patch Changes

- [#402](https://github.com/bingo-js/bingo/pull/402) [`d1592dc`](https://github.com/bingo-js/bingo/commit/d1592dca2a356e6e7d3a1faf96eb620c94846645) Thanks [@JoshuaKGoldberg](https://github.com/JoshuaKGoldberg)! - Simplified Handlebars-generated files from arrays to strings when they carry no metadata.
