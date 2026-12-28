# Template for a generated config skill

Copy everything inside the outer code block, then fill in each `<placeholder>`.
The code samples show the shape to use: replace their `blockExample`-style names with the template's real exports.

````md
---
name: <skill name>
description: Configure <package> with a <config prefix>.config.* file. Use when creating or editing that file, choosing <package> options or Presets, adding, excluding, or customizing its Blocks, or when running <package> overwrites changes that should be kept.
---

<!-- Generated with bingo-create-config-skill, from the bingo package. Rerun it when options, refinements, or exports change. -->

# Configure <package>

<One sentence on what the template sets up.>

## The config file

Create `<config prefix>.config.ts` in the root of the repository, with a default export from `createConfig`:

```ts
import { createConfig } from '<specifier>';

export default createConfig({
  options: {
    <an option that's commonly set>,
  },
});
```

- The name must start with `<config prefix>.config.`. Keep only one such file. Use `.js` or `.mjs` if the repository's Node.js version can't run TypeScript.
- `<package>` must be a dev dependency of the repository, because the config file imports it.
- Run it with the installed copy: `pnpm exec <bin>`, or `npx <package>` with npm. Don't use <`pnpm create ...` or `pnpm dlx ...`>: these download another copy, which fails with "not the same object".
- Commit or stash other changes first, then review the diff, because running it rewrites files. Add `--skip-requests` to avoid changing settings on GitHub.
- Config files only apply to existing repositories. They're ignored when creating a new one, including with `--mode setup`.

## Options

Command-line flags override `options`, which override values inferred from the repository.

<Which options are inferred, so that readers don't set them needlessly. Which aren't and are required, so will be prompted for unless they're set.>

| Option | Type | Description |
| ------ | ---- | ----------- |

## Presets

Set `options.preset` to one of these. <Which is the default, and that it's inferred from existing files when possible.>

| Preset | Description |
| ------ | ----------- |

## Blocks

Blocks are the pieces of tooling in a Preset. Import them, and add or exclude them with `refinements.blocks`:

```ts
import { blockExampleOne, blockExampleTwo } from '<specifier>';
import { createConfig } from '<specifier>';

export default createConfig({
  refinements: {
    blocks: {
      add: [blockExampleOne],
      exclude: [blockExampleTwo],
    },
  },
});
```

- Excluding a Block stops its files from being written. It doesn't delete files that already exist.
- `exclude` wins if a Block is in both lists.

| Block | Presets | Props | Reads existing files |
| ----- | ------- | ----- | -------------------- |

<If any aren't exported:> These Blocks can't be imported, so they can only be turned on or off with a flag on each run: <flags>.

## Extensions

Pass Props to a Block by calling it in `refinements.extensions`:

```ts
import { blockExample } from '<specifier>';
import { createConfig } from '<specifier>';

export default createConfig({
  refinements: {
    extensions: [
      blockExample({
        exampleProp: ['value'],
      }),
    ],
  },
});
```

- Props are merged with those from other Blocks: arrays are combined, but two different values for the same string, number, or boolean are an error.
- For Blocks that read existing files, a Prop set here replaces what was read for that Prop. Include any existing values that should be kept.
- Call each Block only once. If two Extensions set the same Prop of the same Block, only the last is used.
- Extensions for a Block that isn't in the Preset or `blocks.add` do nothing.

## Custom Blocks

For anything else, create a Block from the template's Base. It can write files, and pass Props to other Blocks:

```ts
// blockCustom.ts
import { base, blockExample } from '<specifier>';

export const blockCustom = base.createBlock({
  about: { name: 'Custom' },
  produce({ options }) {
    return {
      extensions: [blockExample({ exampleProp: ['value'] })],
      files: { 'custom.txt': `For ${options.exampleOption}` },
    };
  },
});
```

```ts
// <config prefix>.config.ts
import { createConfig } from '<specifier>';

import { blockCustom } from './blockCustom.ts';

export default createConfig({
  refinements: {
    blocks: { add: [blockCustom] },
  },
});
```

Import the file with its real extension, because Node.js runs it directly.
````
