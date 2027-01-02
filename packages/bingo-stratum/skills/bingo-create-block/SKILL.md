---
name: bingo-create-block
description: Write, change, or test a Block in a Bingo template that uses the Stratum engine (bingo-stratum). Use when adding a tool or generated file to a Stratum template, sharing a file such as package.json or .gitignore between Blocks, reading a user's existing config with intake, choosing between produce, setup, and transition, adding a Block to a Preset, or fixing errors such as "Conflicting created files" or "Could not merge the props".
---

# Create a Stratum Block

A Block produces one piece of a repository, such as a tool and its config file. Presets list the Blocks to run, and Stratum merges what they produce.

## 1. Decide where the change belongs

Look at the template's Base, its Presets, and a few existing Blocks first, and follow their naming, file layout, and import style.

- **Another Block already produces the file:** don't produce it again. Send that Block an Extension, adding a Prop to it if it doesn't have a suitable one.
- **The value is needed by many Blocks, or has to be fetched or prompted for:** make it a Base option. Blocks are synchronous, so async work goes in the Base's `prepare()`.
- **Otherwise:** write a new Block.

If it isn't clear which Presets should include the Block, ask. That is a product decision.

## 2. Write the Block

Create Blocks with the template's own `base.createBlock()`, so that `options` is typed. These examples assume a Base with a `name` option.

This Block owns `cspell.json`, and lets other Blocks add words to it:

```ts
// src/blocks/blockCspell.ts
import { z } from 'zod';

import { base } from '../base.ts';

const configSchema = z.object({ words: z.array(z.string()).optional() });

export const blockCspell = base.createBlock({
  about: {
    name: 'CSpell',
    description: 'Checks spelling across the repository.',
  },
  props: {
    words: z.array(z.string()).default([]),
  },
  intake: ({ files }) => {
    const file = files['cspell.json'];
    if (!Array.isArray(file)) {
      return undefined;
    }

    return configSchema.safeParse(JSON.parse(file[0])).data;
  },
  produce: ({ options, props }) => ({
    files: {
      'cspell.json': JSON.stringify({
        words: Array.from(new Set([options.name, ...props.words])).sort(),
      }),
    },
  }),
});
```

This one uses it, and has work specific to new and existing repositories:

```ts
// src/blocks/blockVitest.ts
import { base } from '../base.ts';
import { blockCspell } from './blockCspell.ts';

export const blockVitest = base.createBlock({
  about: {
    name: 'Vitest',
    description: 'Runs unit tests.',
  },
  produce: () => ({
    extensions: [blockCspell({ words: ['vitest'] })],
    files: {
      'vitest.config.ts': [
        `import { defineConfig } from 'vitest/config';\n\nexport default defineConfig({});\n`,
        { previously: ['vitest.config.js'] },
      ],
    },
  }),
  setup: () => ({
    files: {
      src: {
        'index.test.ts': `import { expect, test } from 'vitest';\n\ntest('example', () => {\n  expect(1 + 1).toBe(2);\n});\n`,
      },
    },
  }),
  transition: () => ({
    scripts: [{ commands: ['rm jest.config.js'], phase: 0, silent: true }],
  }),
});
```

- Always set `about.name`. It creates the `--add-*` and `--exclude-*` flags, and identifies the Block in errors and test snapshots.
- `produce`, `setup`, `transition`, and `intake` can't be `async`. A returned promise is dropped without an error at runtime.
- Keep them free of side effects. Stratum re-runs a Block each time it receives new Props.
- The only properties to return are `files`, `scripts`, `requests`, `suggestions`, and `extensions`. Anything else, such as `commands`, is ignored, and TypeScript doesn't always report it.
- File contents are strings, or `[contents, metadata]`. Use nested objects for directories, not `'src/index.ts'` keys. Use `undefined` for a file that shouldn't be created.

### Props and Extensions

Calling a Block with Props, as in `blockCspell({ words: ['vitest'] })`, creates an Extension. It does nothing until it's returned under `extensions`.

- Two Blocks producing the same path with different contents throws `Conflicting created files at path`. Contents are never merged, even for JSON.
- Every Prop must end in `.optional()` or `.default()`, because the Block also has to run before any Extensions arrive.
- Across Extensions, arrays are joined without duplicates and objects are merged deeply. Any other values must be equal, or it throws `Mismatched props`. Use arrays or objects for Props that several Blocks contribute to, and single values only where one Block decides.
- Array order depends on the order Blocks run in, so sort in `produce` if it doesn't matter to the tool.
- **An Extension to a Block that isn't being run is silently ignored.** Users can exclude Blocks, so don't rely on another Block for something this one can't work without.

### `intake`

Running the template on an existing repository overwrites the files it produces. `intake` reads values back into Props so that users keep their changes. Add it when users are likely to edit the file.

- `produce` replaces the whole file, so any setting that `intake` doesn't read is lost.
- Files are `[contents, metadata?]` tuples, and directories are nested objects: `files['.github']`, then its children. Check with `Array.isArray()` before reading `[0]`.
- It also runs for new repositories, with no files. Return `undefined` when there's nothing to read.
- Return only declared Props, with valid values. Unknown or invalid ones make the Block throw, so parse with Zod instead of using a cast.
- Decide what to do with a file you can't parse. Returning `undefined` replaces it with the defaults, while throwing stops the run. Many tools allow comments in their JSON, which `JSON.parse` doesn't.
- **Values from disk are merged with Extensions by the same rules.** If `intake` returns `strict: false` and another Block's Extension sets `strict: true`, the run throws. Don't read back single values that other Blocks set.
- Array values read back are kept, so removing one from an Extension later won't remove it from existing repositories.

### `produce`, `setup`, or `transition`

| Function     | Runs for                               | Use it for                                                                 |
| ------------ | -------------------------------------- | -------------------------------------------------------------------------- |
| `produce`    | Every run                              | Anything the template should keep up to date                               |
| `setup`      | New repositories, after `produce`      | Starter files that users will replace, and one-time scripts                |
| `transition` | Existing repositories, after `produce` | Removing the config files, workflows, or dependencies the Block supersedes |

All three are optional, and `setup` and `transition` add to what `produce` returns. They can't change a file that `produce` already created, because that's a conflict.

- Starter source files in `produce` would overwrite the user's code on every later run. Put them in `setup`.
- **Zod defaults are only applied to `produce`.** In `setup` and `transition`, a Prop with a `.default()` is `undefined` if nothing set it, even though its type says otherwise. Write `props.words ?? []` there.
- To rename a file the template used to create, list the old names under `previously`, as above, instead of deleting them in `transition`. Paths are relative to the file's directory. `intake` still sees the old name, so check for both.
- Scripts run after files are written, so check that a delete pattern can't match a file the template creates. Set `silent: true` where the file might not exist.
- Give scripts a `phase` if order matters: lower phases finish first. Keep phases below 10, because they're sorted as text. Scripts written as plain strings all start immediately.

## 3. Add it to Presets

Add the Block to `blocks` in each Preset that should have it, along with any Blocks it extends:

```ts
// src/presets/presetCommon.ts
import { base } from '../base.ts';
import { blockCspell } from '../blocks/blockCspell.ts';
import { blockVitest } from '../blocks/blockVitest.ts';

export const presetCommon = base.createPreset({
  about: { name: 'Common' },
  blocks: [blockCspell, blockVitest],
});
```

If the Block should be available but not in any Preset, list it under `blocks` in `base.createStratumTemplate()`. Otherwise users can't turn it on with `--add-*`.

If the package exports its Blocks for use in config files, export this one too.

## 4. Test it

Install `bingo-stratum-testers` as a dev dependency if it's missing. It works with any test framework.

```ts
// src/blocks/blocks.test.ts
import { producePreset } from 'bingo-stratum';
import { testBlock, testIntake } from 'bingo-stratum-testers';
import { describe, expect, it } from 'vitest';

import { presetCommon } from '../presets/presetCommon.ts';
import { blockCspell } from './blockCspell.ts';
import { blockVitest } from './blockVitest.ts';

const options = { name: 'example', preset: 'common' };

describe('blockCspell', () => {
  it('includes words from props', () => {
    const creation = testBlock(blockCspell, { options, props: { words: ['bingo'] } });

    expect(creation).toEqual({
      files: { 'cspell.json': '{"words":["bingo","example"]}' },
    });
  });

  it('reads existing words', () => {
    const files = { 'cspell.json': ['{"words":["custom"]}'] as [string] };

    expect(testIntake(blockCspell, { files })).toEqual({ words: ['custom'] });
  });

  it('reads nothing when there is no config file', () => {
    expect(testIntake(blockCspell, { files: {} })).toBeUndefined();
  });
});

describe('blockVitest', () => {
  it('removes the Jest config in transition mode', () => {
    const creation = testBlock(blockVitest, { mode: 'transition' });

    expect(creation.scripts).toEqual([{ commands: ['rm jest.config.js'], phase: 0, silent: true }]);
  });
});

describe('presetCommon', () => {
  it('merges words from Blocks with words on disk', () => {
    const creation = producePreset(presetCommon, {
      files: { 'cspell.json': ['{"words":["custom"]}'] },
      mode: 'transition',
      options,
    });

    expect(creation.files['cspell.json']).toBe('{"words":["custom","example","vitest"]}');
  });
});
```

- `testBlock` runs one Block by itself. It returns `extensions` without applying them, and doesn't call `intake`. Use `producePreset` to check that Blocks work together without conflicts.
- `setup` and `transition` only run if `mode` is set.
- `options` needs every required Base option, plus `preset`. If it's left out, `testBlock` throws as soon as the Block reads an option.
- For a Block with Props, always pass a settings object, even an empty one.

Cover the output with and without each Prop, each branch on `options`, each mode the Block defines, and `intake` with missing, invalid, and valid files. For a Block with `intake`, also check that running it on its own output changes nothing.

Then run the repository's own type checking, linting, and tests.
