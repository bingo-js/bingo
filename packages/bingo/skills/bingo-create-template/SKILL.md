---
name: bingo-create-template
description: Create or extend a Bingo repository template with `createTemplate()`. Use when building a new `create-*` package with Bingo, adding or changing a template's options, refinements, or `prepare()` defaults, setting up its CLI with `runTemplateCli()`, trying a template locally, or testing it with `bingo-testers`.
---

# Create a Bingo template

A template takes in options and returns a description of a repository: files, scripts, and network requests.
Bingo applies that description, so `produce()` itself should not write files or run commands.

> [!WARNING]
> Never run a template from inside its own repository without reading [Try it safely](#4-try-it-safely) first.
> It can delete files and rewrite Git history.

## 1. Choose how to produce files

Start with the simplest one that fits. Moving to an engine later is fine.

| Template                                                 | Use                                                                     |
| -------------------------------------------------------- | ----------------------------------------------------------------------- |
| Up to about 10 files                                     | One `produce()` function                                                |
| Up to about 20 files                                     | `produce()` calling helper functions that each return part of the files |
| Many files, mostly static text, few options              | Template files on disk, rendered inside `produce()`, which can be async |
| Many options, or tooling users can pick, remove, or swap | The Stratum engine, `bingo-stratum`                                     |

- For template files, use the templating library the project already has.
  If it has none, read them with `node:fs/promises` and replace placeholders, or ask the user which library to add.
  Resolve their paths from `import.meta.url`, not the current directory, and add them to `files` in `package.json`.
  npm doesn't publish files named `.gitignore` or `.npmrc`, so store those under another name.
- With Stratum, `options` and `prepare` go on `createBase()`, and the template comes from `base.createStratumTemplate()`.
  Steps 2 to 5 still apply. Use the `bingo-create-block` skill for the blocks, if it's available.

## 2. Define the template

Install `bingo` and `zod`, then add the template. This example also uses `input-from-file-json` and `lazy-value`:

```ts
// src/template.ts
import { createTemplate } from 'bingo';
import { inputFromFileJson } from 'input-from-file-json';
import lazyValue from 'lazy-value';
import { z } from 'zod';

const options = {
  description: z.string().optional().describe('sentence describing the project'),
  keywords: z.array(z.string()).optional().describe('npm keywords'),
  name: z.string().describe('package name'),
};

interface PackageData {
  description?: string;
  keywords?: string[];
  name?: string;
}

export interface Refinements {
  getReadmeFooter: () => string;
}

export const template = createTemplate<typeof options, Refinements>({
  about: { name: 'Create My App' },
  options,
  prepare: ({ take }) => {
    const getPackageData = lazyValue(async () => {
      const data = await take(inputFromFileJson, { filePath: 'package.json' });
      return data instanceof Error ? {} : (data as PackageData);
    });

    return {
      description: async () => (await getPackageData()).description,
      keywords: async () => (await getPackageData()).keywords,
      name: async () => (await getPackageData()).name,
    };
  },
  produce: ({ options, refinements }) => ({
    files: {
      'README.md': [`# ${options.name}`, options.description, refinements?.getReadmeFooter?.()]
        .filter(Boolean)
        .join('\n\n'),
      'package.json': JSON.stringify(
        {
          name: options.name,
          description: options.description,
          keywords: options.keywords,
        },
        null,
        2,
      ),
    },
  }),
  setup: () => ({
    files: { src: { 'index.js': 'export {};\n' } },
  }),
});

export const { createConfig } = template;
```

`produce()` runs every time. `setup()` adds starter content for new repositories only, and `transition()` adds cleanup for existing ones only.
They can't return a different version of a file `produce()` already returned: Bingo throws a conflict error.

Common mistakes in what they return:

- **Files replace, never merge.** On an existing repository, returning `package.json` discards whatever it had.
  Read anything worth keeping through `prepare()`, or leave that file out.
- **Nested paths are nested objects:** `{ src: { 'index.js': '...' } }`, not `{ 'src/index.js': '...' }`.
- **`scripts` is an array, and its commands don't run in a shell.** `&&`, pipes, and globs don't work.
- **String scripts all start at once**, alongside the first phase.
  When order matters, use `{ commands: ['pnpm install', 'pnpm format'], phase: 0 }`, and keep phases from 0 to 9.
- **`requests` only run when there's a GitHub remote.** Don't rely on them for anything the files need.

### Options

Each option is a CLI flag spelled exactly like its key, so `packageName` is `--packageName`.

In a terminal, what the schema says decides whether users are asked:

| Schema                                   | When it's not passed                                   |
| ---------------------------------------- | ------------------------------------------------------ |
| `z.string()`                             | Prompts, unless `prepare()` returns a value            |
| `z.string().default('a')`                | Still prompts, suggesting `a`, unless `prepare()` does |
| `z.string().optional()`                  | Never prompts. `produce()` may get `undefined`         |
| `z.string().optional()` plus `prepare()` | Never prompts, and uses the `prepare()` value if any   |

- Without a terminal, such as in CI, the CLI never prompts.
  Options use their `.default()`, and missing required options are an error with exit code 1.
- For a default that nobody should be asked about, return it from `prepare()` instead of using `.default()`.
- Stick to strings, numbers, booleans, enums, literals, and arrays of those, which are passed by repeating the flag.
  Users can't pass or be prompted for objects, and can't be prompted for arrays, so make those `.optional()`.
- Name booleans so that leaving them out is the common case.
  Turning one off takes `--private=false`: `--private false` means true, and `--no-private` is an error.
- Don't use `.transform()`: the CLI checks values against the schema but passes on the original value.
- Don't reuse Bingo's own flags: `directory`, `help`, `mode`, `offline`, `remote`, `repo-visibility`, `skip-files`, `skip-requests`, `skip-scripts`, and `version`.
- If the template needs to know its GitHub repository, name those options `owner` and `repository`, as `z.string()`.

### Refinements

Use an option for anything that can be written as JSON. Use a refinement only for what can't be, such as functions or class instances.

- Refinements can only be set in a config file made with `createConfig()`, never with a flag.
- Config files are only read when updating an existing repository, so a new one never gets them.
- They're always optional: use `refinements?.name?.()` and have a fallback.

## 3. Infer defaults with `prepare()`

Anything the template writes and later needs should be readable by `prepare()`.
That's what lets people re-run it on an existing repository without passing every option again.

- `prepare()` must be synchronous. Return a function, which can be async, for each value that takes work.
  Bingo only calls it if the user didn't provide that option.
- Read files, scripts, and APIs with `take()` and the `input-from-*` packages, so tests can replace them.
  `input-from-file`, `input-from-file-json`, `input-from-script`, `input-from-fetch`, and `input-from-octokit` cover most needs.
  For something else, use the `bingo-create-input` skill, if it's available.
- Those inputs report failures as return values, not by throwing.
  Expect an `Error` from the file and fetch ones, a result with `failed: true` from `input-from-script`, and `undefined` from `input-from-octokit`.
  When offline, `input-from-fetch` returns `undefined` too.
  Return `undefined` in all those cases, or the error ends up in the generated files.
- If several options use the same input, share one call, as with `lazyValue()` above.

## 4. Try it safely

Add the CLI entry point, such as `bin/index.js`. This one assumes that `src/` is built to `lib/`, so build before each run:

```js
#!/usr/bin/env node
import { runTemplateCli } from 'bingo';

import { template } from '../lib/index.js';

process.exitCode = await runTemplateCli(template);
```

- Point `bin` at that file, and `exports` at the module that exports `template` and `createConfig`.
- The bin must import that same built module, not bundle its own copy.
  Otherwise, config files fail because their template isn't the one being run.
- Publish JavaScript. Node.js won't run TypeScript files from `node_modules`.
- Keep the top-level `await`. With `.then()`, a run that stops at a prompt can exit with code 0.

Bingo creates a new repository ("setup") unless the target directory has a `.git` or a config file for the template.
Then it updates what's there ("transition").

**A known problem makes a careless test run dangerous:** [transition mode can delete files](https://github.com/bingo-js/bingo/issues/859).
If the target's `package.json` has the same `repository` as the template's `about.repository`, Bingo treats it as a fresh copy of the template.
It deletes the files, deletes local Git tags, amends the last commit, and force-pushes `main` unless `--offline` is passed.
The template's own repository matches, and so do other packages in its monorepo.

So always run it like this:

1. Work in a scratch directory outside the template's repository and any other Git repository.
2. Pass a `--directory` that doesn't exist yet. An existing one is either updated in place or an error, and failed runs can leave theirs behind.
3. Pass `--offline`, so nothing reaches GitHub. Never pass `--remote`, which creates a real repository.
4. Pass every required option that `prepare()` doesn't infer. `--help` lists the options.
   Ones with a `.default()`, and Stratum's `--preset`, use their defaults unless you pass them.
5. Pass `--skip-scripts` too, unless you're testing the scripts. `--offline` doesn't stop them.

```shell
cd /path/to/scratch
node /path/to/create-my-app/bin/index.js --directory my-app --offline --skip-scripts --name my-app < /dev/null
```

Keep the `< /dev/null`, so that the CLI never prompts and a missed option is an error.
Then read the generated files, because the exit code alone doesn't prove that it worked.

To try transition mode, run it again on that same generated repository, with `--mode transition --offline --skip-scripts`.
First check that its `package.json` doesn't have the template's own `repository`, and commit or copy anything you want to keep.

## 5. Test it

Install `bingo-testers`, its peers `bingo-fs` and `bingo-systems`, and a test runner such as Vitest.
These tests run in memory, so they're safe to run inside the template's repository:

```ts
// src/template.test.ts
import { produceTemplate } from 'bingo';
import { testOptions, testTemplate } from 'bingo-testers';
import { describe, expect, it, vi } from 'vitest';

import { template } from './template.ts';

describe('template', () => {
  it('produces a README.md without a description', async () => {
    const actual = await testTemplate(template, { options: { name: 'my-app' } });

    expect(actual.files?.['README.md']).toBe('# my-app');
  });

  it('adds a starter file and footer in setup mode', async () => {
    const actual = await produceTemplate(template, {
      mode: 'setup',
      options: { name: 'my-app' },
      refinements: { getReadmeFooter: () => 'Thanks!' },
    });

    expect(actual.files).toMatchObject({
      'README.md': '# my-app\n\nThanks!',
      src: { 'index.js': 'export {};\n' },
    });
  });

  it('infers options from an existing package.json', async () => {
    const packageData = { description: 'Hello.', keywords: ['a'], name: 'my-app' };
    const take = vi.fn().mockResolvedValue(packageData);

    const actual = await testOptions(template, { options: { name: 'other' }, take });

    expect(actual).toEqual({ ...packageData, name: 'other' });
  });

  it('infers nothing when there is no package.json', async () => {
    const take = vi.fn().mockResolvedValue(new Error('ENOENT'));

    const actual = await testOptions(template, { take });

    expect(actual).toEqual({});
  });
});
```

- `testTemplate()` only calls `produce()`. It doesn't run `prepare()` or fill in `.default()` values, so pass every option `produce()` needs.
  Always pass `options`, even if it's `{}`.
- It has no setting for modes or refinements. To cover `setup()`, `transition()`, or refinements, use `produceTemplate()` from `bingo`, as above.
- `testOptions()` only calls `prepare()`. It throws if `prepare()` uses `take` or `log` and the test didn't provide them.
- For Stratum, pass the base to `testOptions()`, and test blocks with `bingo-stratum-testers`.

Cover each mode the template supports, each optional option both set and unset, and each `prepare()` default both found and missing.

## 6. Offer a config skill

Once the template works and its tests pass, check whether the `bingo-create-config-skill` skill is available.
If it is, offer to use it to write a skill that helps the template's own users configure it. Don't start without a yes.
