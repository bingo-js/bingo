---
name: bingo-create-input
description: Create, use, and test Bingo Inputs, which read external resources (files, network requests, the GitHub API, shell commands) to infer defaults for a template's options. Use when a Bingo template's `prepare()` needs data from outside the template, when choosing between the `input-from-*` packages and a custom `createInput()`, or when testing an Input or the options that use it.
---

# Create a Bingo Input

An Input is how a template's options can use external resources, such as files, network requests, or shell commands. It's a reusable function that takes in props, reads from the resource, and returns data. Inputs are mostly used in `prepare()` to infer option values the user didn't provide.

## 1. Decide whether you need an Input

Use one when an option's default comes from the file system, the network, the GitHub API, or a shell command. Don't call `fetch`, `node:fs`, or `execa` directly in `prepare()`. Inputs run with Bingo's context, so they use the directory being generated, the user's GitHub authentication, and offline mode. They're also easier to mock in tests.

You don't need one when:

- The default is static or comes from another option. Use the value, or `options` from the `prepare()` context.
- The value is for `produce()`, which has no `take`. Make it an option and infer that option in `prepare()`.
- You want to change something. Inputs only read. Return `files`, `scripts`, or `requests` from `produce()` instead.

## 2. Check the existing packages

| Package                | Input               | Props                              | Resolves with                                                                      |
| ---------------------- | ------------------- | ---------------------------------- | ---------------------------------------------------------------------------------- |
| `input-from-file`      | `inputFromFile`     | `{ filePath }`                     | `string`, or an `Error`                                                            |
| `input-from-file`      | `inputFromFiles`    | `{ filePaths }`/`{ globPatterns }` | `string[]` of contents without their paths, or an `Error` if any read fails        |
| `input-from-file-json` | `inputFromFileJson` | `{ filePath }`                     | `unknown`: the parsed data, or an `Error` if reading or parsing fails              |
| `input-from-fetch`     | `inputFromFetch`    | `{ resource, init? }`              | `Response`, an `Error` if the request fails, or `undefined` offline                |
| `input-from-octokit`   | `inputFromOctokit`  | `{ endpoint, options? }`           | The response's `data`, or `undefined` if offline, unauthenticated, or on any error |
| `input-from-script`    | `inputFromScript`   | `{ command }`                      | An `execa` result, which is also an `Error` if the command failed                  |

These Inputs **return** errors instead of throwing them, so `try`/`catch` and `??` don't catch failures. Check the result:

- `inputFromFileJson`: the result is `unknown`. Check `instanceof Error` first, then validate it, such as with a Zod `safeParse()`. Validating isn't enough by itself: an `Error` has a string `name`, so it matches a schema like `z.object({ name: z.string() })`.
- `inputFromFetch`: a 404 is still a `Response`. Check `response.ok`.
- `inputFromScript`: check `instanceof Error` before reading `stdout`. Commands don't run in a shell, so pipes, `&&`, and quotes don't work.

Add the packages you use to `dependencies`, not `devDependencies`, because they run when someone uses the template.

If one of these gives you the data and only needs a line or two of cleanup, call it in `prepare()` and skip to step 4. Write your own Input when the logic is reused, has several steps, or deserves its own tests.

## 3. Define the Input

Build on the existing Inputs with `take` where you can. This one finds the latest version of an npm package:

```ts
// src/inputs/inputLatestVersion.ts
import { createInput } from 'bingo';
import { inputFromFetch } from 'input-from-fetch';
import { z } from 'zod';

const manifestSchema = z.object({ version: z.string() });

export const inputLatestVersion = createInput({
  props: {
    packageName: z.string(),
  },
  produce: async ({ props, take }) => {
    const response = await take(inputFromFetch, {
      resource: `https://registry.npmjs.org/${props.packageName}/latest`,
    });

    if (!response || response instanceof Error || !response.ok) {
      return undefined;
    }

    const manifest = manifestSchema.safeParse(await response.json().catch(() => undefined));

    return manifest.data?.version;
  },
});
```

- **`props`** is a plain object of Zod schemas, not a `z.object()`. Leave it out if there are none, and call `take(input)` with no second argument. Prefer `.optional()` to `.default()`: once callers pass any props, their types require the ones with defaults too. TypeScript also accepts `{}` when props are required, and that only fails at runtime.
- **`produce`** receives `props`, `take`, `fs`, `fetchers`, `runner`, and `offline`. Use those, not globals.
- **Failures** should give `undefined` when the value is only a default. Bingo then prompts for a required option in setup mode. A thrown error stops the whole run.
- **`fs`** has only `readFile`, `readDirectory`, and `glob`. Relative paths start from the repository being generated, not your template's package.
- **`fetchers.octokit`** is `undefined` when the user isn't authenticated with GitHub.
- **`offline`** means you should skip network requests. The existing Inputs handle it. If you call `fetchers` yourself, return early when it's `true` and catch rejected requests.

## 4. Use it lazily in `prepare()`

```ts
// src/template.ts
import { createTemplate } from 'bingo';
import { inputFromFileJson } from 'input-from-file-json';
import { inputFromScript } from 'input-from-script';
import lazyValue from 'lazy-value';
import { z } from 'zod';

import { inputLatestVersion } from './inputs/inputLatestVersion.js';

const packageSchema = z.object({
  description: z.string().optional(),
  name: z.string(),
});

export const template = createTemplate({
  options: {
    author: z.string(),
    description: z.string(),
    name: z.string(),
    typescriptVersion: z.string().default('6.0.0'),
  },
  prepare: ({ take }) => {
    const packageData = lazyValue(async () => {
      const data = await take(inputFromFileJson, { filePath: 'package.json' });

      return data instanceof Error ? undefined : packageSchema.safeParse(data).data;
    });

    return {
      author: async () => {
        const result = await take(inputFromScript, { command: 'npm whoami' });

        return result instanceof Error ? undefined : result.stdout?.toString();
      },
      description: async () => (await packageData())?.description,
      name: async () => (await packageData())?.name,
      typescriptVersion: async () => await take(inputLatestVersion, { packageName: 'typescript' }),
    };
  },
  produce: ({ options }) => ({
    files: {
      'package.json': JSON.stringify({
        name: options.name,
        description: options.description,
        author: options.author,
        devDependencies: { typescript: options.typescriptVersion },
      }),
    },
  }),
});
```

- `prepare()` is synchronous. Return a function for each option, and call `take` inside it. Bingo skips the function when the user provides that option. A `take` call directly in `prepare()` runs every time.
- Wrap work that several options share in [`lazy-value`](https://www.npmjs.com/package/lazy-value), so it runs at most once.
- `options` in the context holds only what the user provided, not values other options inferred.

## 5. Test it

Add `bingo-testers` as a dev dependency, along with its peers `bingo-fs` and `bingo-systems`. Test the Input with `testInput`, covering success and each kind of failure:

```ts
// src/inputs/inputLatestVersion.test.ts
import { createSystemFetchersOffline } from 'bingo-systems';
import { createMockFetchers, testInput } from 'bingo-testers';
import { describe, expect, it, vi } from 'vitest';

import { inputLatestVersion } from './inputLatestVersion.js';

const props = { packageName: 'example' };

describe('inputLatestVersion', () => {
  it('returns the version when the request succeeds', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ version: '1.2.3' }));

    const actual = await testInput(inputLatestVersion, {
      fetchers: createMockFetchers(fetch),
      props,
    });

    expect(actual).toBe('1.2.3');
    expect(fetch).toHaveBeenCalledWith('https://registry.npmjs.org/example/latest', undefined);
  });

  it('returns undefined when the package does not exist', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{}', { status: 404 }));

    const actual = await testInput(inputLatestVersion, {
      fetchers: createMockFetchers(fetch),
      props,
    });

    expect(actual).toBeUndefined();
  });

  it('returns undefined when offline', async () => {
    const actual = await testInput(inputLatestVersion, {
      fetchers: createSystemFetchersOffline(),
      props,
    });

    expect(actual).toBeUndefined();
  });
});
```

- **Always pass `fetchers` if the Input might use the network.** `testInput` throws if an unmocked `fs` method or `runner` is called, but without `fetchers` it sends real requests.
- Mock the resource with `fs: { readFile }`, `runner`, or `fetchers`. Nested `take` calls use the same mocks. Pass `take` only to replace nested Inputs entirely.
- `testInput` has a type error for Inputs without `props`. Run those with `createMockSystems({ runner }).take(input)`, passing whichever mocks they need.
- `testInput` doesn't accept `offline`. If your Input reads it, call the Input directly: `input({ ...system, offline: true, props, take })`, with `system` and `take` from `createMockSystems()`.

Then test the options with `testOptions`. A `take` from `createMockSystems()` runs the real Inputs against mocked resources:

```ts
// src/template.test.ts
import { createMockFetchers, createMockSystems, testOptions } from 'bingo-testers';
import { describe, expect, it, vi } from 'vitest';

import { template } from './template.js';

describe('template', () => {
  it('infers options from the system', async () => {
    const { take } = createMockSystems({
      fetchers: createMockFetchers(vi.fn().mockResolvedValue(Response.json({ version: '1.2.3' }))),
      fs: { readFile: () => Promise.resolve('{ "description": "Hi!", "name": "example" }') },
      runner: vi.fn().mockResolvedValue({ stdout: 'someone' }),
    });

    const actual = await testOptions(template, { take });

    expect(actual).toEqual({
      author: 'someone',
      description: 'Hi!',
      name: 'example',
      typescriptVersion: '1.2.3',
    });
  });

  it('leaves options undefined when resources are unavailable', async () => {
    const { take } = createMockSystems({
      fetchers: createMockFetchers(vi.fn().mockRejectedValue(new Error('No network.'))),
      fs: { readFile: () => Promise.reject(new Error('No such file.')) },
      runner: vi.fn().mockResolvedValue(new Error('Not logged in.')),
    });

    const actual = await testOptions(template, { take });

    expect(actual).toEqual({});
  });

  it('does not read resources for provided options', async () => {
    const take = vi.fn();
    const options = {
      author: 'someone',
      description: 'Hi!',
      name: 'example',
      typescriptVersion: '1.2.3',
    };

    const actual = await testOptions(template, { options, take });

    expect(actual).toEqual(options);
    expect(take).not.toHaveBeenCalled();
  });
});
```

Finish by running the project's type check and tests.
