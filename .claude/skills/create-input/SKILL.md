---
name: create-input
description: Add a new provided Input to the bingo repo (bingo-js/bingo), either as a new `input-from-*` package or as another Input in an existing one. Use whenever the user asks to create, add, or scaffold an Input or an `input-from-*` package in this repo.
---

# Create an Input in this repo

This covers the Inputs that Bingo publishes for template authors, in `packages/input-from-*`.

First read `packages/bingo/skills/bingo-create-input/SKILL.md`, the skill we ship to those authors. Its sections on defining and testing an Input explain `props`, `produce`, and the test helpers, and aren't repeated here. Where the two differ, follow this one: published Inputs have stricter types and report failures differently.

## 1. Decide where it goes

- **Existing package:** when it reads the same kind of resource with the same dependencies. `inputFromFiles` is in `input-from-file` for this reason.
- **New package:** when it reads a different resource, or needs a dependency that users of the existing package shouldn't have to install. `input-from-file-json` is separate from `input-from-file`, and builds on it with `take`.

An Input that only makes sense for one template belongs in that template, not here. If the request doesn't settle the location, the props, or what a failure returns, ask before writing code, because all three are public API.

For a new package, follow the [`create-package`](../create-package/SKILL.md) skill through its "Register it" step, then come back for the source. For an Input:

- Name the package `input-from-<resource>` in kebab-case, and the Input the same in camelCase: `input-from-file-json` exports `inputFromFileJson`.
- Copy `package.json`, `tsconfig.json`, and `tsdown.config.ts` from `packages/input-from-file`, and `README.md` from `packages/input-from-file-json`, which has the layout for a single Input.
- Keep `bingo` as a peer dependency, and `zod` in both `dependencies` and `peerDependencies`.
- If it builds on another Input, add that package to `dependencies`.
- If it uses web types such as `RequestInit`, add `"types": ["node"]` and `@types/node`, as `packages/input-from-fetch` does.

## 2. Write the Input

Name the file after the Input, such as `src/inputFromDirectory.ts`:

```ts
import { type AnyShape, createInput, type InputWithProps } from 'bingo';
import { z } from 'zod';

export interface InputFromDirectoryPropsShape extends AnyShape {
  directoryPath: z.ZodString;
}

export interface InputFromDirectoryProps {
  directoryPath: string;
}

export const inputFromDirectory: InputWithProps<
  Promise<string[] | Error>,
  InputFromDirectoryPropsShape
> = createInput({
  props: {
    directoryPath: z.string(),
  },
  produce: async ({ props, fs }) => {
    try {
      return await fs.readDirectory(props.directoryPath);
    } catch (error) {
      return error instanceof Error ? error : new Error(error as string);
    }
  },
});
```

- **Types:** `isolatedDeclarations` is on, so the exported Input needs an explicit type. Use `InputWithProps<Result, PropsShape>`, or `InputWithoutProps<Result>` if there are no props. Export both the `PropsShape` (Zod types) and `Props` (plain types) interfaces.
- **Generic results:** if the result type depends on the props, copy the approach in `packages/input-from-octokit/src/inputFromOctokit.ts`.
- **Failures:** return the `Error` instead of throwing it, so callers can tell what went wrong. `inputFromOctokit` returns `undefined` instead, but don't copy that without a reason.
- **Network:** return `undefined` when `offline` is `true`, before sending anything.
- **Resources:** only use what the context provides (`fs`, `fetchers`, `runner`, `take`). If the Input needs something it doesn't provide, stop and raise it with the user. That's a change to `bingo-systems`, not part of this work.
- **Imports:** relative imports end in `.ts`.

Export the Input and its types by name from `src/index.ts`. `export *` is a lint error.

## 3. Test it

Put tests beside the source, such as `src/inputFromDirectory.test.ts`. Pass the Input itself to `describe`, not its name:

```ts
import { testInput } from 'bingo-testers';
import { describe, expect, it } from 'vitest';

import { inputFromDirectory } from './inputFromDirectory.ts';

describe(inputFromDirectory, () => {
  it("returns the directory's children when it exists", async () => {
    const children = ['a.txt', 'b.txt'];

    const actual = await testInput(inputFromDirectory, {
      props: { directoryPath: 'src' },
      fs: { readDirectory: () => Promise.resolve(children) },
    });

    expect(actual).toEqual(children);
  });
});
```

Cover every result the README lists: success, each kind of failure, and offline if it uses the network. For offline, see `packages/input-from-fetch/src/inputFromFetch.test.ts`. Any `console` call fails the test.

## 4. Update the docs

- **The package's `README.md`:** an example, each prop, and every possible result. If the package now has more than one Input, give each its own section, as `packages/input-from-file/README.md` does. Update its intro and the `description` in `package.json` if they no longer fit.
- **`packages/bingo/skills/bingo-create-input/SKILL.md`:** add a row to the table of existing Inputs, and a note below it if the result is easy to misuse.
- **`packages/bingo/skills/bingo-create-template/SKILL.md`:** for a new package, add it to the list of `input-from-*` packages and to the failure results described there.
- **`packages/site/src/content/docs/build/details/inputs.mdx`:** for a new package, add it to "Provided Inputs", in alphabetical order. For an existing one, update its description if it no longer fits.

## 5. Add changesets

Add these as separate files in `.changeset/`, because each package's changelog needs its own message:

- **The Input's package:** `minor` for a new package, which releases it as `0.1.0`. `patch` for a new Input in an existing package.
- **`bingo`:** `patch`, because the skills you updated are published with it.

```markdown
---
'input-from-directory': minor
---

Added `input-from-directory`: a Bingo input that lists the contents of a directory.
```

## 6. Check it

Run the checks in the "Check it" step of [`create-package`](../create-package/SKILL.md), for new and existing packages. For a new package, finish by giving the user its first release steps.
